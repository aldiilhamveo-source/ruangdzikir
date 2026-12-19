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

/**
 * Keeps the device screen awake while reading Surah or long Dzikir.
 * Safely degrades on browsers/devices without Screen Wake Lock API support.
 */
export function useWakeLock() {
  const isSupported =
    typeof navigator !== 'undefined' &&
    typeof (navigator as NavigatorWithWakeLock).wakeLock?.request === 'function';

  const [isActive, setIsActive] = useState(false);
  const wantActiveRef = useRef(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  const acquire = useCallback(async () => {
    if (!isSupported) return false;
    try {
      const sentinel = await (navigator as NavigatorWithWakeLock).wakeLock!.request('screen');
      sentinelRef.current = sentinel;
      setIsActive(true);
      sentinel.addEventListener('release', () => {
        if (!wantActiveRef.current) {
          setIsActive(false);
        }
      });
      return true;
    } catch {
      setIsActive(false);
      return false;
    }
  }, [isSupported]);

  const release = useCallback(async () => {
    wantActiveRef.current = false;
    setIsActive(false);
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

  const toggle = useCallback(async () => {
    if (wantActiveRef.current) {
      await release();
    } else {
      wantActiveRef.current = true;
      const ok = await acquire();
      if (!ok) {
        wantActiveRef.current = false;
      }
    }
  }, [acquire, release]);

  // Re-acquire lock automatically if user switches back to this tab
  useEffect(() => {
    if (!isSupported) return;
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && wantActiveRef.current) {
        acquire();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      const current = sentinelRef.current;
      sentinelRef.current = null;
      wantActiveRef.current = false;
      if (current && !current.released) {
        current.release().catch(() => {});
      }
    };
  }, [isSupported, acquire]);

  return { isSupported, isActive, toggle, release };
}
