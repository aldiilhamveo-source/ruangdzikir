import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, RotateCcw, Check, Infinity as InfinityIcon, SlidersHorizontal, X } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { triggerFeedback, unlockAudio } from '../utils/feedback';
import { usePerformanceConfig, useDemandingMonitor } from '../performance';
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

const FREE_TARGET_PRESETS = [33, 99, 100] as const;

export default function TasbihView({
  navigateTo,
}: {
  navigateTo?: (tab: string, hajatCat?: string | null) => void;
}) {
  const perfConfig = usePerformanceConfig();
  const [themeColor] = useLocalStorage<'blue' | 'pink'>('themeColor', 'blue');
  const [themeMode] = useLocalStorage<'light' | 'dark' | 'auto'>('ruangDzikir_themeMode', 'auto');
  const [tasbihMode, setTasbihMode] = useLocalStorage<'terpandu' | 'bebas'>(
    'ruangDzikir_tasbihMode_v1',
    'terpandu'
  );
  const [stageCounts, setStageCounts] = useLocalStorage<[number, number, number]>(
    'ruangDzikir_tasbihJars_v1',
    [0, 0, 0]
  );
  const [freeCount, setFreeCount] = useLocalStorage<number>('ruangDzikir_tasbihFreeCount_v1', 0);
  // null = Tanpa Target (unlimited)
  const [freeTarget, setFreeTarget] = useLocalStorage<number | null>(
    'ruangDzikir_tasbihFreeTarget_v1',
    33
  );

  const [isEditingCustomTarget, setIsEditingCustomTarget] = useState(false);
  const [customTargetInput, setCustomTargetInput] = useState('');
  const [ripples, setRipples] = useState<RippleEvent[]>([]);
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  const nextRippleIdRef = useRef(1);
  const lastTapTimeRef = useRef(0);
  const rippleTimersRef = useRef<Map<number, number>>(new Map());
  const customInputRef = useRef<HTMLInputElement>(null);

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

  useEffect(() => {
    if (isEditingCustomTarget) {
      window.setTimeout(() => customInputRef.current?.focus(), 40);
    }
  }, [isEditingCustomTarget]);

  const isDarkMode = themeMode === 'dark' || (themeMode === 'auto' && systemDark);
  const isPink = themeColor === 'pink';
  const primaryHex = isPink ? (isDarkMode ? '#F46595' : '#E84A7F') : (isDarkMode ? '#4E95FF' : '#2F7CF6');
  const highlightHex = isPink ? (isDarkMode ? '#FA73A0' : '#F05E8F') : (isDarkMode ? '#5AA0FF' : '#3D88FA');

  const isFreeMode = tasbihMode === 'bebas';

  // Guided mode calculations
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

  const isGuidedComplete = activeStageIndex === 3;
  const guidedTotalCount = safeCounts[0] + safeCounts[1] + safeCounts[2];
  const displayStageIndex: 0 | 1 | 2 = isGuidedComplete ? 2 : activeStageIndex;
  const currentStage = DHIKR_STAGES[displayStageIndex];
  const currentStageCount = safeCounts[displayStageIndex];

  // Free mode calculations
  const safeFreeCount = Math.max(0, Number(freeCount) || 0);
  const normalizedFreeTarget =
    freeTarget !== null && Number(freeTarget) > 0 ? Math.min(99999, Math.floor(Number(freeTarget))) : null;
  const isFreeComplete = normalizedFreeTarget !== null && safeFreeCount >= normalizedFreeTarget;
  const isCustomTargetActive =
    normalizedFreeTarget !== null &&
    !(FREE_TARGET_PRESETS as readonly number[]).includes(normalizedFreeTarget);

  const isComplete = isFreeMode ? isFreeComplete : isGuidedComplete;
  const activeCountForReset = isFreeMode ? safeFreeCount : guidedTotalCount;

  useDemandingMonitor(
    ripples.length > 0 && !perfConfig.useLightweightEffects,
    'tasbih-ripples'
  );

  const spawnRipple = useCallback((isMilestone: boolean) => {
    if (perfConfig.maxConcurrentRipples <= 0) return;
    const rippleId = nextRippleIdRef.current++;
    const keepPrev = Math.max(0, perfConfig.maxConcurrentRipples - 1);
    setRipples((prev) => [
      ...(keepPrev > 0 ? prev.slice(-keepPrev) : []),
      { id: rippleId, createdAt: Date.now(), isMilestone },
    ]);
    const cleanupMs = perfConfig.useLightweightEffects
      ? (isMilestone ? 1350 : 1100)
      : (isMilestone ? 2750 : 2250);
    const timerId = window.setTimeout(() => {
      rippleTimersRef.current.delete(rippleId);
      setRipples((prev) => prev.filter((r) => r.id !== rippleId));
    }, cleanupMs);
    rippleTimersRef.current.set(rippleId, timerId);
  }, [perfConfig.maxConcurrentRipples, perfConfig.useLightweightEffects]);

  const clearRipples = useCallback(() => {
    rippleTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    rippleTimersRef.current.clear();
    setRipples([]);
  }, []);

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

  const handleSwitchMode = (e: React.MouseEvent, mode: 'terpandu' | 'bebas') => {
    e.stopPropagation();
    if (tasbihMode === mode) return;
    clearRipples();
    setIsEditingCustomTarget(false);
    setTasbihMode(mode);
  };

  const handleSelectFreeTarget = (e: React.MouseEvent, nextTarget: number | null) => {
    e.stopPropagation();
    setIsEditingCustomTarget(false);
    setFreeTarget(nextTarget);
    if (nextTarget !== null && safeFreeCount > nextTarget) {
      setFreeCount(0);
    }
  };

  const handleOpenCustomTarget = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCustomTargetInput(normalizedFreeTarget ? String(normalizedFreeTarget) : '');
    setIsEditingCustomTarget(true);
  };

  const handleSaveCustomTarget = (e?: React.FormEvent | React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    const parsed = parseInt(customTargetInput.replace(/\D/g, ''), 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      const clamped = Math.min(99999, parsed);
      setFreeTarget(clamped);
      if (safeFreeCount > clamped) {
        setFreeCount(0);
      }
    }
    setIsEditingCustomTarget(false);
  };

  const handleReset = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      clearRipples();
      if (isFreeMode) {
        setFreeCount(0);
      } else {
        setStageCounts([0, 0, 0]);
      }
    },
    [clearRipples, isFreeMode, setFreeCount, setStageCounts]
  );

  const handleTap = useCallback(() => {
    if (isEditingCustomTarget) {
      setIsEditingCustomTarget(false);
      return;
    }
    if (isComplete) return;

    const now = performance.now();
    if (now - lastTapTimeRef.current < 70) return;
    lastTapTimeRef.current = now;

    unlockAudio();

    if (isFreeMode) {
      const nextCount = safeFreeCount + 1;
      setFreeCount(nextCount);

      const reachedTarget = normalizedFreeTarget !== null && nextCount >= normalizedFreeTarget;
      const reachedCycle = normalizedFreeTarget === null && nextCount % 33 === 0;
      const isMilestone = reachedTarget || reachedCycle;

      if (reachedTarget) {
        triggerFeedback('complete');
      } else if (reachedCycle) {
        triggerFeedback('complete');
      } else {
        triggerFeedback('tap');
      }

      spawnRipple(isMilestone);
      return;
    }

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

    spawnRipple(isMilestone);
  }, [
    isEditingCustomTarget,
    isComplete,
    isFreeMode,
    safeFreeCount,
    setFreeCount,
    normalizedFreeTarget,
    activeStageIndex,
    safeCounts,
    setStageCounts,
    spawnRipple,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'TEXTAREA') return;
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

      {/* 1. Compact Floating Frosted Header Controls */}
      <div
        role="banner"
        className="relative z-30 shrink-0 px-3.5 md:px-6 pt-[max(16px,env(safe-area-inset-top))] flex items-center justify-between gap-2 max-w-lg [@media(orientation:landscape)]:max-w-4xl md:max-w-4xl mx-auto w-full"
      >
        <button
          type="button"
          onClick={handleGoBack}
          aria-label="Kembali"
          className="w-10 h-10 flex items-center justify-center rounded-full glass-subtle transition-transform active:scale-90 cursor-pointer shrink-0"
          style={{ color: 'var(--text-primary)' }}
        >
          <ChevronLeft className="w-5 h-5" strokeWidth={2.3} />
        </button>

        {/* Mode Switcher: Terpandu (33x3) | Tanpa Teks (Bebas) */}
        <div
          onClick={(e) => e.stopPropagation()}
          role="tablist"
          aria-label="Mode Tasbih"
          className="glass-subtle p-1 rounded-full flex items-center gap-0.5 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isFreeMode}
            onClick={(e) => handleSwitchMode(e, 'terpandu')}
            className={`px-3.5 py-1.5 rounded-full text-[11.5px] font-extrabold tracking-tight transition-all cursor-pointer whitespace-nowrap leading-none ${
              !isFreeMode ? 'bg-gradient-blue-active text-white shadow-glow-blue' : ''
            }`}
            style={!isFreeMode ? undefined : { color: 'var(--text-secondary)' }}
          >
            Terpandu
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isFreeMode}
            onClick={(e) => handleSwitchMode(e, 'bebas')}
            className={`px-3.5 py-1.5 rounded-full text-[11.5px] font-extrabold tracking-tight transition-all cursor-pointer whitespace-nowrap leading-none ${
              isFreeMode ? 'bg-gradient-blue-active text-white shadow-glow-blue' : ''
            }`}
            style={isFreeMode ? undefined : { color: 'var(--text-secondary)' }}
          >
            Tanpa Teks
          </button>
        </div>

        <button
          type="button"
          onClick={handleReset}
          aria-label="Reset tasbih"
          title="Muat Ulang"
          disabled={activeCountForReset === 0}
          className="w-10 h-10 flex items-center justify-center rounded-full glass-subtle transition-transform active:scale-90 cursor-pointer disabled:opacity-35 shrink-0"
          style={{ color: 'var(--text-primary)' }}
        >
          <RotateCcw className="w-[17px] h-[17px]" strokeWidth={2.2} />
        </button>
      </div>

      {/* Target Selector Bar (Only in Tanpa Teks / Bebas Mode) */}
      {isFreeMode && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative z-30 shrink-0 px-3.5 md:px-6 pt-3 [@media(orientation:landscape)_and_(max-height:500px)]:pt-1.5 flex items-center justify-center max-w-lg [@media(orientation:landscape)]:max-w-4xl md:max-w-4xl mx-auto w-full"
        >
          <AnimatePresence mode="wait">
            {isEditingCustomTarget ? (
              <motion.form
                key="custom-target-form"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.14 }}
                onSubmit={handleSaveCustomTarget}
                className="glass-subtle pl-3.5 pr-1.5 py-1 rounded-full flex items-center gap-2 border"
                style={{ borderColor: 'var(--glass-border-accent)' }}
              >
                <span
                  className="text-[11px] font-bold whitespace-nowrap"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Target:
                </span>
                <input
                  ref={customInputRef}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={99999}
                  value={customTargetInput}
                  onChange={(e) => setCustomTargetInput(e.target.value)}
                  placeholder="cth. 70"
                  aria-label="Masukkan jumlah target dzikir"
                  className="w-20 bg-transparent text-[12.5px] font-extrabold tabular-nums outline-none placeholder:font-medium placeholder:opacity-50"
                  style={{ color: 'var(--text-primary)' }}
                />
                <button
                  type="submit"
                  aria-label="Simpan target"
                  className="h-7 px-3 rounded-full bg-gradient-blue-active text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-transform"
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={2.6} />
                  <span>Atur</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsEditingCustomTarget(false);
                  }}
                  aria-label="Batal"
                  className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <X className="w-3.5 h-3.5" strokeWidth={2.4} />
                </button>
              </motion.form>
            ) : (
              <motion.div
                key="target-presets"
                initial={{ opacity: 0, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.14 }}
                className="flex items-center justify-center gap-1.5 flex-wrap"
              >
                <button
                  type="button"
                  onClick={(e) => handleSelectFreeTarget(e, null)}
                  className={`h-8 px-3 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer border ${
                    normalizedFreeTarget === null
                      ? 'bg-gradient-blue-active text-white shadow-glow-blue border-white/25'
                      : 'glass-subtle'
                  }`}
                  style={
                    normalizedFreeTarget === null
                      ? undefined
                      : { color: 'var(--text-secondary)', borderColor: 'var(--glass-border)' }
                  }
                >
                  <InfinityIcon className="w-3.5 h-3.5" strokeWidth={2.4} />
                  <span>Tanpa Target</span>
                </button>

                {FREE_TARGET_PRESETS.map((preset) => {
                  const isActive = normalizedFreeTarget === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={(e) => handleSelectFreeTarget(e, preset)}
                      className={`h-8 px-3 rounded-full text-[11.5px] font-extrabold tabular-nums transition-all active:scale-95 cursor-pointer border ${
                        isActive
                          ? 'bg-gradient-blue-active text-white shadow-glow-blue border-white/25'
                          : 'glass-subtle'
                      }`}
                      style={
                        isActive
                          ? undefined
                          : { color: 'var(--text-secondary)', borderColor: 'var(--glass-border)' }
                      }
                    >
                      {preset}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={handleOpenCustomTarget}
                  className={`h-8 px-3 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer border tabular-nums ${
                    isCustomTargetActive
                      ? 'bg-gradient-blue-active text-white shadow-glow-blue border-white/25'
                      : 'glass-subtle'
                  }`}
                  style={
                    isCustomTargetActive
                      ? undefined
                      : { color: 'var(--text-secondary)', borderColor: 'var(--glass-border)' }
                  }
                >
                  <SlidersHorizontal className="w-3 h-3" strokeWidth={2.4} />
                  <span>{isCustomTargetActive ? `Target ${normalizedFreeTarget}` : 'Atur'}</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* 2. Full-Screen Interactive Tasbih Surface (Tap Anywhere to Count) */}
      <main
        onClick={handleTap}
        role="button"
        tabIndex={isComplete ? -1 : 0}
        aria-label={
          isFreeMode
            ? isFreeComplete
              ? `Target ${normalizedFreeTarget} dzikir telah tercapai`
              : normalizedFreeTarget
              ? `Ketuk di mana saja untuk bertasbih, hitungan ${safeFreeCount} dari ${normalizedFreeTarget}`
              : `Ketuk di mana saja untuk bertasbih bebas, hitungan ${safeFreeCount}`
            : isGuidedComplete
            ? 'Semua rangkaian dzikir telah selesai'
            : `Ketuk di mana saja untuk bertasbih ${currentStage.label}, hitungan ${currentStageCount} dari 33`
        }
        className={`relative z-10 flex-1 min-h-0 flex flex-col ${
          isFreeMode
            ? 'justify-between items-center'
            : '[@media(orientation:landscape)]:flex-row md:flex-row justify-between [@media(orientation:landscape)]:justify-center md:justify-center items-center [@media(orientation:landscape)]:gap-6 md:gap-12'
        } w-full max-w-lg [@media(orientation:landscape)]:max-w-4xl md:max-w-4xl mx-auto px-2 [@media(orientation:landscape)]:px-6 md:px-8 pb-[max(env(safe-area-inset-bottom),12px)] ${
          isComplete ? 'cursor-default' : 'cursor-pointer'
        }`}
        style={{
          touchAction: 'manipulation',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        {/* TOP (Portrait) / LEFT COLUMN (Landscape): Guided Dhikr Text (Hidden in Tanpa Teks mode) */}
        {!isFreeMode && (
          <section className="relative z-20 w-full [@media(orientation:landscape)]:w-auto [@media(orientation:landscape)]:flex-1 md:w-auto md:flex-1 shrink-0 flex flex-col items-center text-center pt-5 sm:pt-7 [@media(orientation:landscape)]:pt-0 md:pt-0 pb-1 px-2 pointer-events-none">
            {/* Compact Guided Progress Pill */}
            <div
              className="glass-subtle px-3.5 py-1.5 rounded-full flex items-center gap-2 text-[11px] font-bold tracking-wide tabular-nums whitespace-nowrap mb-3 [@media(orientation:landscape)_and_(max-height:500px)]:mb-2"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>
                {isGuidedComplete ? 'Rangkaian Selesai' : `Dzikir ${displayStageIndex + 1} dari 3`}
              </span>
              <span aria-hidden="true" className="opacity-45">
                ·
              </span>
              <span style={{ color: 'var(--text-accent)' }} className="font-extrabold">
                {guidedTotalCount} / 99
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={isGuidedComplete ? 'done' : currentStage.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col items-center w-full"
              >
                <p
                  dir="rtl"
                  className="font-arabic text-[30px] sm:text-[36px] [@media(orientation:landscape)_and_(max-height:500px)]:text-[26px] lg:text-[42px] font-bold leading-[1.45] antialiased"
                  style={{
                    color: 'var(--text-primary)',
                    textShadow: isDarkMode ? `0 2px 18px ${primaryHex}34` : 'none',
                  }}
                >
                  {isGuidedComplete ? 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ' : currentStage.arabic}
                </p>

                {/* Subtle Decorative Divider */}
                <div className="flex items-center justify-center gap-2.5 w-40 my-2 [@media(orientation:landscape)_and_(max-height:500px)]:my-1" aria-hidden="true">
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
                  className="text-[19px] sm:text-[22px] lg:text-[24px] font-extrabold tracking-tight leading-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {isGuidedComplete ? 'Rangkaian Selesai' : currentStage.latin}
                </h1>

                <div className="flex items-center justify-center gap-2 mt-1 text-[12.5px] sm:text-[13.5px]">
                  <span style={{ color: 'var(--text-secondary)' }} className="font-medium">
                    {isGuidedComplete
                      ? 'Segala puji bagi Allah, Tuhan seluruh alam'
                      : currentStage.translation}
                  </span>
                  {!isGuidedComplete && (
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

            {/* Landscape-only 3-Stage Progress Strip & Action/Hint */}
            <div className="hidden [@media(orientation:landscape)]:flex md:flex flex-col items-center gap-4 [@media(orientation:landscape)_and_(max-height:500px)]:gap-2 mt-5 [@media(orientation:landscape)_and_(max-height:500px)]:mt-3 w-full">
              <div className="flex items-center justify-center gap-4 px-2">
                {DHIKR_STAGES.map((stage, idx) => {
                  const count = safeCounts[idx];
                  const isDone = count >= stage.target;
                  const isActive = !isGuidedComplete && displayStageIndex === idx;
                  return (
                    <div key={stage.id} className="flex flex-col items-center gap-1 min-w-[78px]">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full transition-all duration-300 ease-out"
                          style={
                            isActive
                              ? {
                                  background: 'var(--primary-gradient)',
                                  boxShadow: '0 0 10px var(--primary-glow)',
                                  transform: 'scale(1.2)',
                                }
                              : isDone
                              ? { background: 'var(--text-accent)', opacity: 0.85 }
                              : { background: 'var(--divider-color)' }
                          }
                        />
                        <span
                          className="text-[11px] leading-none tracking-tight whitespace-nowrap"
                          style={{
                            color: isActive
                              ? 'var(--text-primary)'
                              : isDone
                              ? 'var(--text-accent)'
                              : 'var(--text-muted)',
                            fontWeight: isActive ? 800 : 600,
                          }}
                        >
                          {stage.label}
                        </span>
                      </div>
                      <span
                        className="text-[10.5px] tabular-nums leading-none font-bold"
                        style={{
                          color: isActive
                            ? 'var(--text-accent)'
                            : isDone
                            ? 'var(--text-secondary)'
                            : 'var(--text-muted)',
                        }}
                      >
                        {isDone ? `${count}/${stage.target} ✓` : `${count}/${stage.target}`}
                      </span>
                    </div>
                  );
                })}
              </div>

              {isGuidedComplete ? (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="pointer-events-auto flex items-center justify-center gap-3 pt-1"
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
                </div>
              ) : (
                <p
                  className="text-[11.5px] font-medium tracking-wide select-none transition-opacity duration-300"
                  style={{
                    color: 'var(--text-secondary)',
                    opacity: guidedTotalCount === 0 ? 0.72 : 0.48,
                  }}
                >
                  Ketuk di mana saja untuk bertasbih
                </p>
              )}
            </div>
          </section>
        )}

        {/* CENTER (Portrait & Tanpa Teks) / RIGHT COLUMN (Landscape Terpandu): Zen Ripple */}
        <div className={isFreeMode ? 'flex-1 min-h-0 flex items-center justify-center w-full' : 'contents'}>
          <TasbihZenRipple
            currentCount={isFreeMode ? safeFreeCount : currentStageCount}
            target={isFreeMode ? normalizedFreeTarget : 33}
            stageCounts={safeCounts}
            displayStageIndex={displayStageIndex}
            isAllComplete={isComplete}
            isDarkMode={isDarkMode}
            isPink={isPink}
            ripples={ripples}
            isFreeMode={isFreeMode}
            completionLabel={
              isFreeMode && normalizedFreeTarget
                ? `${normalizedFreeTarget} / ${normalizedFreeTarget}`
                : '99 / 99'
            }
          />
        </div>

        {/* Quiet Footer (Always shown in Tanpa Teks mode; Portrait-only in Terpandu mode) */}
        <section
          className={`relative z-20 w-full shrink-0 pt-0.5 pb-1 flex ${
            isFreeMode ? '' : '[@media(orientation:landscape)]:hidden md:hidden'
          } flex-col items-center justify-center min-h-[42px]`}
        >
          {isComplete ? (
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
                <span>
                  {isFreeMode && normalizedFreeTarget
                    ? `Target ${normalizedFreeTarget} selesai`
                    : '99 dzikir selesai'}
                </span>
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
                opacity: activeCountForReset === 0 ? 0.72 : 0.45,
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
