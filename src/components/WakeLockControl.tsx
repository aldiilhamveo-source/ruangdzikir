import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Sun, HelpCircle, X } from 'lucide-react';
import { GlassIconBadge } from './ui/GlassUI';

interface WakeLockControlProps {
  isSupported: boolean;
  isActive: boolean;
  onToggle: () => void;
}

export const WakeLockControl: React.FC<WakeLockControlProps> = ({
  isSupported,
  isActive,
  onToggle,
}) => {
  const [showInfo, setShowInfo] = useState(false);

  if (!isSupported) return null;

  return (
    <>
      <div className="inline-flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setShowInfo(true)}
          aria-label="Apa itu Layar Nyala?"
          title="Apa itu Layar Nyala?"
          className="w-7 h-7 rounded-full glass-subtle flex items-center justify-center shrink-0 cursor-pointer active:scale-90 transition-transform"
          style={{ color: 'var(--text-secondary)' }}
        >
          <HelpCircle className="w-3.5 h-3.5" strokeWidth={2.1} />
        </button>

        <button
          type="button"
          onClick={onToggle}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all duration-150 cursor-pointer active:scale-95 shrink-0"
          style={
            isActive
              ? {
                  background: 'var(--primary-gradient)',
                  borderColor: 'rgba(255, 255, 255, 0.28)',
                  color: '#ffffff',
                  boxShadow: '0 4px 14px -4px var(--primary-glow)',
                }
              : {
                  background: 'var(--glass-bg-subtle)',
                  color: 'var(--text-secondary)',
                  borderColor: 'var(--glass-border)',
                }
          }
          aria-pressed={isActive}
          title={
            isActive
              ? 'Matikan mode layar tetap nyala'
              : 'Jaga layar tetap menyala selama membaca'
          }
        >
          <Sun
            className={`w-3.5 h-3.5 transition-transform duration-150 ${isActive ? 'fill-current scale-105' : ''}`}
            strokeWidth={2.1}
          />
          <span>{isActive ? 'Layar Aktif' : 'Layar Nyala'}</span>
        </button>
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {showInfo && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="fixed inset-0 z-[110] flex items-center justify-center p-5 bg-slate-950/45 backdrop-blur-sm"
                onClick={() => setShowInfo(false)}
                role="dialog"
                aria-modal="true"
                aria-labelledby="layar-nyala-info-title"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 8 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full max-w-[330px] rounded-[28px] p-5 glass-panel text-left flex flex-col gap-4 relative"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <GlassIconBadge size="md">
                        <Sun className="w-5 h-5" strokeWidth={2} />
                      </GlassIconBadge>
                      <h3
                        id="layar-nyala-info-title"
                        className="text-[15.5px] font-extrabold tracking-tight leading-snug"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        Apa itu Layar Nyala?
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowInfo(false)}
                      aria-label="Tutup penjelasan"
                      className="w-8 h-8 rounded-full glass-subtle flex items-center justify-center shrink-0 cursor-pointer active:scale-90 transition-transform"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <X className="w-4 h-4" strokeWidth={2.2} />
                    </button>
                  </div>

                  <div className="flex flex-col gap-2.5 text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    <p>
                      Fitur ini menjaga layar ponsel tetap menyala selama kamu membaca doa atau surah, sehingga layar tidak mati sendiri di tengah bacaan.
                    </p>
                    <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                      Saat halaman ditutup atau tombol dimatikan, layar akan kembali mati otomatis seperti biasa.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowInfo(false)}
                    className="w-full h-11 rounded-full bg-gradient-blue-active text-white text-[13px] font-bold shadow-glow-blue cursor-pointer active:scale-[0.98] transition-transform"
                  >
                    Mengerti
                  </button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};
