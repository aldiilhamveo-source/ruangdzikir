import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronDown, BookOpen } from 'lucide-react';
import {
  QADHA_GUIDE_ITEMS,
  QadhaPrayerMeta,
} from '../../data/qadhaData';

interface QadhaNiatSheetProps {
  prayer: QadhaPrayerMeta | null;
  onClose: () => void;
}

export const QadhaNiatSheet: React.FC<QadhaNiatSheetProps> = ({ prayer, onClose }) => {
  useEffect(() => {
    if (!prayer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [prayer, onClose]);

  return (
    <AnimatePresence>
      {prayer && (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={`Niat Qadha Shalat ${prayer.label}`}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/45"
          />

          {/* Sheet Panel */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            className="relative w-full max-w-lg rounded-t-[28px] border-t px-5 pt-3 pb-7 shadow-2xl overflow-y-auto max-h-[85dvh]"
            style={{
              background: 'var(--glass-bg-elevated)',
              borderColor: 'var(--glass-border)',
              backdropFilter: 'blur(18px)',
              WebkitBackdropFilter: 'blur(18px)',
              paddingBottom: 'max(24px, env(safe-area-inset-bottom, 0px))',
            }}
          >
            {/* Grab Handle */}
            <div className="flex justify-center mb-3.5" aria-hidden="true">
              <div
                className="w-10 h-1 rounded-full opacity-35"
                style={{ backgroundColor: 'var(--text-muted)' }}
              />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="text-left min-w-0">
                <span
                  className="text-[10.5px] font-bold uppercase tracking-[0.12em] block"
                  style={{ color: 'var(--text-accent)' }}
                >
                  Niat Cepat · {prayer.rakaat} Rakaat
                </span>
                <h3
                  className="text-[18px] font-extrabold leading-tight mt-0.5"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Qadha Shalat {prayer.label}
                </h3>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup niat"
                className="w-11 h-11 rounded-full flex items-center justify-center glass-subtle cursor-pointer active:scale-95 transition-transform shrink-0"
                style={{
                  color: 'var(--text-secondary)',
                  borderColor: 'var(--glass-border)',
                }}
              >
                <X className="w-5 h-5" strokeWidth={2.2} />
              </button>
            </div>

            {/* Niat Content */}
            <div className="flex flex-col gap-4 text-left">
              <div
                className="rounded-[20px] px-4 py-5 text-right border"
                style={{
                  background: 'var(--glass-bg-subtle)',
                  borderColor: 'var(--divider-color)',
                }}
              >
                <p
                  dir="rtl"
                  className="font-arabic text-[26px] sm:text-[29px] leading-[2.05] select-text"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {prayer.niatArabic}
                </p>
              </div>

              <div className="flex flex-col gap-2 px-1">
                <p
                  className="text-[14px] font-semibold leading-relaxed italic"
                  style={{ color: 'var(--text-accent)' }}
                >
                  &ldquo;{prayer.niatLatin}&rdquo;
                </p>
                <p
                  className="text-[13.5px] leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Artinya: {prayer.niatTranslation}
                </p>
              </div>

              <p
                className="text-[12px] leading-relaxed px-1 pt-2 border-t"
                style={{
                  color: 'var(--text-muted)',
                  borderColor: 'var(--divider-color)',
                }}
              >
                Niat cukup dihadirkan di dalam hati bersamaan dengan takbiratul ihram. Melafalkannya membantu menghadirkan kekhusyukan.
              </p>

              <button
                type="button"
                onClick={onClose}
                className="w-full h-12 rounded-2xl font-bold text-[14px] text-white cursor-pointer active:scale-[0.985] transition-transform mt-1"
                style={{
                  background: 'var(--primary-gradient)',
                  boxShadow: '0 8px 20px var(--primary-glow)',
                }}
              >
                Tutup
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

interface QadhaGuideSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QadhaGuideSheet: React.FC<QadhaGuideSheetProps> = ({ isOpen, onClose }) => {
  const [openId, setOpenId] = useState<string | null>(QADHA_GUIDE_ITEMS[0].id);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Panduan Qadha Shalat"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/45"
          />

          {/* Sheet Panel */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            className="relative w-full max-w-lg rounded-t-[28px] border-t px-5 pt-3 pb-7 shadow-2xl overflow-y-auto max-h-[85dvh]"
            style={{
              background: 'var(--glass-bg-elevated)',
              borderColor: 'var(--glass-border)',
              backdropFilter: 'blur(18px)',
              WebkitBackdropFilter: 'blur(18px)',
              paddingBottom: 'max(24px, env(safe-area-inset-bottom, 0px))',
            }}
          >
            {/* Grab Handle */}
            <div className="flex justify-center mb-3.5" aria-hidden="true">
              <div
                className="w-10 h-1 rounded-full opacity-35"
                style={{ backgroundColor: 'var(--text-muted)' }}
              />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3 min-w-0 text-left">
                <div
                  className="w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0"
                  style={{
                    background: 'var(--primary-soft)',
                    color: 'var(--text-accent)',
                  }}
                >
                  <BookOpen className="w-[18px] h-[18px]" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <h3
                    className="text-[17px] font-extrabold leading-tight"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Panduan Qadha
                  </h3>
                  <p
                    className="text-[11.5px] font-medium mt-0.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Ringkas, ringan, dan memudahkan langkahmu
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup panduan"
                className="w-11 h-11 rounded-full flex items-center justify-center glass-subtle cursor-pointer active:scale-95 transition-transform shrink-0"
                style={{
                  color: 'var(--text-secondary)',
                  borderColor: 'var(--glass-border)',
                }}
              >
                <X className="w-5 h-5" strokeWidth={2.2} />
              </button>
            </div>

            {/* Accordion List */}
            <div className="flex flex-col divide-y" style={{ borderColor: 'var(--divider-color)' }}>
              {QADHA_GUIDE_ITEMS.map((item, idx) => {
                const expanded = openId === item.id;
                return (
                  <div
                    key={item.id}
                    className="py-1"
                    style={{ borderColor: 'var(--divider-color)' }}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenId(expanded ? null : item.id)}
                      className="w-full min-h-[50px] py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer active:opacity-80 transition-opacity"
                      aria-expanded={expanded}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 tabular-nums"
                          style={{
                            background: expanded ? 'var(--primary-gradient)' : 'var(--primary-soft)',
                            color: expanded ? '#FFFFFF' : 'var(--text-accent)',
                          }}
                        >
                          {idx + 1}
                        </span>
                        <span
                          className="text-[14px] font-bold leading-snug"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {item.title}
                        </span>
                      </div>
                      <ChevronDown
                        className={`w-[18px] h-[18px] shrink-0 transition-transform duration-200 ${
                          expanded ? 'rotate-180' : ''
                        }`}
                        style={{ color: expanded ? 'var(--text-accent)' : 'var(--text-muted)' }}
                        strokeWidth={2.2}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {expanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.18, ease: 'easeOut' }}
                          className="overflow-hidden"
                        >
                          <p
                            className="pl-9 pr-2 pb-3.5 text-[13px] leading-relaxed text-left"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {item.content}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full h-12 rounded-2xl font-bold text-[14px] text-white cursor-pointer active:scale-[0.985] transition-transform mt-5"
              style={{
                background: 'var(--primary-gradient)',
                boxShadow: '0 8px 20px var(--primary-glow)',
              }}
            >
              Mengerti, Terima Kasih
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
