/**
 * Platform Detection Utility for Ruang Dzikir
 * Detects Android OS (Android Chrome, Android PWA/standalone, Samsung Internet, Android WebViews)
 * and attaches platform indicators to the DOM for high-performance native-like rendering.
 */

export function isAndroidPlatform(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  // 1. Modern Client Hints API check
  const navAny = navigator as any;
  if (navAny.userAgentData && typeof navAny.userAgentData.platform === 'string') {
    if (/android/i.test(navAny.userAgentData.platform)) {
      return true;
    }
  }

  // 2. User Agent & Platform check
  const ua = (navigator.userAgent || navigator.vendor || (window as any).opera || '').toLowerCase();
  const platform = (navigator.platform || '').toLowerCase();

  return /android/i.test(ua) || /android/i.test(platform);
}

export function isStandalonePWA(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    (window.navigator as any).standalone === true ||
    document.referrer.includes('android-app://')
  );
}

/**
 * Initialize platform classes on <html> and <body>
 * This enables zero-overhead CSS overrides for Android devices.
 */
export function initPlatformOptimization(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  const isAndroid = isAndroidPlatform();
  const isPWA = isStandalonePWA();

  const docEl = document.documentElement;
  const body = document.body;

  if (isAndroid) {
    docEl.classList.add('is-android');
    body.classList.add('is-android');
    docEl.setAttribute('data-platform', 'android');
  } else {
    docEl.classList.remove('is-android');
    body.classList.remove('is-android');
    docEl.setAttribute('data-platform', 'non-android');
  }

  if (isPWA) {
    docEl.classList.add('is-standalone-pwa');
    body.classList.add('is-standalone-pwa');
  }

  return isAndroid;
}

export const isAndroid = isAndroidPlatform();
