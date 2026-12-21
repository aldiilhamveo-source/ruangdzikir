import { useCallback, useEffect, useRef, useState } from 'react';

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener: (type: 'release', listener: () => void) => void;
}

interface NavigatorWithWakeLock {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
}

export type WakeLockMode = 'off' | 'native' | 'fallback';

const FALLBACK_VIDEO_SRC = '/assets/wake-lock.mp4';

/**
 * Dual-engine Screen Wake Lock hook:
 * 1. Primary: Native Screen Wake Lock API (`navigator.wakeLock.request('screen')`)
 * 2. Fallback: Silent looping inline video (`public/assets/wake-lock.mp4`) for
 *    embedded iframes, iOS Safari quirks, or browsers without native Wake Lock.
 */
export function useWakeLock() {
  const [isActive, setIsActive] = useState(false);
  const [mode, setMode] = useState<WakeLockMode>('off');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const wantActiveRef = useRef(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const statusTimerRef = useRef<number | null>(null);

  const hasNativeApi =
    typeof navigator !== 'undefined' &&
    typeof (navigator as NavigatorWithWakeLock).wakeLock?.request === 'function';

  // Always supported in practice via native API + silent video fallback
  const isSupported = typeof window !== 'undefined';

  const showStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    if (statusTimerRef.current !== null) {
      window.clearTimeout(statusTimerRef.current);
    }
    statusTimerRef.current = window.setTimeout(() => {
      setStatusMessage(null);
      statusTimerRef.current = null;
    }, 3200);
  }, []);

  const ensureFallbackVideo = useCallback((): HTMLVideoElement | null => {
    if (typeof document === 'undefined') return null;
    if (videoRef.current) return videoRef.current;

    const video = document.createElement('video');
    video.src = FALLBACK_VIDEO_SRC;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.setAttribute('muted', '');
    video.setAttribute('aria-hidden', 'true');
    video.preload = 'auto';
    video.tabIndex = -1;
    video.style.position = 'fixed';
    video.style.top = '0';
    video.style.left = '0';
    video.style.width = '1px';
    video.style.height = '1px';
    video.style.opacity = '0.001';
    video.style.pointerEvents = 'none';
    video.style.zIndex = '-1';
    document.body.appendChild(video);
    videoRef.current = video;
    return video;
  }, []);

  const stopFallbackVideo = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    try {
      video.pause();
      video.currentTime = 0;
    } catch {
      // Ignore video stop errors
    }
  }, []);

  const destroyFallbackVideo = useCallback(() => {
    const video = videoRef.current;
    videoRef.current = null;
    if (!video) return;
    try {
      video.pause();
      video.removeAttribute('src');
      video.load();
    } catch {
      // Ignore cleanup errors
    }
    if (video.parentNode) {
      video.parentNode.removeChild(video);
    }
  }, []);

  const releaseNative = useCallback(async () => {
    const current = sentinelRef.current;
    sentinelRef.current = null;
    if (current && !current.released) {
      try {
        await current.release();
      } catch {
        // Ignore release errors
      }
    }
  }, []);

  const acquireNative = useCallback(async (): Promise<boolean> => {
    if (!hasNativeApi) return false;
    try {
      const sentinel = await (navigator as NavigatorWithWakeLock).wakeLock!.request('screen');
      if (!wantActiveRef.current) {
        if (!sentinel.released) {
          sentinel.release().catch(() => {});
        }
        return false;
      }
      sentinelRef.current = sentinel;
      sentinel.addEventListener('release', () => {
        if (sentinelRef.current === sentinel) {
          sentinelRef.current = null;
        }
        const videoPlaying = !!(videoRef.current && !videoRef.current.paused);
        if (!videoPlaying && !wantActiveRef.current) {
          setIsActive(false);
          setMode('off');
        } else if (!videoPlaying && document.visibilityState === 'visible' && wantActiveRef.current) {
          // Lock was unexpectedly revoked by OS/browser while page is visible
          setIsActive(false);
          setMode('off');
        }
      });
      return true;
    } catch {
      return false;
    }
  }, [hasNativeApi]);

  const release = useCallback(async () => {
    wantActiveRef.current = false;
    stopFallbackVideo();
    await releaseNative();
    setIsActive(false);
    setMode('off');
    setStatusMessage(null);
  }, [releaseNative, stopFallbackVideo]);

  const acquire = useCallback(
    async (options?: { silent?: boolean }) => {
      if (wantActiveRef.current) return;

      wantActiveRef.current = true;
      setStatusMessage(null);

      // Start fallback video synchronously inside the user gesture so strict mobile
      // browsers (especially iOS Safari & embedded iframes) allow playback.
      const video = ensureFallbackVideo();
      let fallbackStarted = false;
      let fallbackPromise: Promise<boolean> = Promise.resolve(false);

      if (video) {
        try {
          const playResult = video.play();
          fallbackPromise = playResult
            .then(() => {
              fallbackStarted = true;
              return true;
            })
            .catch(() => false);
        } catch {
          fallbackPromise = Promise.resolve(false);
        }
      }

      const nativeOk = await acquireNative();

      if (!wantActiveRef.current) {
        stopFallbackVideo();
        await releaseNative();
        return;
      }

      if (nativeOk) {
        // Native API succeeded — pause fallback video to conserve battery
        stopFallbackVideo();
        setIsActive(true);
        setMode('native');
        return;
      }

      const videoOk = fallbackStarted || (await fallbackPromise);
      if (videoOk && wantActiveRef.current) {
        setIsActive(true);
        setMode('fallback');
        return;
      }

      // Both native API and fallback video were blocked
      wantActiveRef.current = false;
      stopFallbackVideo();
      setIsActive(false);
      setMode('off');
      if (!options?.silent) {
        showStatus('Perangkat membatasi mode layar tetap nyala');
      }
    },
    [ensureFallbackVideo, acquireNative, stopFallbackVideo, releaseNative, showStatus]
  );

  const toggle = useCallback(async () => {
    if (wantActiveRef.current || isActive) {
      await release();
      return;
    }
    await acquire({ silent: false });
  }, [isActive, release, acquire]);

  // Re-acquire lock automatically when returning to this tab/app
  useEffect(() => {
    const handleVisibility = async () => {
      if (document.visibilityState !== 'visible' || !wantActiveRef.current) return;

      const nativeOk = await acquireNative();
      if (nativeOk && wantActiveRef.current) {
        stopFallbackVideo();
        setIsActive(true);
        setMode('native');
        return;
      }

      const video = videoRef.current;
      if (video && wantActiveRef.current) {
        try {
          await video.play();
          setIsActive(true);
          setMode('fallback');
        } catch {
          setIsActive(false);
          setMode('off');
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      wantActiveRef.current = false;
      if (statusTimerRef.current !== null) {
        window.clearTimeout(statusTimerRef.current);
        statusTimerRef.current = null;
      }
      const current = sentinelRef.current;
      sentinelRef.current = null;
      if (current && !current.released) {
        current.release().catch(() => {});
      }
      destroyFallbackVideo();
    };
  }, [acquireNative, stopFallbackVideo, destroyFallbackVideo]);

  return { isSupported, isActive, mode, statusMessage, acquire, toggle, release };
}
