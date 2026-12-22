import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  DailyReminderData, 
  DAILY_DZIKIR_TARGET, 
  getDailyReminderData, 
  saveDailyReminderData 
} from '../utils/dailyReminder';
import { triggerFeedback } from '../utils/feedback';
import { usePerformanceConfig } from '../performance';

interface DailyDzikirReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSnooze?: () => void;
  themeColor?: 'blue' | 'pink';
}

export const DailyDzikirReminderModal: React.FC<DailyDzikirReminderModalProps> = ({
  isOpen,
  onClose,
  onSnooze,
  themeColor = 'blue'
}) => {
  const perfConfig = usePerformanceConfig();
  const isInstant = perfConfig.modalTransitionMode === 'instant';
  const isLightweight = perfConfig.modalTransitionMode === 'lightweight';
  const [data, setData] = useState<DailyReminderData>(() => getDailyReminderData());
  const [isCompletedJustNow, setIsCompletedJustNow] = useState(false);
  const isIncrementingRef = useRef(false);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Sync with storage on mount and when modal opens
  useEffect(() => {
    if (isOpen) {
      const freshData = getDailyReminderData();
      setData(freshData);
      setIsCompletedJustNow(false);
    }

    return () => {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
      }
    };
  }, [isOpen]);

  const handleBacaSekarang = () => {
    // Anti double-tap / rapid-click debounce protection
    if (isIncrementingRef.current || data.completed || isCompletedJustNow || data.count >= DAILY_DZIKIR_TARGET) {
      return;
    }

    isIncrementingRef.current = true;
    setTimeout(() => {
      isIncrementingRef.current = false;
    }, 180);

    const nextCount = Math.min(DAILY_DZIKIR_TARGET, data.count + 1);
    const isFinished = nextCount >= DAILY_DZIKIR_TARGET;

    const updatedData: DailyReminderData = {
      date: data.date,
      count: nextCount,
      completed: isFinished
    };

    setData(updatedData);
    saveDailyReminderData(updatedData);

    if (isFinished) {
      setIsCompletedJustNow(true);
      triggerFeedback('complete');
    } else {
      triggerFeedback('tap');
    }
  };

  const handleSelesai = () => {
    // Complete interaction, persist finished state, trigger feedback, and close popup
    const completedData: DailyReminderData = {
      date: data.date,
      count: DAILY_DZIKIR_TARGET,
      completed: true
    };
    setData(completedData);
    saveDailyReminderData(completedData);
    triggerFeedback('complete');
    onClose();
  };

  const handleIngatkanNanti = () => {
    if (onSnooze) {
      onSnooze();
    } else {
      onClose();
    }
  };

  const handleClose = () => {
    if (data.count >= DAILY_DZIKIR_TARGET || isCompletedJustNow) {
      const completedData: DailyReminderData = {
        date: data.date,
        count: DAILY_DZIKIR_TARGET,
        completed: true
      };
      saveDailyReminderData(completedData);
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div 
          className="fixed inset-0 z-[110] flex items-center justify-center p-4"
          style={{ pointerEvents: 'auto' }}
        >
          {/* Backdrop with adaptive blur and transition */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: isInstant ? 0.08 : 0.15, ease: 'linear' }}
            onClick={handleClose}
            className={`absolute inset-0 bg-slate-900/40 ${
              perfConfig.enableGlassEffects ? 'backdrop-blur-xs' : ''
            }`}
          />

          {/* Modal Card with adaptive motion */}
          <motion.div
            initial={
              isInstant
                ? { opacity: 0 }
                : isLightweight
                ? { opacity: 0, scale: 0.97 }
                : { opacity: 0, scale: 0.95, y: 6 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              isInstant
                ? { opacity: 0 }
                : isLightweight
                ? { opacity: 0, scale: 0.97 }
                : { opacity: 0, scale: 0.95, y: 6 }
            }
            transition={{ duration: isInstant ? 0.08 : isLightweight ? 0.14 : 0.18, ease: 'linear' }}
            className="relative w-full max-w-[360px] glass-panel rounded-[30px] p-6 overflow-hidden flex flex-col items-center text-center z-10"
          >
            {/* Top Close Button (X) */}
            <button
              type="button"
              onClick={handleClose}
              className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center active:scale-95 transition-transform cursor-pointer hover:opacity-80"
              style={{
                background: 'var(--glass-bg-subtle)',
                color: 'var(--text-secondary)',
              }}
              aria-label="Tutup Pengingat"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Icon Header */}
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3.5 mt-1"
              style={{
                background: 'var(--primary-soft)',
                color: 'var(--text-accent)',
              }}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>

            {/* Arabic Ayah Calligraphy */}
            <div
              className="font-arabic text-2xl font-bold leading-relaxed mb-2 tracking-wide"
              dir="rtl"
              style={{ color: 'var(--text-primary)' }}
            >
              إِنَّا فَتَحْنَا لَكَ فَتْحًا مُّبِينًا
            </div>

            {/* Exact Required Dzikir Text */}
            <h3
              className="text-[16px] font-extrabold tracking-tight leading-snug mb-2"
              style={{ color: 'var(--text-primary)' }}
            >
              "Inna fatahna laka fatham mubina"
            </h3>

            {/* Exact Required Fadhilah/Blessing Text */}
            <p
              className="text-[12.5px] leading-relaxed font-normal mb-5 px-1"
              style={{ color: 'var(--text-secondary)' }}
            >
              Insyaallah rezeki seperti air zam zam yang tak berhenti mengalir. Aamiin.
            </p>

            {/* Counter Section */}
            <div
              className="w-full rounded-2xl p-3.5 mb-5 flex flex-col items-center"
              style={{
                background: 'var(--glass-bg-subtle)',
              }}
            >
              <span
                className="text-[10.5px] font-bold uppercase tracking-[0.12em] mb-1"
                style={{ color: 'var(--text-muted)' }}
              >
                Bacaan hari ini
              </span>

              <div className="flex items-baseline gap-1.5 my-0.5 tabular-nums">
                <span
                  style={{
                    transition: 'color 150ms linear',
                    color: data.completed || isCompletedJustNow ? 'rgb(16, 185, 129)' : 'var(--text-accent)',
                  }}
                  className="text-2xl font-black"
                >
                  {data.count}
                </span>
                <span className="text-sm font-bold" style={{ color: 'var(--text-muted)' }}>
                  / {DAILY_DZIKIR_TARGET}
                </span>
              </div>

              {/* Progress 9 Segments */}
              <div className="w-full grid grid-cols-9 gap-1 mt-2.5 px-2">
                {Array.from({ length: DAILY_DZIKIR_TARGET }).map((_, i) => {
                  const isFilled = i < data.count;
                  return (
                    <div
                      key={i}
                      style={{
                        transition: 'background-color 150ms linear',
                        background: isFilled
                          ? data.completed || isCompletedJustNow
                            ? 'rgb(16, 185, 129)'
                            : 'var(--primary)'
                          : 'var(--primary-soft)',
                      }}
                      className="h-1.5 rounded-full"
                    />
                  );
                })}
              </div>

              {/* Status Finished Badge */}
              {(data.completed || isCompletedJustNow) && (
                <div className="flex items-center gap-1.5 text-[12px] font-bold text-emerald-500 mt-2.5 w-full justify-center">
                  <svg className="w-4 h-4 text-emerald-500 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Target hari ini selesai</span>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="w-full flex flex-col gap-2.5">
              {data.completed || isCompletedJustNow || data.count >= DAILY_DZIKIR_TARGET ? (
                <button
                  type="button"
                  onClick={handleSelesai}
                  className="w-full h-12 px-4 rounded-full text-white font-bold text-[13.5px] shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] bg-emerald-600 hover:bg-emerald-700"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Selesai (9 / 9)</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleBacaSekarang}
                    className="w-full h-12 px-4 rounded-full bg-gradient-blue-active text-white font-bold text-[13.5px] shadow-glow-blue flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] hover:opacity-95"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                    <span>Baca Sekarang (+1)</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleIngatkanNanti}
                    className="w-full h-10 px-4 rounded-full active:scale-[0.98] font-bold text-[12px] cursor-pointer hover:opacity-80"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Ingatkan Saya Nanti
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default DailyDzikirReminderModal;
