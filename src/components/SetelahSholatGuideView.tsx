import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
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
import { afterPrayerGuide } from '../data/afterPrayerData';
import { triggerFeedback } from '../utils/feedback';
import AppDetailHeader from './AppDetailHeader';
import { GlassCard, GlassIconBadge } from './ui/GlassUI';
import { TasbihBeadsIcon } from './ui/IslamicAtmosphereArtwork';

interface SetelahSholatGuideViewProps {
  onBack: () => void;
  navigateTo: (tab: string, hajatCat?: string | null) => void;
  openDoaDetail: (id: string) => void;
}

export default function SetelahSholatGuideView({ onBack, navigateTo }: SetelahSholatGuideViewProps) {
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

  // Font size setting (mirror from general preferences if available)
  const [fontSize] = useLocalStorage<'small' | 'normal' | 'besar'>('ruangDzikir_fontSize', 'normal');

  const [customDoa] = useLocalStorage<{
    title: string;
    arabic: string;
    latin: string;
    translation: string;
    showAfterDzikir: boolean;
  } | null>('ruangDzikir_customDoa', null);

  const [showCustomDoaPrompt, setShowCustomDoaPrompt] = useState(false);

  useEffect(() => {
    if (viewMode === 'completion' && customDoa && customDoa.showAfterDzikir && customDoa.title.trim() !== '') {
      setShowCustomDoaPrompt(true);
    }
  }, [viewMode, customDoa]);

  const getTextSizeClass = () => {
    if (fontSize === 'small') return 'text-[22px] text-center';
    if (fontSize === 'besar') return 'text-[32px] text-center';
    return 'text-[26px] text-center';
  };

  const handleTapCounter = () => {
    const stepTarget = activeStep.target;
    if (currentCounterValue < stepTarget) {
      const newCount = currentCounterValue + 1;
      setCounters((prev) => ({
        ...prev,
        [activeStep.id]: newCount,
      }));

      if (newCount === stepTarget) {
        triggerFeedback('complete');
      } else {
        triggerFeedback('tap');
      }
    }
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

  const ringRadius = 60;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringProgress = activeStep.type === 'counter'
    ? Math.min(Math.max(currentCounterValue / activeStep.target, 0), 1)
    : 1;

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
            onClick={handleResetFull}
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
            className="flex-1 overflow-y-auto scrollbar-none px-5 pt-5 flex flex-col gap-5 select-none"
            style={{ paddingBottom: 'calc(110px + env(safe-area-inset-bottom))' }}
          >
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
                    onClick={handleResetFull}
                    className="text-[11px] px-3 py-1.5 font-bold text-[var(--text-accent)] bg-[var(--primary-soft)] border border-[var(--glass-border-accent)] rounded-full hover:opacity-85 active:scale-95 transition-all cursor-pointer"
                  >
                    Reset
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
            <div className="flex flex-col gap-3">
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
          </motion.div>
        )}

        {viewMode === 'guide' && (
          <motion.div
            key="guide"
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ duration: 0.22 }}
            className="flex-1 flex flex-col min-h-0 overflow-hidden w-full relative"
          >
            {/* Soft Progress Strip */}
            <div
              className="px-5 pt-3.5 pb-3 flex flex-col gap-2 shrink-0 select-none border-b"
              style={{
                background: 'var(--glass-bg-subtle)',
                borderColor: 'var(--divider-color)',
              }}
            >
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
                  initial={{ width: 0 }}
                  animate={{ width: `${((currentStepIndex + 1) / totalSteps) * 100}%` }}
                  transition={{ type: 'spring', stiffness: 90, damping: 18 }}
                />
              </div>
            </div>

            {/* Scrollable Body (Normal flex flow above shrink-0 action bar — nothing clipped!) */}
            <div className="flex-1 min-h-0 overflow-y-auto scrollbar-none px-5 pt-4 pb-6 flex flex-col gap-5">
              {/* Single Unified Reading Card */}
              <GlassCard radius="24px" className="p-5 flex flex-col gap-4 shrink-0">
                <div className="flex flex-col gap-1.5 text-left">
                  <span className="text-[10px] font-bold text-[var(--text-accent)] uppercase tracking-[0.12em]">
                    {activeStep.type === 'counter' ? `Berulang · Target ${activeStep.target}x` : 'Dibaca Sekali'}
                  </span>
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

              {/* Tactile Circular Counter */}
              {activeStep.type === 'counter' && (
                <div className="flex flex-col items-center gap-3 py-1 select-none shrink-0 w-full">
                  <span className="text-[11px] font-semibold text-[var(--text-secondary)] tracking-wide">
                    {isCounterComplete ? 'Target tercapai, silakan lanjut' : 'Ketuk lingkaran untuk menghitung'}
                  </span>

                  <button
                    type="button"
                    onClick={handleTapCounter}
                    aria-label={`Hitung dzikir ${activeStep.title}, saat ini ${currentCounterValue} dari ${activeStep.target}`}
                    className="w-[148px] h-[148px] rounded-full relative flex flex-col items-center justify-center cursor-pointer active:scale-[0.94] transition-transform duration-100 mx-auto group focus:outline-none"
                  >
                    {/* Soft theme-aware radial halo */}
                    <div
                      className="absolute inset-0 rounded-full pointer-events-none transition-opacity duration-300"
                      style={{
                        boxShadow: isCounterComplete
                          ? '0 0 28px var(--primary-glow)'
                          : '0 8px 24px var(--primary-shadow)',
                      }}
                    />

                    {/* Inner frosted disc */}
                    <div
                      className="absolute inset-[7px] rounded-full border pointer-events-none"
                      style={{
                        background: isCounterComplete ? 'var(--primary-soft)' : 'var(--glass-bg-elevated)',
                        borderColor: isCounterComplete ? 'var(--glass-border-accent)' : 'var(--glass-border)',
                        boxShadow: 'var(--glass-inset)',
                      }}
                    />

                    {/* Progress Ring */}
                    <svg
                      className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none overflow-visible"
                      viewBox="0 0 148 148"
                    >
                      <circle
                        cx="74"
                        cy="74"
                        r={ringRadius}
                        fill="none"
                        stroke="var(--primary-soft)"
                        strokeWidth="6"
                      />
                      <motion.circle
                        cx="74"
                        cy="74"
                        r={ringRadius}
                        fill="none"
                        stroke="var(--primary)"
                        strokeWidth="6"
                        strokeLinecap="round"
                        style={{ strokeDasharray: ringCircumference }}
                        animate={{
                          strokeDashoffset: ringCircumference * (1 - ringProgress),
                        }}
                        transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                      />
                    </svg>

                    <span className="text-[42px] font-extrabold text-[var(--text-primary)] tracking-tight leading-none tabular-nums z-10">
                      {currentCounterValue}
                    </span>
                    <span className="text-[10.5px] font-bold text-[var(--text-accent)] mt-1.5 z-10 tracking-wide">
                      Target {activeStep.target}x
                    </span>
                    <span className="text-[9px] font-semibold text-[var(--text-muted)] mt-0.5 z-10 flex items-center gap-1">
                      {isCounterComplete ? (
                        <>
                          <Check className="w-3 h-3 text-[var(--text-accent)]" strokeWidth={2.5} />
                          Selesai
                        </>
                      ) : (
                        'Ketuk di sini'
                      )}
                    </span>
                  </button>

                  {currentCounterValue > 0 && (
                    <button
                      type="button"
                      onClick={() => setCounters((prev) => ({ ...prev, [activeStep.id]: 0 }))}
                      className="text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-accent)] transition-colors cursor-pointer px-3 py-1"
                    >
                      Ulangi hitungan langkah ini
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Docked Bottom Action Bar (shrink-0 — NEVER overlaps counter!) */}
            <div
              className="shrink-0 w-full px-5 pt-3 flex items-center justify-between gap-3 select-none border-t"
              style={{
                paddingBottom: 'calc(16px + env(safe-area-inset-bottom))',
                background: 'var(--nav-bg)',
                borderColor: 'var(--divider-color)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
              }}
            >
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
                disabled={!isCounterComplete}
                className={`flex-[1.3] h-12 px-4 rounded-2xl font-bold text-[13px] transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-[0.98] disabled:cursor-not-allowed ${
                  isCounterComplete
                    ? 'bg-gradient-blue-active text-white shadow-glow-blue border border-white/25'
                    : 'border'
                }`}
                style={
                  isCounterComplete
                    ? undefined
                    : {
                        background: 'var(--primary-soft)',
                        borderColor: 'var(--glass-border)',
                        color: 'var(--text-muted)',
                      }
                }
              >
                <span>{currentStepIndex === totalSteps - 1 ? 'Selesaikan' : 'Lanjut'}</span>
                <ChevronRight className="w-4 h-4" strokeWidth={2.4} />
              </button>
            </div>
          </motion.div>
        )}

        {viewMode === 'all-list' && (
          <motion.div
            key="all-list"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 16 }}
            transition={{ duration: 0.22 }}
            className="flex-1 overflow-y-auto scrollbar-none px-5 pt-5 flex flex-col gap-4 select-none"
            style={{ paddingBottom: 'calc(110px + env(safe-area-inset-bottom))' }}
          >
            <div>
              <h2 className="text-[19px] font-bold text-[var(--text-primary)] tracking-tight">
                Daftar Lengkap Dzikir
              </h2>
              <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed mt-0.5">
                Pilih bacaan untuk langsung melompat ke langkah tersebut.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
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
              className="mt-2 w-full h-11 px-6 glass-subtle text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors font-bold text-[12.5px] rounded-full shrink-0 cursor-pointer active:scale-[0.98]"
            >
              Kembali ke Menu Dzikir
            </button>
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
              <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-6 z-[100] pointer-events-auto">
                <motion.div
                  initial={{ scale: 0.94, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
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
    </div>
  );
}
