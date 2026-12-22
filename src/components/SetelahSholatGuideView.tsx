import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useAnimation,
} from 'motion/react';
import {
  RotateCcw,
  Play,
  ListOrdered,
  ChevronRight,
  ChevronLeft,
  Check,
  Moon,
  Sparkles,
  BookHeart,
} from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { normalizeFontSize } from '../hooks/useReadingPreferences';
import { afterPrayerGuide } from '../data/afterPrayerData';
import { triggerFeedback, unlockAudio } from '../utils/feedback';
import { usePerformanceConfig, useDemandingMonitor } from '../performance';
import AppDetailHeader from './AppDetailHeader';
import { GlassCard, GlassIconBadge } from './ui/GlassUI';
import { TasbihBeadsIcon } from './ui/IslamicAtmosphereArtwork';

interface ScreenRipple {
  id: number;
  x: number;
  y: number;
  isComplete?: boolean;
}

const DOME_ARC_RADIUS = 92;
const DOME_ARC_LENGTH = Math.PI * DOME_ARC_RADIUS;
const ZEN_RING_SPRING = {
  stiffness: 95,
  damping: 24,
  mass: 0.72,
  restDelta: 0.0005,
  restSpeed: 0.0005,
};

interface SetelahSholatGuideViewProps {
  onBack: () => void;
  navigateTo: (tab: string, hajatCat?: string | null) => void;
  openDoaDetail: (id: string) => void;
}

export default function SetelahSholatGuideView({ onBack, navigateTo }: SetelahSholatGuideViewProps) {
  const perfConfig = usePerformanceConfig();
  const isLightweight = perfConfig.useLightweightEffects;
  const totalSteps = afterPrayerGuide.length;

  // Navigation internal mode: 'dashboard' | 'guide' | 'all-list' | 'completion'
  const [viewMode, setViewMode] = useLocalStorage<'dashboard' | 'guide' | 'all-list' | 'completion'>('ruangDzikir_afterPrayerMode', 'dashboard');

  // Progress tracker
  const [currentStepIndex, setCurrentStepIndex] = useLocalStorage<number>('ruangDzikir_afterPrayerStepIndex', 0);
  const [counters, setCounters] = useLocalStorage<Record<string, number>>('ruangDzikir_afterPrayerCounters', {});
  const [savedLastDate, setSavedLastDate] = useLocalStorage<string>('ruangDzikir_lastReadDate', '');
  const [, setStreak] = useLocalStorage<number>('ruangDzikir_streakCount', 0);

  const [, setCompletedPostPrayerDzikir] = useLocalStorage<{
    date: string;
    subuh: boolean;
    dzuhur: boolean;
    ashar: boolean;
    maghrib: boolean;
    isya: boolean;
  }>('ruangDzikir_completedPostPrayerDzikir', {
    date: '',
    subuh: false,
    dzuhur: false,
    ashar: false,
    maghrib: false,
    isya: false,
  });

  const activeStep = afterPrayerGuide[currentStepIndex] || afterPrayerGuide[0];
  const currentCounterValue = counters[activeStep.id] || 0;
  const isCounterComplete = activeStep.type !== 'counter' || currentCounterValue >= activeStep.target;

  // Font size setting (synced with global reading preferences)
  const [rawFontSize] = useLocalStorage<string>('ruangDzikir_fontSize', 'normal');
  const fontSize = normalizeFontSize(rawFontSize);

  const [customDoa] = useLocalStorage<{
    title: string;
    arabic: string;
    latin: string;
    translation: string;
    showAfterDzikir: boolean;
  } | null>('ruangDzikir_customDoa', null);

  const [themeColor] = useLocalStorage<'blue' | 'pink'>('themeColor', 'blue');
  const [themeMode] = useLocalStorage<'light' | 'dark' | 'auto'>('ruangDzikir_themeMode', 'auto');
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  const [showCustomDoaPrompt, setShowCustomDoaPrompt] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [screenRipples, setScreenRipples] = useState<ScreenRipple[]>([]);

  const nextRippleIdRef = useRef(1);
  const rippleTimersRef = useRef<Map<number, number>>(new Map());
  const domeControls = useAnimation();
  const prevStepIdRef = useRef(activeStep.id);

  const counterProgressRatio = activeStep.type === 'counter'
    ? Math.min(Math.max(currentCounterValue / activeStep.target, 0), 1)
    : 1;

  const targetArcProgress = useMotionValue(counterProgressRatio);
  const smoothArcProgress = useSpring(targetArcProgress, ZEN_RING_SPRING);
  const smoothArcDashOffset = useTransform(smoothArcProgress, (p) => {
    const clamped = Math.min(1, Math.max(0, p));
    return DOME_ARC_LENGTH * (1 - clamped);
  });

  useDemandingMonitor(
    screenRipples.length > 0 && !isLightweight,
    'after-prayer-ripples'
  );

  useEffect(() => {
    if (isLightweight) {
      prevStepIdRef.current = activeStep.id;
      return;
    }
    if (prevStepIdRef.current !== activeStep.id) {
      prevStepIdRef.current = activeStep.id;
      targetArcProgress.jump(counterProgressRatio);
      smoothArcProgress.jump(counterProgressRatio);
    } else {
      targetArcProgress.set(counterProgressRatio);
    }
  }, [activeStep.id, counterProgressRatio, targetArcProgress, smoothArcProgress, isLightweight]);

  const clearRipples = () => {
    rippleTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    rippleTimersRef.current.clear();
    setScreenRipples([]);
  };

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
    clearRipples();
  }, [currentStepIndex, viewMode]);

  const isDarkMode = themeMode === 'dark' || (themeMode === 'auto' && systemDark);
  const isPink = themeColor === 'pink';

  const rippleColors = useMemo(() => {
    if (isPink) {
      return isDarkMode
        ? {
            gradStart: '#FA73A0',
            gradMid: '#F46595',
            gradEnd: '#EC5588',
            arcGlow: 'rgba(244, 101, 149, 0.30)',
            waveBorder: 'rgba(244, 101, 149, 0.44)',
            waveBandSoft: 'rgba(244, 101, 149, 0.16)',
          }
        : {
            gradStart: '#F05E8F',
            gradMid: '#E84A7F',
            gradEnd: '#E24177',
            arcGlow: 'rgba(232, 74, 127, 0.22)',
            waveBorder: 'rgba(232, 74, 127, 0.28)',
            waveBandSoft: 'rgba(232, 74, 127, 0.14)',
          };
    }
    return isDarkMode
      ? {
          gradStart: '#5AA0FF',
          gradMid: '#4E95FF',
          gradEnd: '#3F88F7',
          arcGlow: 'rgba(78, 149, 255, 0.30)',
          waveBorder: 'rgba(78, 149, 255, 0.44)',
          waveBandSoft: 'rgba(78, 149, 255, 0.16)',
        }
      : {
          gradStart: '#3D88FA',
          gradMid: '#2F7CF6',
          gradEnd: '#2B74EE',
          arcGlow: 'rgba(47, 124, 246, 0.22)',
          waveBorder: 'rgba(47, 124, 246, 0.28)',
          waveBandSoft: 'rgba(47, 124, 246, 0.14)',
        };
  }, [isPink, isDarkMode]);

  useEffect(() => {
    if (viewMode === 'completion' && customDoa && customDoa.showAfterDzikir && customDoa.title.trim() !== '') {
      setShowCustomDoaPrompt(true);
    }
  }, [viewMode, customDoa]);

  const getTextSizeClass = () => {
    if (fontSize === 'small') return 'text-[22px] text-center';
    if (fontSize === 'large') return 'text-[32px] text-center';
    return 'text-[26px] text-center';
  };

  const handleTapCounter = (clientX?: number, clientY?: number) => {
    const stepTarget = activeStep.target;
    if (currentCounterValue < stepTarget) {
      unlockAudio();
      const newCount = currentCounterValue + 1;
      const isComplete = newCount === stepTarget;

      setCounters((prev) => ({
        ...prev,
        [activeStep.id]: newCount,
      }));

      if (isComplete) {
        triggerFeedback('complete');
      } else {
        triggerFeedback('tap');
      }

      if (!isLightweight && !perfConfig.reducedMotion) {
        domeControls.start({
          scale: [1, 0.972, 1],
          transition: { duration: 0.28, times: [0, 0.35, 1], ease: [0.22, 1, 0.36, 1] },
        });
      }

      if (perfConfig.maxConcurrentRipples > 0) {
        const originX =
          typeof clientX === 'number' && clientX > 0
            ? clientX
            : typeof window !== 'undefined'
            ? window.innerWidth / 2
            : 180;
        const originY =
          typeof clientY === 'number' && clientY > 0
            ? clientY
            : typeof window !== 'undefined'
            ? window.innerHeight - 64
            : 560;

        const rippleId = nextRippleIdRef.current++;
        const keepPrev = Math.max(0, perfConfig.maxConcurrentRipples - 1);
        setScreenRipples((prev) => [
          ...(keepPrev > 0 ? prev.slice(-keepPrev) : []),
          { id: rippleId, x: originX, y: originY, isComplete },
        ]);

        const cleanupMs = isLightweight
          ? isComplete
            ? 1350
            : 1100
          : isComplete
          ? 2750
          : 2250;

        const timerId = window.setTimeout(() => {
          rippleTimersRef.current.delete(rippleId);
          setScreenRipples((prev) => prev.filter((r) => r.id !== rippleId));
        }, cleanupMs);
        rippleTimersRef.current.set(rippleId, timerId);
      }
    }
  };

  const handleGuideSurfaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeStep.type !== 'counter' || isCounterComplete) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, [data-no-tap-count="true"]')) return;
    const selectedText = window.getSelection?.()?.toString().trim();
    if (selectedText) return;
    handleTapCounter(e.clientX, e.clientY);
  };

  const handleNextStep = () => {
    if (currentStepIndex < totalSteps - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
    } else {
      triggerStreakIncrement();

      const todayStr = new Date().toLocaleDateString('en-CA');
      const lowerPrayerName = prayerName.toLowerCase() as 'subuh' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya';

      setCompletedPostPrayerDzikir((prev) => {
        const initialized =
          prev && prev.date === todayStr
            ? { ...prev }
            : { date: todayStr, subuh: false, dzuhur: false, ashar: false, maghrib: false, isya: false };

        if (
          lowerPrayerName === 'subuh' ||
          lowerPrayerName === 'dzuhur' ||
          lowerPrayerName === 'ashar' ||
          lowerPrayerName === 'maghrib' ||
          lowerPrayerName === 'isya'
        ) {
          initialized[lowerPrayerName] = true;
        }
        return initialized;
      });

      setViewMode('completion');
    }
  };

  const handlePrevStep = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
    }
  };

  const triggerStreakIncrement = () => {
    const todayStr = new Date().toLocaleDateString('en-CA');
    if (savedLastDate !== todayStr) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toLocaleDateString('en-CA');

      if (savedLastDate === yesterdayStr) {
        setStreak((prev) => prev + 1);
      } else {
        setStreak(1);
      }
      setSavedLastDate(todayStr);
    }
  };

  const handleResetFull = () => {
    clearRipples();
    setCurrentStepIndex(0);
    setCounters({});
    setViewMode('dashboard');
  };

  const launchPocketTasbih = () => {
    window.localStorage.setItem('ruangDzikir_guidedStep', '0');
    window.localStorage.setItem('ruangDzikir_guidedCount', '0');
    window.localStorage.setItem('ruangDzikir_tasbihSource', 'setelah-sholat');
    navigateTo('tasbih');
  };

  const handleJumpToStepList = (index: number) => {
    setCurrentStepIndex(index);
    setViewMode('guide');
  };

  const completedCount = currentStepIndex;
  const progressPercentage = (completedCount / totalSteps) * 100;

  const getCurrentPrayerContext = () => {
    const hour = new Date().getHours();
    if (hour >= 4 && hour < 11) {
      return {
        prayerName: 'Subuh',
        dzikirName: 'Dzikir Subuh',
        description: 'Semoga Allah menerima dzikir pagimu dan membuka hari dengan keberkahan.',
      };
    }
    if (hour >= 11 && hour < 15) {
      return {
        prayerName: 'Dzuhur',
        dzikirName: 'Dzikir Dzuhur',
        description: 'Semoga Allah menerima ibadah dzuhurmu dan menenangkan hati di tengah aktivitas.',
      };
    }
    if (hour >= 15 && hour < 18) {
      return {
        prayerName: 'Ashar',
        dzikirName: 'Dzikir Ashar',
        description: 'Semoga Allah menerima ibadah asharmu dan menjaga hati hingga petang.',
      };
    }
    if (hour >= 18 && hour < 19) {
      return {
        prayerName: 'Maghrib',
        dzikirName: 'Dzikir Maghrib',
        description: 'Semoga Allah menerima ibadah maghribmu dan menghadirkan ketenteraman batin.',
      };
    }
    return {
      prayerName: 'Isya',
      dzikirName: 'Dzikir Isya',
      description: 'Semoga Allah menerima ibadah isyamu dan menutup hari dengan ketenangan.',
    };
  };

  const getPrayerContextByName = (name: string) => {
    const cleanName = name.trim().toLowerCase();
    if (cleanName.includes('subuh')) {
      return {
        prayerName: 'Subuh',
        dzikirName: 'Dzikir Subuh',
        description: 'Semoga Allah menerima dzikir pagimu dan membuka hari dengan keberkahan.',
      };
    }
    if (cleanName.includes('dzuhur')) {
      return {
        prayerName: 'Dzuhur',
        dzikirName: 'Dzikir Dzuhur',
        description: 'Semoga Allah menerima ibadah dzuhurmu dan menenangkan hati di tengah aktivitas.',
      };
    }
    if (cleanName.includes('ashar')) {
      return {
        prayerName: 'Ashar',
        dzikirName: 'Dzikir Ashar',
        description: 'Semoga Allah menerima ibadah asharmu dan menjaga hati hingga petang.',
      };
    }
    if (cleanName.includes('maghrib')) {
      return {
        prayerName: 'Maghrib',
        dzikirName: 'Dzikir Maghrib',
        description: 'Semoga Allah menerima ibadah maghribmu dan menghadirkan ketenteraman batin.',
      };
    }
    return {
      prayerName: 'Isya',
      dzikirName: 'Dzikir Isya',
      description: 'Semoga Allah menerima ibadah isyamu dan menutup hari dengan ketenangan.',
    };
  };

  const selectedPrayer = sessionStorage.getItem('selectedDzikirPrayer');
  const prayerContext = selectedPrayer ? getPrayerContextByName(selectedPrayer) : getCurrentPrayerContext();
  const prayerName = prayerContext.prayerName;

  const counterProgressPct = activeStep.type === 'counter'
    ? Math.min(Math.max((currentCounterValue / activeStep.target) * 100, 0), 100)
    : 100;

  return (
    <div className="flex flex-col h-full overflow-hidden relative bg-transparent">
      {/* Header Row */}
      <AppDetailHeader
        title={viewMode === 'completion' ? 'Dzikir Selesai' : 'Dzikir Setelah Sholat'}
        subtitle="Panduan Dzikir"
        onBack={() => {
          if (viewMode === 'guide' || viewMode === 'all-list') {
            setViewMode('dashboard');
          } else if (viewMode === 'completion') {
            handleResetFull();
            onBack();
          } else {
            onBack();
          }
        }}
        rightAction={
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            aria-label="Ulangi sesi dzikir"
            title="Ulangi sesi"
            className="w-9 h-9 flex items-center justify-center rounded-full glass-subtle text-[var(--text-secondary)] hover:text-[var(--text-accent)] active:scale-95 transition-all cursor-pointer"
          >
            <RotateCcw className="w-[17px] h-[17px]" strokeWidth={2} />
          </button>
        }
      />

      <AnimatePresence mode="wait">
        {viewMode === 'dashboard' && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="flex-1 overflow-y-auto scrollbar-none px-5 md:px-8 pt-5 select-none"
            style={{ paddingBottom: 'calc(110px + env(safe-area-inset-bottom))' }}
          >
            <div className="w-full max-w-3xl mx-auto flex flex-col gap-5">
            <div>
              <p className="text-[10px] tracking-[0.14em] text-[var(--text-accent)] font-bold uppercase mb-1">
                {prayerContext.dzikirName}
              </p>
              <h2 className="text-[20px] font-bold text-[var(--text-primary)] tracking-tight leading-snug">
                Dzikir & Doa Berurutan
              </h2>
              <p className="text-[var(--text-secondary)] text-[12.5px] leading-relaxed mt-1">
                Ikuti amalan wirid yang diajarkan Rasulullah setelah sholat fardhu secara terarah.
              </p>
            </div>

            {/* Progress Card */}
            <GlassCard radius="24px" className="p-5 flex flex-col gap-3.5">
              <div className="flex justify-between items-center gap-3">
                <div>
                  <span className="text-[10px] font-bold text-[var(--text-accent)] uppercase tracking-[0.12em]">
                    Progres Sesi
                  </span>
                  <div className="font-extrabold text-[var(--text-primary)] text-[16px] mt-0.5 tabular-nums">
                    {completedCount} dari {totalSteps} selesai
                  </div>
                </div>
                {completedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowResetConfirm(true)}
                    className="text-[11px] px-3 py-1.5 font-bold text-[var(--text-accent)] bg-[var(--primary-soft)] border border-[var(--glass-border-accent)] rounded-full hover:opacity-85 active:scale-95 transition-all cursor-pointer"
                  >
                    Ulangi
                  </button>
                )}
              </div>
              <div className="w-full h-2 bg-[var(--primary-soft)] rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-blue-active rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercentage}%` }}
                  transition={{ type: 'spring', stiffness: 90, damping: 18 }}
                />
              </div>
              <div className="flex items-center gap-1.5 text-[11.5px] text-[var(--text-secondary)]">
                {completedCount === totalSteps && (
                  <Sparkles className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" strokeWidth={2} />
                )}
                <span>
                  {completedCount === totalSteps
                    ? 'Sesi hari ini telah selesai sempurna.'
                    : 'Mari hidupkan sunnah Nabi selepas sholat fardhu.'}
                </span>
              </div>
            </GlassCard>

            {/* Action Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <GlassCard
                radius="22px"
                interactive
                onClick={() => setViewMode('guide')}
                className="p-4 flex items-center justify-between gap-3"
              >
                <div className="flex gap-3.5 items-center flex-1 min-w-0">
                  <GlassIconBadge size="md">
                    <Play className="w-[18px] h-[18px] fill-current ml-0.5" strokeWidth={1.8} />
                  </GlassIconBadge>
                  <div className="min-w-0 text-left">
                    <h4 className="font-bold text-[14px] text-[var(--text-primary)] leading-tight">
                      {completedCount > 0 && completedCount < totalSteps ? 'Lanjutkan Panduan' : 'Mulai Panduan'}
                    </h4>
                    <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                      Dzikir sehabis sholat secara bertahap.
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-[18px] h-[18px] text-[var(--text-muted)] shrink-0" strokeWidth={2.2} />
              </GlassCard>

              <GlassCard
                radius="22px"
                interactive
                onClick={launchPocketTasbih}
                className="p-4 flex items-center justify-between gap-3"
              >
                <div className="flex gap-3.5 items-center flex-1 min-w-0">
                  <GlassIconBadge size="md">
                    <TasbihBeadsIcon className="w-[20px] h-[20px]" />
                  </GlassIconBadge>
                  <div className="min-w-0 text-left">
                    <h4 className="font-bold text-[14px] text-[var(--text-primary)] leading-tight">
                      Tasbih Pocket 33x
                    </h4>
                    <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                      Subhanallah, Alhamdulillah, Allahu Akbar.
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-[18px] h-[18px] text-[var(--text-muted)] shrink-0" strokeWidth={2.2} />
              </GlassCard>

              <GlassCard
                radius="22px"
                interactive
                onClick={() => setViewMode('all-list')}
                className="p-4 flex items-center justify-between gap-3"
              >
                <div className="flex gap-3.5 items-center flex-1 min-w-0">
                  <GlassIconBadge size="md">
                    <ListOrdered className="w-[19px] h-[19px]" strokeWidth={2} />
                  </GlassIconBadge>
                  <div className="min-w-0 text-left">
                    <h4 className="font-bold text-[14px] text-[var(--text-primary)] leading-tight">
                      Daftar Semua Bacaan
                    </h4>
                    <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                      Urutan dzikir lengkap beserta rujukan.
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-[18px] h-[18px] text-[var(--text-muted)] shrink-0" strokeWidth={2.2} />
              </GlassCard>
            </div>
            </div>
          </motion.div>
        )}

        {viewMode === 'guide' && (
          <motion.div
            key="guide"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={handleGuideSurfaceClick}
            className={`flex-1 flex flex-col min-h-0 overflow-hidden overflow-x-hidden w-full max-w-full box-border relative ${
              activeStep.type === 'counter' && !isCounterComplete ? 'cursor-pointer' : ''
            }`}
          >
            {/* Clean Progress Header (no competing background band) */}
            <div className="w-full max-w-2xl mx-auto px-5 pt-2 pb-2.5 flex flex-col gap-2 shrink-0 select-none">
              <div className="flex items-center justify-between text-[11px] font-bold tracking-[0.06em]">
                <span className="text-[var(--text-accent)] uppercase">
                  Langkah {currentStepIndex + 1} dari {totalSteps}
                </span>
                <span className="text-[var(--text-secondary)] tabular-nums">
                  {Math.round(((currentStepIndex + 1) / totalSteps) * 100)}% Selesai
                </span>
              </div>
              <div className="w-full h-1.5 bg-[var(--primary-soft)] rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-blue-active rounded-full"
                  initial={false}
                  animate={{ width: `${((currentStepIndex + 1) / totalSteps) * 100}%` }}
                  transition={{ type: 'spring', ...ZEN_RING_SPRING }}
                />
              </div>
            </div>

            {/* Scrollable Body (width-locked, zero horizontal overflow or card shift) */}
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden scrollbar-none px-5 pt-2 pb-32 w-full max-w-full box-border flex flex-col items-center gap-5">
              {/* Single Unified Reading Card with clean 180ms opacity + translateY transition */}
              <motion.div
                key={`${activeStep.id}-${currentStepIndex}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="w-full max-w-2xl shrink-0 box-border"
              >
              <GlassCard radius="24px" className="w-full p-5 md:p-6 flex flex-col gap-4 shrink-0 box-border">
                <div className="flex flex-col gap-1.5 text-left">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-[var(--text-accent)] uppercase tracking-[0.12em]">
                      {activeStep.type === 'counter' ? `Berulang · Target ${activeStep.target}x` : 'Dibaca Sekali'}
                    </span>
                    {activeStep.type === 'counter' && currentCounterValue > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCounters((prev) => ({ ...prev, [activeStep.id]: 0 }));
                        }}
                        className="inline-flex items-center gap-1 text-[10.5px] font-semibold cursor-pointer active:scale-95 transition-transform"
                        style={{ color: 'var(--text-muted)' }}
                        aria-label="Ulangi hitungan langkah ini"
                      >
                        <RotateCcw className="w-3 h-3" strokeWidth={2.2} />
                        <span>Ulangi hitungan</span>
                      </button>
                    )}
                  </div>
                  <h1 className="text-[18px] font-extrabold text-[var(--text-primary)] leading-snug tracking-tight">
                    {activeStep.title}
                  </h1>
                  {activeStep.description && (
                    <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                      {activeStep.description}
                    </p>
                  )}
                </div>

                {/* Arabic Block */}
                <div
                  className="px-3 py-5 rounded-[18px] border"
                  style={{
                    background: 'var(--glass-bg-subtle)',
                    borderColor: 'var(--divider-color)',
                  }}
                >
                  <p className={`arabic-text ${getTextSizeClass()} text-[var(--text-primary)] break-words leading-loose max-w-full text-center tracking-normal !py-0`}>
                    {activeStep.arabic}
                  </p>
                </div>

                {/* Latin & Arti */}
                <div className="flex flex-col gap-3 text-left">
                  <div>
                    <span className="text-[9.5px] font-extrabold text-[var(--text-accent)] uppercase tracking-[0.12em] block">
                      Latin
                    </span>
                    <p className="latin-text text-[var(--text-primary)] italic text-[13px] leading-relaxed mt-1">
                      {activeStep.latin}
                    </p>
                  </div>
                  <div className="border-t pt-3" style={{ borderColor: 'var(--divider-color)' }}>
                    <span className="text-[9.5px] font-extrabold text-[var(--text-accent)] uppercase tracking-[0.12em] block">
                      Arti
                    </span>
                    <p className="translation-text text-[var(--text-secondary)] text-[12.5px] leading-relaxed mt-1">
                      {activeStep.translation}
                    </p>
                  </div>
                  {activeStep.source && (
                    <p className="text-[11px] text-[var(--text-muted)] font-medium pt-0.5">
                      Rujukan: {activeStep.source}
                    </p>
                  )}
                </div>
              </GlassCard>
              </motion.div>

              {activeStep.type === 'counter' && !isCounterComplete && (
                <p
                  className="text-center text-[11.5px] font-medium tracking-wide select-none pointer-events-none -mt-1.5"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Ketuk di mana saja untuk berdzikir
                </p>
              )}
            </div>

            {/* Seamless Bottom Action Area with Sculpted Half-Circle Dome */}
            {activeStep.type === 'counter' ? (() => {
              const staticArcOffset = DOME_ARC_LENGTH * (1 - counterProgressRatio);
              const domeGradId = isPink ? 'dome-arc-grad-pink' : 'dome-arc-grad-blue';

              return (
                <div className="shrink-0 w-full select-none relative overflow-visible z-20">
                  {/* Soft Atmospheric Mist Fade (replaces harsh horizontal bar seam) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 -top-10 bottom-0"
                    style={{
                      background:
                        'linear-gradient(to top, var(--header-fade-bg) 32%, var(--header-fade-mid) 68%, transparent 100%)',
                    }}
                  />

                  <div className="relative z-10 w-full max-w-2xl mx-auto px-4 flex items-end justify-between gap-2">
                    {/* Left Floating Circular Previous ('<') Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePrevStep();
                      }}
                      disabled={currentStepIndex === 0}
                      aria-label="Langkah sebelumnya"
                      className="w-12 h-12 rounded-full border flex items-center justify-center shrink-0 transition-all cursor-pointer active:scale-[0.93] disabled:cursor-not-allowed z-30"
                      style={{
                        marginBottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
                        background: 'var(--glass-bg-elevated)',
                        borderColor: 'var(--glass-border)',
                        boxShadow: 'var(--glass-shadow), var(--glass-inset)',
                        color: currentStepIndex === 0 ? 'var(--text-muted)' : 'var(--text-primary)',
                        opacity: currentStepIndex === 0 ? 0.42 : 1,
                      }}
                    >
                      <ChevronLeft className="w-5 h-5" strokeWidth={2.3} />
                    </button>

                    {/* Center Sculpted Half-Circle Dome Tap Counter */}
                    <div className="relative flex-1 flex justify-center items-end min-w-0">
                      <motion.button
                        type="button"
                        animate={domeControls}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTapCounter(e.clientX, e.clientY);
                        }}
                        disabled={isCounterComplete}
                        aria-label={`Hitung dzikir ${activeStep.title}, saat ini ${currentCounterValue} dari ${activeStep.target}`}
                        className="relative w-[216px] rounded-t-[108px] border-t border-x overflow-hidden flex flex-col items-center justify-end cursor-pointer origin-bottom will-change-transform transition-colors duration-200 disabled:cursor-default focus-visible:ring-2 focus-visible:ring-[var(--primary)] z-20"
                        style={{
                          height: 'calc(116px + env(safe-area-inset-bottom, 0px))',
                          paddingBottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
                          background: isCounterComplete ? 'var(--primary-gradient)' : 'var(--glass-bg-elevated)',
                          borderColor: isCounterComplete ? 'rgba(255, 255, 255, 0.30)' : 'var(--glass-border)',
                          boxShadow: isCounterComplete
                            ? '0 -10px 30px -4px var(--primary-glow), inset 0 1px 0 rgba(255, 255, 255, 0.35)'
                            : '0 -10px 28px -6px var(--primary-shadow), var(--glass-inset)',
                        }}
                      >
                        {/* Subtle Inner Progress Glow */}
                        {!isCounterComplete && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                            style={{
                              background:
                                'radial-gradient(circle at 50% 105%, var(--primary-soft) 0%, transparent 72%)',
                              opacity: 0.35 + counterProgressRatio * 0.65,
                            }}
                          />
                        )}

                        {/* Precision Smooth Luminous Semicircular Progress Arc (matches TasbihZenRipple spring physics) */}
                        <svg
                          aria-hidden="true"
                          className="absolute inset-x-0 top-0 w-[216px] h-[116px] pointer-events-none overflow-visible"
                          viewBox="0 0 216 116"
                        >
                          <defs>
                            <linearGradient id={domeGradId} x1="0%" y1="100%" x2="100%" y2="0%">
                              <stop offset="0%" stopColor={rippleColors.gradStart} />
                              <stop offset="55%" stopColor={rippleColors.gradMid} />
                              <stop offset="100%" stopColor={rippleColors.gradEnd} />
                            </linearGradient>
                          </defs>

                          {/* Subtle frosted semicircular track */}
                          <path
                            d="M 16 106 A 92 92 0 0 1 200 106"
                            fill="none"
                            stroke={isCounterComplete ? 'rgba(255, 255, 255, 0.24)' : 'var(--primary-soft)'}
                            strokeWidth="5"
                            strokeLinecap="round"
                          />

                          {/* Soft outer luminous glow stroke (high / medium) */}
                          {!isLightweight && !isCounterComplete && (
                            <motion.path
                              d="M 16 106 A 92 92 0 0 1 200 106"
                              fill="none"
                              stroke={rippleColors.arcGlow}
                              strokeWidth="11"
                              strokeLinecap="round"
                              strokeDasharray={DOME_ARC_LENGTH}
                              style={{ strokeDashoffset: smoothArcDashOffset }}
                            />
                          )}

                          {/* Crisp active luminous arc */}
                          {isLightweight ? (
                            <path
                              d="M 16 106 A 92 92 0 0 1 200 106"
                              fill="none"
                              stroke={isCounterComplete ? 'rgba(255, 255, 255, 0.94)' : `url(#${domeGradId})`}
                              strokeWidth="5"
                              strokeLinecap="round"
                              strokeDasharray={DOME_ARC_LENGTH}
                              strokeDashoffset={staticArcOffset}
                              style={
                                perfConfig.tier === 'minimal' || perfConfig.reducedMotion
                                  ? undefined
                                  : { transition: 'stroke-dashoffset 220ms ease-out' }
                              }
                            />
                          ) : (
                            <motion.path
                              d="M 16 106 A 92 92 0 0 1 200 106"
                              fill="none"
                              stroke={isCounterComplete ? 'rgba(255, 255, 255, 0.94)' : `url(#${domeGradId})`}
                              strokeWidth="5"
                              strokeLinecap="round"
                              strokeDasharray={DOME_ARC_LENGTH}
                              style={{ strokeDashoffset: smoothArcDashOffset }}
                            />
                          )}
                        </svg>

                        {/* Counter Value & Calm Target Sub-label */}
                        {isLightweight || perfConfig.reducedMotion ? (
                          <span
                            className="text-[40px] font-extrabold leading-none tabular-nums relative z-10 tracking-tight"
                            style={{ color: isCounterComplete ? '#FFFFFF' : 'var(--text-primary)' }}
                          >
                            {currentCounterValue}
                          </span>
                        ) : (
                          <motion.span
                            key={`${activeStep.id}-${currentCounterValue}`}
                            initial={{ opacity: 0.65, y: 2, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                            className="text-[40px] font-extrabold leading-none tabular-nums relative z-10 tracking-tight"
                            style={{ color: isCounterComplete ? '#FFFFFF' : 'var(--text-primary)' }}
                          >
                            {currentCounterValue}
                          </motion.span>
                        )}

                        <span
                          className="text-[11px] font-bold tracking-wide mt-1.5 relative z-10 flex items-center gap-1"
                          style={{
                            color: isCounterComplete
                              ? 'rgba(255, 255, 255, 0.92)'
                              : currentCounterValue === 0
                              ? 'var(--text-accent)'
                              : 'var(--text-secondary)',
                          }}
                        >
                          {isCounterComplete ? (
                            <>
                              <Check className="w-3.5 h-3.5" strokeWidth={2.8} />
                              Selesai
                            </>
                          ) : currentCounterValue === 0 ? (
                            `Target ${activeStep.target}×`
                          ) : (
                            `dari ${activeStep.target}×`
                          )}
                        </span>
                      </motion.button>
                    </div>

                    {/* Right Floating Circular Next ('>') Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNextStep();
                      }}
                      disabled={!isCounterComplete}
                      aria-label={currentStepIndex === totalSteps - 1 ? 'Selesaikan dzikir' : 'Langkah berikutnya'}
                      className={`w-12 h-12 rounded-full shrink-0 transition-all flex items-center justify-center cursor-pointer active:scale-[0.93] disabled:cursor-not-allowed z-30 ${
                        isCounterComplete
                          ? 'bg-gradient-blue-active text-white shadow-glow-blue border border-white/25'
                          : 'border'
                      }`}
                      style={
                        isCounterComplete
                          ? { marginBottom: 'calc(16px + env(safe-area-inset-bottom, 0px))' }
                          : {
                              marginBottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
                              background: 'var(--glass-bg-elevated)',
                              borderColor: 'var(--glass-border)',
                              boxShadow: 'var(--glass-shadow), var(--glass-inset)',
                              color: 'var(--text-muted)',
                              opacity: 0.48,
                            }
                      }
                    >
                      <ChevronRight className="w-5 h-5" strokeWidth={2.4} />
                    </button>
                  </div>
                </div>
              );
            })() : (
              <div
                className="shrink-0 w-full select-none border-t relative z-20"
                style={{
                  paddingBottom: 'calc(14px + env(safe-area-inset-bottom))',
                  background: 'var(--nav-bg)',
                  borderColor: 'var(--divider-color)',
                  ...(perfConfig.backdropBlurMdPx > 0
                    ? {
                        backdropFilter: `blur(${perfConfig.backdropBlurMdPx}px)`,
                        WebkitBackdropFilter: `blur(${perfConfig.backdropBlurMdPx}px)`,
                      }
                    : {}),
                }}
              >
                <div className="w-full max-w-2xl mx-auto px-4 pt-3 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handlePrevStep}
                    disabled={currentStepIndex === 0}
                    className="flex-1 h-12 px-4 rounded-2xl border font-bold text-[13px] flex items-center justify-center gap-1 transition-all cursor-pointer active:scale-[0.98] disabled:cursor-not-allowed"
                    style={{
                      background: currentStepIndex === 0 ? 'var(--glass-bg-subtle)' : 'var(--glass-bg-elevated)',
                      borderColor: 'var(--glass-border)',
                      color: currentStepIndex === 0 ? 'var(--text-muted)' : 'var(--text-primary)',
                      opacity: currentStepIndex === 0 ? 0.65 : 1,
                    }}
                  >
                    <ChevronLeft className="w-4 h-4" strokeWidth={2.2} />
                    Sebelumnya
                  </button>

                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="flex-[1.3] h-12 px-4 rounded-2xl font-bold text-[13px] transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-[0.98] bg-gradient-blue-active text-white shadow-glow-blue border border-white/25"
                  >
                    <span>{currentStepIndex === totalSteps - 1 ? 'Selesaikan' : 'Lanjut'}</span>
                    <ChevronRight className="w-4 h-4" strokeWidth={2.4} />
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {viewMode === 'all-list' && (
          <motion.div
            key="all-list"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 16 }}
            transition={{ duration: 0.22 }}
            className="flex-1 overflow-y-auto scrollbar-none px-5 md:px-8 pt-5 select-none"
            style={{ paddingBottom: 'calc(110px + env(safe-area-inset-bottom))' }}
          >
            <div className="w-full max-w-4xl mx-auto flex flex-col gap-4">
            <div>
              <h2 className="text-[19px] font-bold text-[var(--text-primary)] tracking-tight">
                Daftar Lengkap Dzikir
              </h2>
              <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed mt-0.5">
                Pilih bacaan untuk langsung melompat ke langkah tersebut.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {afterPrayerGuide.map((step, index) => {
                const stepCountVal = counters[step.id] || 0;
                const isStepFinished =
                  step.type === 'counter' ? stepCountVal >= step.target : index < currentStepIndex;

                return (
                  <GlassCard
                    key={step.id}
                    radius="20px"
                    interactive
                    onClick={() => handleJumpToStepList(index)}
                    className="p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-8 h-8 rounded-xl text-[12px] font-extrabold flex items-center justify-center shrink-0 border"
                        style={{
                          background: isStepFinished ? 'var(--primary-gradient)' : 'var(--primary-soft)',
                          color: isStepFinished ? '#ffffff' : 'var(--text-accent)',
                          borderColor: isStepFinished ? 'rgba(255,255,255,0.25)' : 'var(--glass-border-accent)',
                        }}
                      >
                        {isStepFinished ? <Check className="w-4 h-4" strokeWidth={2.5} /> : index + 1}
                      </span>
                      <div className="min-w-0 text-left">
                        <h4 className="font-bold text-[13px] text-[var(--text-primary)] truncate">
                          {step.title}
                        </h4>
                        <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                          {step.type === 'counter' ? `Berulang ${step.target} kali` : 'Sekali baca'}
                        </p>
                      </div>
                    </div>

                    <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={2.2} />
                  </GlassCard>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setViewMode('dashboard')}
              className="mt-2 w-full md:w-auto md:self-center h-11 px-8 glass-subtle text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors font-bold text-[12.5px] rounded-full shrink-0 cursor-pointer active:scale-[0.98]"
            >
              Kembali ke Menu Dzikir
            </button>
            </div>
          </motion.div>
        )}

        {viewMode === 'completion' && (
          <motion.div
            key="completion"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.24 }}
            className="flex-1 overflow-y-auto scrollbar-none px-6 pt-14 flex flex-col items-center justify-center text-center gap-6 select-none relative"
            style={{ paddingBottom: 'calc(96px + env(safe-area-inset-bottom, 24px))' }}
          >
            <GlassIconBadge size="lg" accent className="!w-16 !h-16 !rounded-full">
              <Moon className="w-7 h-7" strokeWidth={1.8} />
            </GlassIconBadge>

            <div className="flex flex-col gap-2.5 max-w-sm px-2">
              <span className="text-[11px] font-extrabold tracking-[0.16em] uppercase text-[var(--text-accent)]">
                {prayerContext.dzikirName}
              </span>
              <h2 className="text-[22px] font-extrabold text-[var(--text-primary)] tracking-tight leading-snug">
                Alhamdulillah, sudah selesai
              </h2>
              <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed max-w-[290px] mx-auto">
                {prayerContext.description}
              </p>
            </div>

            <div className="flex flex-col gap-3 w-full max-w-[270px] mt-2">
              <button
                type="button"
                onClick={() => {
                  handleResetFull();
                  onBack();
                }}
                className="w-full h-12 bg-gradient-blue-active text-white font-bold rounded-full shadow-glow-blue border border-white/25 transition-all active:scale-[0.97] text-[13px] cursor-pointer"
              >
                Kembali ke Beranda
              </button>

              <button
                type="button"
                onClick={handleResetFull}
                className="w-full h-12 font-bold rounded-full glass-subtle text-[var(--text-accent)] transition-all active:scale-[0.97] text-[13px] cursor-pointer flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={2} />
                Ulangi Panduan
              </button>
            </div>

            {/* Custom Prayer Continuation Prompt Overlay */}
            {showCustomDoaPrompt && customDoa && (
              <div
                className={`fixed inset-0 bg-slate-950/60 ${
                  perfConfig.enableGlassEffects ? 'backdrop-blur-sm' : ''
                } flex items-center justify-center p-6 z-[100] pointer-events-auto`}
              >
                <motion.div
                  initial={
                    perfConfig.modalTransitionMode === 'instant'
                      ? { opacity: 0 }
                      : { scale: 0.94, opacity: 0 }
                  }
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{
                    duration: perfConfig.modalTransitionMode === 'instant' ? 0.08 : 0.18,
                  }}
                  className="glass-panel rounded-[28px] p-6 max-w-sm w-full text-center flex flex-col gap-4"
                >
                  <GlassIconBadge size="lg" className="mx-auto !rounded-full">
                    <BookHeart className="w-6 h-6" strokeWidth={1.9} />
                  </GlassIconBadge>

                  <div className="flex flex-col gap-1.5">
                    <h3 className="text-[17px] font-extrabold text-[var(--text-primary)]">
                      Membaca Doa Pribadi?
                    </h3>
                    <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
                      Lanjutkan amalan dengan membaca doa pilihanmu:{' '}
                      <strong className="text-[var(--text-primary)]">“{customDoa.title}”</strong>.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2.5 mt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setShowCustomDoaPrompt(false);
                        handleResetFull();
                        navigateTo('baca-custom-doa');
                      }}
                      className="w-full h-11 bg-gradient-blue-active text-white font-bold rounded-full shadow-glow-blue border border-white/25 transition-all text-[12.5px] cursor-pointer active:scale-[0.98]"
                    >
                      Ya, Lanjut Membaca
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowCustomDoaPrompt(false)}
                      className="w-full h-11 glass-subtle text-[var(--text-secondary)] font-bold rounded-full transition-all text-[12.5px] cursor-pointer active:scale-[0.98]"
                    >
                      Tidak sekarang
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full-Screen Water-Light Ripple Overlay on Counter Steps */}
      {viewMode === 'guide' && activeStep.type === 'counter' && screenRipples.length > 0 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none overflow-hidden z-[25]"
        >
          {isLightweight ? (
            screenRipples.map((r) => (
              <div
                key={r.id}
                className={`pointer-events-none absolute w-[150vmax] h-[150vmax] rounded-full border-2 ${
                  r.isComplete ? 'fullscreen-ripple-android-milestone' : 'fullscreen-ripple-android'
                }`}
                style={{
                  left: r.x,
                  top: r.y,
                  marginLeft: '-75vmax',
                  marginTop: '-75vmax',
                  borderColor: rippleColors.waveBorder,
                }}
              />
            ))
          ) : (
            <AnimatePresence>
              {screenRipples.map((r) => (
                <motion.div
                  key={r.id}
                  initial={{ scale: 0.11, opacity: r.isComplete ? 0.92 : 0.76 }}
                  animate={{ scale: r.isComplete ? 1.15 : 1.0, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{
                    duration: r.isComplete ? 2.5 : 2.05,
                    ease: [0.16, 0.88, 0.32, 1],
                  }}
                  className="pointer-events-none absolute w-[175vmax] h-[175vmax] rounded-full will-change-transform"
                  style={{
                    left: r.x,
                    top: r.y,
                    marginLeft: '-87.5vmax',
                    marginTop: '-87.5vmax',
                    background: `radial-gradient(circle, transparent 58%, ${rippleColors.waveBandSoft} 64%, ${rippleColors.waveBorder} 68.5%, ${rippleColors.waveBandSoft} 71%, transparent 74%)`,
                  }}
                />
              ))}
            </AnimatePresence>
          )}
        </div>
      )}

      {/* Reset Full Session Confirmation Popup */}
      <AnimatePresence>
        {showResetConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: perfConfig.modalTransitionMode === 'instant' ? 0.08 : 0.16 }}
            onClick={() => setShowResetConfirm(false)}
            className={`fixed inset-0 bg-slate-950/60 ${
              perfConfig.enableGlassEffects ? 'backdrop-blur-sm' : ''
            } flex items-center justify-center p-6 z-[110] pointer-events-auto select-none`}
          >
            <motion.div
              initial={
                perfConfig.modalTransitionMode === 'instant'
                  ? { opacity: 0 }
                  : perfConfig.modalTransitionMode === 'lightweight'
                  ? { opacity: 0, scale: 0.97 }
                  : { scale: 0.94, opacity: 0, y: 8 }
              }
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={
                perfConfig.modalTransitionMode === 'instant'
                  ? { opacity: 0 }
                  : perfConfig.modalTransitionMode === 'lightweight'
                  ? { opacity: 0, scale: 0.97 }
                  : { scale: 0.94, opacity: 0, y: 8 }
              }
              transition={{
                duration: perfConfig.modalTransitionMode === 'instant' ? 0.08 : 0.18,
                ease: [0.16, 1, 0.3, 1],
              }}
              onClick={(e) => e.stopPropagation()}
              className="glass-panel rounded-[28px] p-6 max-w-sm w-full text-center flex flex-col gap-4"
            >
              <GlassIconBadge size="lg" className="mx-auto !rounded-full">
                <RotateCcw className="w-6 h-6" strokeWidth={2} />
              </GlassIconBadge>

              <div className="flex flex-col gap-1.5">
                <h3 className="text-[17px] font-extrabold text-[var(--text-primary)] tracking-tight">
                  Ulangi Dzikir dari Awal?
                </h3>
                <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
                  Tindakan ini akan mengulangi seluruh panduan dzikir setelah sholat dari awal dan menghapus progres bacaan saat ini.
                </p>
              </div>

              <div className="flex flex-col gap-2.5 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    handleResetFull();
                    setShowResetConfirm(false);
                  }}
                  className="w-full h-11 bg-gradient-blue-active text-white font-bold rounded-full shadow-glow-blue border border-white/25 transition-all text-[12.5px] cursor-pointer active:scale-[0.98]"
                >
                  Ya, Ulangi dari Awal
                </button>

                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  className="w-full h-11 glass-subtle text-[var(--text-secondary)] font-bold rounded-full transition-all text-[12.5px] cursor-pointer active:scale-[0.98]"
                >
                  Batal
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
