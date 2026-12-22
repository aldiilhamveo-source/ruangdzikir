import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BaqarahReminderData, 
  getBaqarahReminderData, 
  saveBaqarahReminderData 
} from '../utils/baqarahNightReminder';
import { triggerFeedback } from '../utils/feedback';
import { usePerformanceConfig } from '../performance';

interface BaqarahNightReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSnooze?: () => void;
  themeColor?: 'blue' | 'pink';
}

export const BaqarahNightReminderModal: React.FC<BaqarahNightReminderModalProps> = ({
  isOpen,
  onClose,
  onSnooze,
  themeColor = 'blue'
}) => {
  const perfConfig = usePerformanceConfig();
  const isInstant = perfConfig.modalTransitionMode === 'instant';
  const isLightweight = perfConfig.modalTransitionMode === 'lightweight';
  const [data, setData] = useState<BaqarahReminderData>(() => getBaqarahReminderData());
  const [isCompletedJustNow, setIsCompletedJustNow] = useState(false);
  const isIncrementingRef = useRef(false);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isOpen) {
      const freshData = getBaqarahReminderData();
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
    // Anti double-tap / rapid-click protection
    if (isIncrementingRef.current || data.completed || isCompletedJustNow) {
      return;
    }

    isIncrementingRef.current = true;
    setTimeout(() => {
      isIncrementingRef.current = false;
    }, 200);

    const nextCount = 1;
    const updatedData: BaqarahReminderData = {
      date: data.date,
      count: nextCount,
      completed: true
    };

    setData(updatedData);
    saveBaqarahReminderData(updatedData);
    setIsCompletedJustNow(true);
    triggerFeedback('complete');

    // Auto-close smoothly after 900ms
    closeTimeoutRef.current = setTimeout(() => {
      onClose();
    }, 900);
  };

  const handleIngatkanNanti = () => {
    if (onSnooze) {
      onSnooze();
    } else {
      onClose();
    }
  };

  const handleClose = () => {
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div 
          className="fixed inset-0 z-[110] flex items-center justify-center p-3.5 sm:p-4"
          style={{ pointerEvents: 'auto' }}
        >
          {/* Backdrop with adaptive blur and transition */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: isInstant ? 0.08 : 0.15, ease: 'linear' }}
            onClick={handleClose}
            className={`absolute inset-0 bg-slate-900/45 ${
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
            className="relative w-full max-w-[420px] max-h-[88vh] glass-panel rounded-[30px] shadow-2xl flex flex-col overflow-hidden z-10 text-left"
          >
            {/* Header Area (Clean borderless top) */}
            <div className="px-5 pt-5 pb-3 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                  style={{
                    background: 'var(--primary-soft)',
                    color: 'var(--text-accent)',
                  }}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                  </svg>
                </div>
                <div className="flex flex-col">
                  <h3
                    className="text-[14.5px] font-extrabold leading-tight"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Dua Ayat Terakhir Al-Baqarah
                  </h3>
                  <span
                    className="text-[11px] font-bold font-sans mt-0.5"
                    style={{ color: 'var(--text-accent)' }}
                  >
                    QS. Al-Baqarah: 285–286
                  </span>
                </div>
              </div>

              {/* Close Button (X) */}
              <button
                type="button"
                onClick={handleClose}
                className="w-8 h-8 rounded-full flex items-center justify-center active:scale-95 transition-transform cursor-pointer hover:opacity-80"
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
            </div>

            {/* Scrollable Ayat Content */}
            <div className="flex-1 overflow-y-auto px-5 py-2 flex flex-col gap-3.5 scrollbar-thin">
              {/* Ayat 285 Block (tonal surface only, no border outline) */}
              <div
                className="flex flex-col gap-3 p-4 rounded-2xl"
                style={{ background: 'var(--glass-bg-subtle)' }}
              >
                <span
                  className="text-[10.5px] font-extrabold uppercase tracking-[0.1em]"
                  style={{ color: 'var(--text-accent)' }}
                >
                  Ayat 285
                </span>

                {/* Arabic 285 */}
                <p
                  className="font-arabic text-xl sm:text-[22px] font-bold leading-[2.2] text-right tracking-wide"
                  dir="rtl"
                  style={{ color: 'var(--text-primary)' }}
                >
                  ءَامَنَ ٱلرَّسُولُ بِمَآ أُنزِلَ إِلَيْهِ مِن رَّبِّهِۦ وَٱلْمُؤْمِنُونَ ۚ كُلٌّ ءَامَنَ بِٱللَّهِ وَمَلَٰٓئِكَتِهِۦ وَكُتُبِهِۦ وَرُسُلِهِۦ لَا نُفَرِّقُ بَيْنَ أَحَدٍۢ مِّن رُّسُلِهِۦ ۚ وَقَالُوا۟ سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ ٱلْمَصِيرُ
                </p>

                {/* Latin 285 */}
                <p
                  className="text-[12px] leading-relaxed italic pt-1"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Āmanar-rasūlu bimā unzila ilaihi mir rabbihī wal-mu’minūn. Kullun āmana billāhi wa malā’ikatihī wa kutubihī wa rusulih. Lā nufarriqu baina aḥadim mir rusulih. Wa qālū sami‘nā wa aṭa‘nā, ghufrānaka rabbanā wa ilaikal-maṣīr.
                </p>
              </div>

              {/* Ayat 286 Block (tonal surface only, no border outline) */}
              <div
                className="flex flex-col gap-3 p-4 rounded-2xl"
                style={{ background: 'var(--glass-bg-subtle)' }}
              >
                <span
                  className="text-[10.5px] font-extrabold uppercase tracking-[0.1em]"
                  style={{ color: 'var(--text-accent)' }}
                >
                  Ayat 286
                </span>

                {/* Arabic 286 */}
                <p
                  className="font-arabic text-xl sm:text-[22px] font-bold leading-[2.2] text-right tracking-wide"
                  dir="rtl"
                  style={{ color: 'var(--text-primary)' }}
                >
                  لَا يُكَلِّفُ ٱللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا ٱكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَآ إِن نَّسِينَآ أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَآ إِصْرًا كَمَا حَمَلْتَهُۥ عَلَى ٱلَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِۦ ۖ وَٱعْفُ عَنَّا وَٱغْفِرْ لَنَا وَٱرْحَمْنَآ ۚ أَنتَ مَوْلَىٰنَا فَٱنصُرْنَا عَلَى ٱلْقَوْمِ ٱلْكَٰفِرِينَ
                </p>

                {/* Latin 286 */}
                <p
                  className="text-[12px] leading-relaxed italic pt-1"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Lā yukallifullāhu nafsan illā wus‘ahā. Lahā mā kasabat wa ‘alaihā maktasabat. Rabbanā lā tu’ākhidznā in nasīnā au akhṭa’nā. Rabbanā wa lā taḥmil ‘alainā iṣran kamā ḥamaltahū ‘alal-ladzīna min qablinā. Rabbanā wa lā tuḥammilnā mā lā ṭāqata lanā bih. Wa‘fu ‘annā, waghfir lanā, warḥamnā. Anta maulānā fanṣurnā ‘alal-qaumil-kāfirīn.
                </p>
              </div>

              {/* Counter Section (soft surface, zero border) */}
              <div
                className="w-full rounded-2xl p-3.5 flex flex-col items-center text-center"
                style={{ background: 'var(--glass-bg-subtle)' }}
              >
                <span
                  className="text-[10.5px] font-bold uppercase tracking-[0.12em] mb-0.5"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Bacaan malam ini
                </span>

                <div className="flex items-baseline gap-1 my-0.5 tabular-nums">
                  <span
                    style={{
                      transition: 'color 150ms linear',
                      color: data.completed || isCompletedJustNow ? 'rgb(16, 185, 129)' : 'var(--text-accent)',
                    }}
                    className="text-2xl font-black font-sans"
                  >
                    {data.count}
                  </span>
                  <span className="text-sm font-bold font-sans" style={{ color: 'var(--text-muted)' }}>
                    / 1
                  </span>
                </div>

                {/* Status Indicator */}
                {(data.completed || isCompletedJustNow) && (
                  <div
                    style={{ transition: 'opacity 150ms linear' }}
                    className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-500 mt-1.5 justify-center"
                  >
                    <svg className="w-4 h-4 text-emerald-500 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Target malam ini selesai</span>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Actions (Clean borderless footer) */}
            <div className="px-5 pt-3 pb-4 flex flex-col gap-1.5 shrink-0">
              {/* Button 1: BACA SEKARANG */}
              <button
                type="button"
                onClick={handleBacaSekarang}
                disabled={data.completed || isCompletedJustNow}
                style={{
                  transition: 'transform 120ms linear, opacity 150ms linear, background-color 150ms linear',
                  background: data.completed || isCompletedJustNow ? '#10B981' : 'var(--primary-gradient)',
                }}
                className={`w-full py-3.5 px-4 rounded-2xl text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] ${
                  data.completed || isCompletedJustNow
                    ? 'opacity-90 cursor-default'
                    : 'hover:opacity-95'
                }`}
              >
                {data.completed || isCompletedJustNow ? (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Selesai (1 / 1)</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Baca Sekarang (+1)</span>
                  </>
                )}
              </button>

              {/* Button 2: INGATKAN SAYA NANTI */}
              {!data.completed && !isCompletedJustNow && (
                <button
                  type="button"
                  onClick={handleIngatkanNanti}
                  className="w-full py-2.5 px-4 rounded-2xl active:scale-[0.98] font-bold text-xs cursor-pointer font-sans hover:opacity-80 transition-opacity"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Ingatkan Saya Nanti
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default BaqarahNightReminderModal;
