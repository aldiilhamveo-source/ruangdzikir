import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, RotateCcw, Check } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { triggerFeedback, unlockAudio } from '../utils/feedback';
import { MihrabMosqueArchSvg } from './ui/IslamicAtmosphereArtwork';
import { TasbihZenRipple, RippleEvent } from './TasbihZenRipple';

interface DhikrStage {
  id: 'subhanallah' | 'alhamdulillah' | 'allahu_akbar';
  label: string;
  arabic: string;
  latin: string;
  translation: string;
  target: number;
}

const DHIKR_STAGES: DhikrStage[] = [
  {
    id: 'subhanallah',
    label: 'Subhanallah',
    arabic: 'سُبْحَانَ اللَّهِ',
    latin: 'Subhanallah',
    translation: 'Maha Suci Allah',
    target: 33,
  },
  {
    id: 'alhamdulillah',
    label: 'Alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    latin: 'Alhamdulillah',
    translation: 'Segala puji bagi Allah',
    target: 33,
  },
  {
    id: 'allahu_akbar',
    label: 'Allahu Akbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    latin: 'Allahu Akbar',
    translation: 'Allah Maha Besar',
    target: 33,
  },
];

export default function TasbihView({
  navigateTo,
}: {
  navigateTo?: (tab: string, hajatCat?: string | null) => void;
}) {
  const [themeColor] = useLocalStorage<'blue' | 'pink'>('themeColor', 'blue');
  const [themeMode] = useLocalStorage<'light' | 'dark' | 'auto'>('ruangDzikir_themeMode', 'auto');
  const [stageCounts, setStageCounts] = useLocalStorage<[number, number, number]>(
    'ruangDzikir_tasbihJars_v1',
    [0, 0, 0]
  );

  const [ripples, setRipples] = useState<RippleEvent[]>([]);
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  const nextRippleIdRef = useRef(1);
  const lastTapTimeRef = useRef(0);
  const rippleTimersRef = useRef<Map<number, number>>(new Map());

  useEffect(() => {
    unlockAudio();
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    setSystemDark(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => {
      mq.removeEventListener?.('change', onChange);
      rippleTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      rippleTimersRef.current.clear();
    };
  }, []);

  const isDarkMode = themeMode === 'dark' || (themeMode === 'auto' && systemDark);
  const isPink = themeColor === 'pink';
  const primaryHex = isPink ? '#F14379' : '#3484F7';
  const highlightHex = isPink ? '#FF91B5' : '#65B5FF';

  const safeCounts: [number, number, number] = [
    Math.min(33, Math.max(0, Number(stageCounts?.[0]) || 0)),
    Math.min(33, Math.max(0, Number(stageCounts?.[1]) || 0)),
    Math.min(33, Math.max(0, Number(stageCounts?.[2]) || 0)),
  ];

  const activeStageIndex: 0 | 1 | 2 | 3 =
    safeCounts[0] < 33
      ? 0
      : safeCounts[1] < 33
      ? 1
      : safeCounts[2] < 33
      ? 2
      : 3;

  const isAllComplete = activeStageIndex === 3;
  const totalCount = safeCounts[0] + safeCounts[1] + safeCounts[2];
  const displayStageIndex: 0 | 1 | 2 = isAllComplete ? 2 : activeStageIndex;
  const currentStage = DHIKR_STAGES[displayStageIndex];
  const currentStageCount = safeCounts[displayStageIndex];

  const handleGoBack = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!navigateTo) return;
    const source = window.localStorage.getItem('ruangDzikir_tasbihSource');
    if (source === 'setelah-sholat') {
      window.localStorage.removeItem('ruangDzikir_tasbihSource');
      navigateTo('setelah-sholat');
    } else {
      navigateTo('beranda');
    }
  };

  const handleReset = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      rippleTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      rippleTimersRef.current.clear();
      setRipples([]);
      setStageCounts([0, 0, 0]);
    },
    [setStageCounts]
  );

  const handleTap = useCallback(() => {
    if (isAllComplete) return;

    const now = performance.now();
    if (now - lastTapTimeRef.current < 70) return;
    lastTapTimeRef.current = now;

    unlockAudio();

    const stage = activeStageIndex as 0 | 1 | 2;
    const currentInStage = safeCounts[stage];
    if (currentInStage >= 33) return;

    const nextInStage = currentInStage + 1;
    const nextCounts: [number, number, number] = [...safeCounts] as [number, number, number];
    nextCounts[stage] = nextInStage;
    setStageCounts(nextCounts);

    const isMilestone = nextInStage === 33;
    if (isMilestone) {
      triggerFeedback('complete');
    } else {
      triggerFeedback('tap');
    }

    const rippleId = nextRippleIdRef.current++;
    setRipples((prev) => [
      ...prev.slice(-4),
      { id: rippleId, createdAt: Date.now(), isMilestone },
    ]);
    const timerId = window.setTimeout(() => {
      rippleTimersRef.current.delete(rippleId);
      setRipples((prev) => prev.filter((r) => r.id !== rippleId));
    }, isMilestone ? 1450 : 1150);
    rippleTimersRef.current.set(rippleId, timerId);
  }, [isAllComplete, activeStageIndex, safeCounts, setStageCounts]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'BUTTON' || tag === 'A') return;
        e.preventDefault();
        handleTap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTap]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18, ease: 'linear' }}
      className="flex flex-col h-full w-full overflow-hidden select-none relative"
      style={{ background: 'var(--app-bg)' }}
    >
      {/* Ambient Top Theme Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 opacity-70"
        style={{
          background: isDarkMode
            ? `radial-gradient(circle at 50% 0%, ${primaryHex}26 0%, transparent 72%)`
            : `radial-gradient(circle at 50% 0%, ${highlightHex}34 0%, transparent 72%)`,
        }}
      />

      {/* Subtle Atmospheric Mihrab Arch Silhouette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-14 flex justify-center opacity-[0.09]"
      >
        <MihrabMosqueArchSvg isDark={isDarkMode} themeColor={themeColor} className="w-[340px] h-[270px]" />
      </div>

      {/* 1. Compact Floating Frosted Header Controls */}
      <div
        role="banner"
        className="relative z-30 shrink-0 px-3.5 pt-[max(env(safe-area-inset-top),8px)] flex items-center justify-between max-w-lg mx-auto w-full"
      >
        <button
          type="button"
          onClick={handleGoBack}
          aria-label="Kembali"
          className="w-10 h-10 flex items-center justify-center rounded-full glass-subtle transition-transform active:scale-90 cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
        >
          <ChevronLeft className="w-5 h-5" strokeWidth={2.3} />
        </button>

        <div
          className="glass-subtle px-4 py-2 rounded-full flex items-center gap-2 text-[11.5px] font-bold tracking-wide tabular-nums whitespace-nowrap"
          style={{ color: 'var(--text-secondary)' }}
        >
          <span>
            {isAllComplete ? 'Rangkaian Selesai' : `Dzikir ${displayStageIndex + 1} dari 3`}
          </span>
          <span aria-hidden="true" className="opacity-45">
            ·
          </span>
          <span style={{ color: 'var(--text-accent)' }} className="font-extrabold">
            {totalCount} / 99
          </span>
        </div>

        <button
          type="button"
          onClick={handleReset}
          aria-label="Reset tasbih"
          title="Muat Ulang"
          disabled={totalCount === 0}
          className="w-10 h-10 flex items-center justify-center rounded-full glass-subtle transition-transform active:scale-90 cursor-pointer disabled:opacity-35"
          style={{ color: 'var(--text-primary)' }}
        >
          <RotateCcw className="w-[17px] h-[17px]" strokeWidth={2.2} />
        </button>
      </div>

      {/* 2. Full-Screen Interactive Tasbih Surface (Tap Anywhere to Count) */}
      <main
        onClick={handleTap}
        role="button"
        tabIndex={isAllComplete ? -1 : 0}
        aria-label={
          isAllComplete
            ? 'Semua rangkaian dzikir telah selesai'
            : `Ketuk di mana saja untuk bertasbih ${currentStage.label}, hitungan ${currentStageCount} dari 33`
        }
        className={`relative z-10 flex-1 min-h-0 flex flex-col justify-between items-center w-full max-w-lg mx-auto px-2 pb-[max(env(safe-area-inset-bottom),12px)] ${
          isAllComplete ? 'cursor-default' : 'cursor-pointer'
        }`}
        style={{
          touchAction: 'manipulation',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        {/* TOP: Current Active Dhikr */}
        <section className="w-full shrink-0 flex flex-col items-center text-center pt-7 sm:pt-9 pb-1 px-2 pointer-events-none">
          <AnimatePresence mode="wait">
            <motion.div
              key={isAllComplete ? 'done' : currentStage.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center w-full"
            >
              <p
                dir="rtl"
                className="font-arabic text-[30px] sm:text-[36px] font-bold leading-[1.45] antialiased"
                style={{
                  color: 'var(--text-primary)',
                  textShadow: isDarkMode ? `0 2px 18px ${primaryHex}34` : 'none',
                }}
              >
                {isAllComplete ? 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ' : currentStage.arabic}
              </p>

              {/* Subtle Decorative Divider */}
              <div className="flex items-center justify-center gap-2.5 w-40 my-2.5" aria-hidden="true">
                <div
                  className="h-[1px] flex-1"
                  style={{
                    background: `linear-gradient(90deg, transparent 0%, ${primaryHex}70 100%)`,
                  }}
                />
                <div
                  className="w-1.5 h-1.5 rotate-45 rounded-[1px]"
                  style={{ backgroundColor: primaryHex }}
                />
                <div
                  className="h-[1px] flex-1"
                  style={{
                    background: `linear-gradient(90deg, ${primaryHex}70 0%, transparent 100%)`,
                  }}
                />
              </div>

              <h1
                className="text-[19px] sm:text-[22px] font-extrabold tracking-tight leading-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                {isAllComplete ? 'Rangkaian Selesai' : currentStage.latin}
              </h1>

              <div className="flex items-center justify-center gap-2 mt-1 text-[12.5px] sm:text-[13.5px]">
                <span style={{ color: 'var(--text-secondary)' }} className="font-medium">
                  {isAllComplete
                    ? 'Segala puji bagi Allah, Tuhan seluruh alam'
                    : currentStage.translation}
                </span>
                {!isAllComplete && (
                  <>
                    <span aria-hidden="true" className="opacity-40" style={{ color: 'var(--text-secondary)' }}>
                      ·
                    </span>
                    <span className="font-extrabold tabular-nums" style={{ color: 'var(--text-accent)' }}>
                      {currentStageCount} / 33
                    </span>
                  </>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </section>

        {/* CENTER: Riak Air & Cahaya (Zen Ripple) */}
        <TasbihZenRipple
          currentCount={currentStageCount}
          target={33}
          stageCounts={safeCounts}
          displayStageIndex={displayStageIndex}
          isAllComplete={isAllComplete}
          isDarkMode={isDarkMode}
          isPink={isPink}
          ripples={ripples}
        />

        {/* Quiet Footer */}
        <section className="w-full shrink-0 pt-0.5 pb-1 flex flex-col items-center justify-center min-h-[42px]">
          {isAllComplete ? (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-center gap-3 px-4 py-1.5"
            >
              <span
                className="text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Check className="w-3.5 h-3.5" strokeWidth={2.6} style={{ color: 'var(--text-accent)' }} />
                <span>99 dzikir selesai</span>
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 rounded-full text-xs font-bold text-white flex items-center gap-1.5 active:scale-95 transition-transform cursor-pointer whitespace-nowrap shrink-0 bg-gradient-blue-active shadow-glow-blue border border-white/30"
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={2.4} />
                <span>Mulai Lagi</span>
              </button>
            </motion.div>
          ) : (
            <p
              className="text-[11px] font-medium tracking-wide pointer-events-none select-none transition-opacity duration-300"
              style={{
                color: 'var(--text-secondary)',
                opacity: totalCount === 0 ? 0.72 : 0.42,
              }}
            >
              Ketuk di mana saja untuk bertasbih
            </p>
          )}
        </section>
      </main>
    </motion.div>
  );
}
