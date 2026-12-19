import React, { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface UpdateDetail {
  worker: ServiceWorker | null;
}

export const PwaUpdateBanner: React.FC = () => {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<UpdateDetail>;
      const worker = customEvent.detail?.worker ?? null;
      setWaitingWorker(worker);
      setVisible(true);
    };

    window.addEventListener('pwa-update-available', onUpdate);
    return () => {
      window.removeEventListener('pwa-update-available', onUpdate);
    };
  }, []);

  const handleApplyUpdate = () => {
    if (waitingWorker) {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -16, scale: 0.96 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="fixed left-1/2 -translate-x-1/2 z-[120] w-[92%] max-w-[380px] glass-panel rounded-[22px] px-4 py-3 flex items-center justify-between gap-3"
          style={{ top: 'calc(env(safe-area-inset-top, 0px) + 10px)' }}
          role="status"
          aria-live="polite"
        >
          <div className="flex flex-col min-w-0 text-left">
            <span className="text-[12px] font-extrabold leading-tight" style={{ color: 'var(--text-primary)' }}>
              Versi baru tersedia
            </span>
            <span className="text-[10.5px] font-medium mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>
              Muat ulang untuk tampilan & fitur terbaru
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleApplyUpdate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold text-white bg-gradient-blue-active shadow-glow-blue cursor-pointer active:scale-95 transition-transform"
            >
              <RefreshCw className="w-3 h-3" strokeWidth={2.4} />
              Muat ulang
            </button>
            <button
              type="button"
              onClick={() => setVisible(false)}
              className="w-7 h-7 rounded-full glass-subtle flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
              style={{ color: 'var(--text-secondary)' }}
              aria-label="Tutup pemberitahuan"
            >
              <X className="w-3.5 h-3.5" strokeWidth={2.2} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
