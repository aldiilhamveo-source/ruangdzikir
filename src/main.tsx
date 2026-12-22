import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initPlatformOptimization } from './utils/platform.ts';
import { PerformanceProvider, PerformanceDebugPanel } from './performance';

// Initialize Android & PWA platform optimizations early
initPlatformOptimization();

// Capture beforeinstallprompt early so PwaInstallGate never misses it
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    (window as any).__deferredPwaPrompt = e;
    window.dispatchEvent(new CustomEvent('pwa-install-prompt-ready'));
  });
}

// Register Service Worker for PWA installability & non-intrusive update notification
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  let isRefreshing = false;

  const notifyUpdate = (worker: ServiceWorker | null) => {
    window.dispatchEvent(new CustomEvent('pwa-update-available', { detail: { worker } }));
  };

  // Reload cleanly only after user confirms the update banner (SKIP_WAITING)
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!isRefreshing) {
      isRefreshing = true;
      window.location.reload();
    }
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        // Notify immediately if an updated worker is already waiting
        if (reg.waiting && navigator.serviceWorker.controller) {
          notifyUpdate(reg.waiting);
        }

        // Check for latest worker version from server
        reg.update().catch(() => {});

        // Re-check on visibility change when user reopens the app
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            reg.update().catch(() => {});
          }
        });

        reg.addEventListener('updatefound', () => {
          const installingWorker = reg.installing;
          if (installingWorker) {
            installingWorker.addEventListener('statechange', () => {
              if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
                notifyUpdate(installingWorker);
              }
            });
          }
        });
      })
      .catch((err) => {
        console.warn('[PWA] Service Worker registration failed:', err);
      });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PerformanceProvider>
      <App />
      {import.meta.env.DEV && <PerformanceDebugPanel />}
    </PerformanceProvider>
  </StrictMode>,
);
