import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, X } from 'lucide-react';
import { triggerFeedback } from '../utils/feedback';
import { usePerformanceConfig } from '../performance';

interface RuangHatiPromoModalProps {
  isOpen: boolean;
  onTry: () => void;
  onDismiss: () => void;
}

export const RuangHatiPromoModal: React.FC<RuangHatiPromoModalProps> = ({
  isOpen,
  onTry,
  onDismiss,
}) => {
  const perfConfig = usePerformanceConfig();
  const isInstant = perfConfig.modalTransitionMode === 'instant';
  const isLightweight = perfConfig.modalTransitionMode === 'lightweight';

  const handleTry = () => {
    triggerFeedback('tap');
    onTry();
  };

  const handleDismiss = () => {
    triggerFeedback('tap');
    onDismiss();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[115] flex items-center justify-center p-5"
          style={{ pointerEvents: 'auto' }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="ruang-hati-promo-title"
        >
          {/* Soft backdrop (blur enabled on high/medium, crisp dim overlay on low/minimal) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: isInstant ? 0.08 : 0.18, ease: 'linear' }}
            onClick={handleDismiss}
            className={`absolute inset-0 bg-slate-900/45 ${
              perfConfig.enableGlassEffects ? 'backdrop-blur-xs' : ''
            }`}
          />

          {/* Glassmorphism welcome card */}
          <motion.div
            initial={
              isInstant
                ? { opacity: 0 }
                : isLightweight
                ? { opacity: 0, scale: 0.97 }
                : { opacity: 0, scale: 0.94, y: 10 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              isInstant
                ? { opacity: 0 }
                : isLightweight
                ? { opacity: 0, scale: 0.97 }
                : { opacity: 0, scale: 0.95, y: 6 }
            }
            transition={{
              duration: isInstant ? 0.08 : isLightweight ? 0.15 : 0.22,
              ease: isInstant || isLightweight ? 'linear' : [0.22, 1, 0.36, 1],
            }}
            className="relative w-full max-w-[348px] glass-panel rounded-[30px] p-6 pt-7 overflow-hidden flex flex-col items-center text-center z-10"
          >
            {/* Subtle ambient glow behind icon (high/medium only) */}
            {perfConfig.enableGlassEffects && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full opacity-28"
                style={{ background: 'radial-gradient(circle, var(--primary) 0%, transparent 72%)' }}
              />
            )}

            {/* Close button */}
            <button
              type="button"
              onClick={handleDismiss}
              className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center active:scale-95 transition-transform cursor-pointer hover:opacity-80"
              style={{
                background: 'var(--glass-bg-subtle)',
                color: 'var(--text-secondary)',
              }}
              aria-label="Tutup"
            >
              <X className="w-4 h-4" strokeWidth={2.2} />
            </button>

            {/* Centerpiece emblem */}
            <div
              className="relative w-16 h-16 rounded-[22px] flex items-center justify-center mb-4"
              style={{
                background: 'var(--primary-soft)',
                color: 'var(--text-accent)',
              }}
            >
              <Heart className="w-7 h-7" strokeWidth={1.85} fill="currentColor" fillOpacity={0.18} />
            </div>

            {/* Eyebrow label */}
            <span
              className="text-[10.5px] font-bold uppercase tracking-[0.16em] mb-1.5"
              style={{ color: 'var(--text-accent)' }}
            >
              Fitur Baru
            </span>

            {/* Title */}
            <h2
              id="ruang-hati-promo-title"
              className="text-[22px] font-extrabold tracking-tight leading-snug mb-2.5"
              style={{ color: 'var(--text-primary)' }}
            >
              Ruang Hati
            </h2>

            {/* Single-sentence summary */}
            <p
              className="text-[13.5px] leading-relaxed font-normal mb-6 px-1"
              style={{ color: 'var(--text-secondary)' }}
            >
              Tempat tenang untuk menyesuaikan suasana hatimu dengan alunan lembut, atur napas, dan panduan doa yang meneduhkan.
            </p>

            {/* Actions */}
            <div className="w-full flex flex-col gap-2">
              <button
                type="button"
                onClick={handleTry}
                className="w-full h-12 px-5 rounded-full bg-gradient-blue-active text-white font-bold text-[14px] shadow-glow-blue flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-transform hover:opacity-95"
              >
                <Heart className="w-4 h-4" strokeWidth={2.2} />
                <span>Coba Ruang Hati</span>
              </button>

              <button
                type="button"
                onClick={handleDismiss}
                className="w-full h-10 px-4 rounded-full font-semibold text-[12.5px] cursor-pointer active:scale-[0.98] transition-transform hover:opacity-80"
                style={{ color: 'var(--text-secondary)' }}
              >
                Nanti saja
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default RuangHatiPromoModal;
