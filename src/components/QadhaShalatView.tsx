import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookOpen,
  Settings2,
  Plus,
  Minus,
  Check,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import AppDetailHeader from './AppDetailHeader';
import { GlassCard } from './ui/GlassUI';
import { QadhaGuideSheet, QadhaNiatSheet } from './qadha/QadhaSheets';
import { QadhaSetupView } from './qadha/QadhaSetupView';
import {
  QADHA_PRAYERS,
  QADHA_QUOTES,
  QadhaCounts,
  QadhaPrayerKey,
  QadhaPrayerMeta,
  QadhaState,
  applyQadhaTargetSetup,
  clearQadhaState,
  countTodayCompletedPrayers,
  decrementQadhaPrayer,
  getTotalCompleted,
  getTotalTarget,
  incrementQadhaPrayer,
  isTodayPackageComplete,
  loadQadhaState,
  normalizeQadhaStateForToday,
  saveQadhaState,
} from '../data/qadhaData';
import { triggerFeedback } from '../utils/feedback';

interface QadhaShalatViewProps {
  onBack: () => void;
}

export default function QadhaShalatView({ onBack }: QadhaShalatViewProps) {
  const [state, setState] = useState<QadhaState>(() => loadQadhaState());
  const [isEditingTarget, setIsEditingTarget] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [activeNiatPrayer, setActiveNiatPrayer] = useState<QadhaPrayerMeta | null>(null);
  const [quoteIndex, setQuoteIndex] = useState<number>(() =>
    Math.floor(Math.random() * QADHA_QUOTES.length)
  );
  const [showPackageBanner, setShowPackageBanner] = useState(false);
  const [bannerDismissedToday, setBannerDismissedToday] = useState(false);
  const [pulsingKey, setPulsingKey] = useState<QadhaPrayerKey | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

  // Check day rollover when returning to the app after midnight
  useEffect(() => {
    const syncDay = () => {
      setState((prev) => {
        const normalized = normalizeQadhaStateForToday(prev);
        if (normalized !== prev) {
          saveQadhaState(normalized);
        }
        return normalized;
      });
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncDay();
    };

    window.addEventListener('focus', syncDay);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', syncDay);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    };
  }, []);

  const totalCompleted = useMemo(() => getTotalCompleted(state.completed), [state.completed]);
  const totalTarget = useMemo(() => getTotalTarget(state.target), [state.target]);
  const todayDoneCount = useMemo(
    () => countTodayCompletedPrayers(state.todayCount),
    [state.todayCount]
  );
  const todayPackageComplete = useMemo(
    () => isTodayPackageComplete(state.todayCount),
    [state.todayCount]
  );

  const overallPercent = useMemo(() => {
    if (totalTarget <= 0) return totalCompleted > 0 ? 100 : 0;
    return Math.min(100, Math.round((totalCompleted / totalTarget) * 100));
  }, [totalCompleted, totalTarget]);

  const showSetupScreen = !state.isSetupDone || isEditingTarget;

  const handleSaveTarget = (newTarget: QadhaCounts) => {
    setState((prev) => {
      const next = applyQadhaTargetSetup(prev, newTarget);
      saveQadhaState(next);
      return next;
    });
    setIsEditingTarget(false);
    triggerFeedback('complete');
  };

  const handleResetAll = () => {
    const fresh = clearQadhaState();
    setState(fresh);
    setIsEditingTarget(false);
    setShowPackageBanner(false);
    setBannerDismissedToday(false);
  };

  const handleIncrement = (key: QadhaPrayerKey) => {
    setPulsingKey(key);
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => setPulsingKey(null), 260);

    setState((prev) => {
      const { state: next, justCompletedPackage } = incrementQadhaPrayer(prev, key);
      saveQadhaState(next);

      if (justCompletedPackage) {
        triggerFeedback('complete');
        setBannerDismissedToday(false);
        setShowPackageBanner(true);
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => setShowPackageBanner(false), 6500);
      } else {
        triggerFeedback('tap');
      }
      return next;
    });
  };

  const handleDecrement = (key: QadhaPrayerKey) => {
    setState((prev) => {
      if (prev.completed[key] <= 0) return prev;
      const next = decrementQadhaPrayer(prev, key);
      saveQadhaState(next);
      triggerFeedback('tap');
      if (!isTodayPackageComplete(next.todayCount)) {
        setShowPackageBanner(false);
      }
      return next;
    });
  };

  const handleCycleQuote = () => {
    setQuoteIndex((prev) => (prev + 1) % QADHA_QUOTES.length);
  };

  const handleHeaderBack = () => {
    if (isEditingTarget && state.isSetupDone) {
      setIsEditingTarget(false);
    } else {
      onBack();
    }
  };

  const activeQuote = QADHA_QUOTES[quoteIndex];

  return (
    <motion.div
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 12 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="flex flex-col h-full overflow-hidden relative z-40 bg-transparent"
    >
      <AppDetailHeader
        title="Qadha Shalat"
        subtitle={showSetupScreen ? 'Atur Target' : 'Langkah Kecil Hari Ini'}
        onBack={handleHeaderBack}
        rightAction={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsGuideOpen(true)}
              aria-label="Buka panduan qadha"
              className="w-9.5 h-9.5 rounded-full flex items-center justify-center glass-subtle cursor-pointer transition-transform active:scale-95 shrink-0"
              style={{
                color: 'var(--text-primary)',
                borderColor: 'var(--glass-border)',
              }}
            >
              <BookOpen className="w-[17px] h-[17px]" strokeWidth={2.1} />
            </button>
            {state.isSetupDone && !isEditingTarget && (
              <button
                type="button"
                onClick={() => setIsEditingTarget(true)}
                aria-label="Atur target qadha"
                className="w-9.5 h-9.5 rounded-full flex items-center justify-center glass-subtle cursor-pointer transition-transform active:scale-95 shrink-0"
                style={{
                  color: 'var(--text-primary)',
                  borderColor: 'var(--glass-border)',
                }}
              >
                <Settings2 className="w-[17px] h-[17px]" strokeWidth={2.1} />
              </button>
            )}
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto overscroll-y-contain px-5 md:px-8 py-4 scrollbar-none">
        <div className="w-full max-w-xl mx-auto flex flex-col gap-4 pb-28 text-left">
          {showSetupScreen ? (
            <QadhaSetupView
              currentState={state}
              isEditingExisting={state.isSetupDone}
              onSubmit={handleSaveTarget}
              onCancel={state.isSetupDone ? () => setIsEditingTarget(false) : undefined}
              onResetAll={state.isSetupDone ? handleResetAll : undefined}
            />
          ) : (
            <>
              {/* Hero Summary Card */}
              <GlassCard radius="26px" className="p-5 flex flex-col gap-4">
                {/* Paket Hari Ini Dots */}
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[11px] font-bold uppercase tracking-[0.11em]"
                    style={{ color: 'var(--text-accent)' }}
                  >
                    Paket Hari Ini
                  </span>
                  <span
                    className="text-[12px] font-bold tabular-nums"
                    style={{
                      color: todayPackageComplete ? 'rgb(16, 185, 129)' : 'var(--text-secondary)',
                    }}
                  >
                    {todayDoneCount}/5 waktu
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {QADHA_PRAYERS.map((prayer) => {
                    const doneToday = state.todayCount[prayer.key] >= 1;
                    return (
                      <div key={prayer.key} className="flex flex-col items-center gap-1.5">
                        <motion.div
                          animate={doneToday ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                          transition={{ duration: 0.25 }}
                          className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-[13px] border transition-colors"
                          style={
                            doneToday
                              ? {
                                  background: 'var(--primary-gradient)',
                                  borderColor: 'rgba(255,255,255,0.45)',
                                  color: '#FFFFFF',
                                  boxShadow: '0 6px 14px var(--primary-glow)',
                                }
                              : {
                                  background: 'var(--glass-bg-subtle)',
                                  borderColor: 'var(--divider-color)',
                                  color: 'var(--text-muted)',
                                }
                          }
                          aria-label={`${prayer.label}: ${doneToday ? 'sudah hari ini' : 'belum hari ini'}`}
                        >
                          {prayer.shortLabel}
                        </motion.div>
                        <span
                          className="text-[10px] font-medium leading-none"
                          style={{
                            color: doneToday ? 'var(--text-primary)' : 'var(--text-muted)',
                          }}
                        >
                          {prayer.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Progress Headline */}
                <div
                  className="pt-3.5 border-t flex flex-col gap-2"
                  style={{ borderColor: 'var(--divider-color)' }}
                >
                  <div className="flex items-baseline justify-between gap-3 flex-wrap">
                    <div className="flex flex-col">
                      <span
                        className="text-[22px] sm:text-[24px] font-extrabold tracking-tight tabular-nums leading-tight"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {totalCompleted.toLocaleString('id-ID')} Shalat Dilunasi
                      </span>
                      <span
                        className="text-[12.5px] font-medium mt-0.5 tabular-nums"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {state.streakDays > 0
                          ? `${state.streakDays} hari istiqamah`
                          : 'Mulai langkah pertamamu hari ini'}
                        {totalTarget > 0 && ` · ${overallPercent}% dari target`}
                      </span>
                    </div>
                  </div>

                  {/* Soft Progress Bar */}
                  <div
                    className="w-full h-2.5 rounded-full overflow-hidden mt-1"
                    style={{ background: 'var(--glass-bg-subtle)' }}
                    role="progressbar"
                    aria-valuenow={overallPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Progres pelunasan qadha shalat"
                  >
                    <motion.div
                      className="h-full rounded-full"
                      initial={false}
                      animate={{ width: `${Math.max(totalCompleted > 0 ? 2 : 0, overallPercent)}%` }}
                      transition={{ duration: 0.35, ease: 'easeOut' }}
                      style={{ background: 'var(--primary-gradient)' }}
                    />
                  </div>
                </div>
              </GlassCard>

              {/* Soft Celebratory Banner on 5/5 Today */}
              <AnimatePresence>
                {(showPackageBanner || (todayPackageComplete && !bannerDismissedToday)) && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                    onClick={() => {
                      setShowPackageBanner(false);
                      setBannerDismissedToday(true);
                    }}
                    className="rounded-[22px] p-4 border flex items-start gap-3 cursor-pointer"
                    style={{
                      background: 'rgba(16, 185, 129, 0.12)',
                      borderColor: 'rgba(16, 185, 129, 0.26)',
                    }}
                  >
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        background: 'rgba(16, 185, 129, 0.18)',
                        color: 'rgb(16, 185, 129)',
                      }}
                    >
                      <Sparkles className="w-4.5 h-4.5" strokeWidth={2.2} />
                    </div>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span
                        className="text-[13.5px] font-extrabold leading-snug"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        Alhamdulillah, 1 Paket Hari Ini Selesai ✨
                      </span>
                      <span
                        className="text-[12px] leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Semoga Allah memberkahi setiap langkah kecilmu dan meneguhkan hati dalam istiqamah.
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* 5 Prayer Cards */}
              <div className="flex flex-col gap-3">
                {QADHA_PRAYERS.map((prayer) => {
                  const completed = state.completed[prayer.key];
                  const target = state.target[prayer.key];
                  const today = state.todayCount[prayer.key];
                  const isPulsing = pulsingKey === prayer.key;
                  const canDecrement = completed > 0;
                  const doneToday = today >= 1;

                  return (
                    <GlassCard
                      key={prayer.key}
                      radius="22px"
                      className="p-4 flex items-center justify-between gap-3"
                    >
                      {/* Left: Name, Niat button, subtle progress */}
                      <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className="text-[15.5px] font-extrabold leading-tight"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {prayer.label}
                          </span>

                          {doneToday && (
                            <span
                              className="w-4.5 h-4.5 rounded-full flex items-center justify-center shrink-0"
                              style={{
                                background: 'rgba(16, 185, 129, 0.16)',
                                color: 'rgb(16, 185, 129)',
                              }}
                              aria-label="Sudah dicicil hari ini"
                            >
                              <Check className="w-3 h-3" strokeWidth={3} />
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => setActiveNiatPrayer(prayer)}
                            className="h-8 px-3 rounded-full text-[11.5px] font-bold flex items-center gap-1 cursor-pointer active:scale-95 transition-transform border"
                            style={{
                              background: 'var(--primary-soft)',
                              borderColor: 'var(--glass-border-accent)',
                              color: 'var(--text-accent)',
                            }}
                          >
                            <BookOpen className="w-3 h-3" strokeWidth={2.2} />
                            <span>Niat</span>
                          </button>
                        </div>

                        <p
                          className="text-[12px] font-medium tabular-nums leading-snug"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Dilunasi:{' '}
                          <span style={{ color: 'var(--text-primary)' }}>
                            {completed.toLocaleString('id-ID')}
                          </span>
                          {target > 0 && ` / ${target.toLocaleString('id-ID')}`}
                          {today > 0 && (
                            <>
                              {' '}
                              ·{' '}
                              <span className="font-semibold" style={{ color: 'var(--text-accent)' }}>
                                Hari ini: +{today}
                              </span>
                            </>
                          )}
                        </p>
                      </div>

                      {/* Right: - and +1 controls */}
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleDecrement(prayer.key)}
                          disabled={!canDecrement}
                          aria-label={`Kurangi qadha ${prayer.label}`}
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center border transition-all ${
                            canDecrement
                              ? 'cursor-pointer active:scale-90 glass-subtle'
                              : 'opacity-30 cursor-not-allowed'
                          }`}
                          style={{
                            borderColor: 'var(--divider-color)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <Minus className="w-4 h-4" strokeWidth={2.4} />
                        </button>

                        <motion.button
                          type="button"
                          onClick={() => handleIncrement(prayer.key)}
                          animate={isPulsing ? { scale: [1, 0.92, 1.06, 1] } : { scale: 1 }}
                          transition={{ duration: 0.24, ease: 'easeOut' }}
                          aria-label={`Tambah 1 qadha ${prayer.label}`}
                          className="min-w-[60px] h-11 px-3 rounded-2xl font-extrabold text-[14px] text-white flex items-center justify-center gap-0.5 cursor-pointer active:scale-95 transition-transform tabular-nums"
                          style={{
                            background: 'var(--primary-gradient)',
                            boxShadow: '0 6px 14px var(--primary-glow)',
                          }}
                        >
                          <Plus className="w-3.5 h-3.5" strokeWidth={2.8} />
                          <span>1</span>
                        </motion.button>
                      </div>
                    </GlassCard>
                  );
                })}
              </div>

              {/* Footer Encouragement Card */}
              <GlassCard
                radius="24px"
                interactive
                onClick={handleCycleQuote}
                className="p-5 flex flex-col gap-2.5 mt-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[10.5px] font-bold uppercase tracking-[0.12em]"
                    style={{ color: 'var(--text-accent)' }}
                  >
                    Pengingat Hati
                  </span>
                  <span
                    className="flex items-center gap-1 text-[11px] font-semibold"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <RefreshCw className="w-3 h-3" strokeWidth={2.1} />
                    <span>Ganti pesan</span>
                  </span>
                </div>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={quoteIndex}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col gap-1.5"
                  >
                    <p
                      className="text-[13px] leading-relaxed italic"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      &ldquo;{activeQuote.text}&rdquo;
                    </p>
                    {activeQuote.source && (
                      <span
                        className="text-[11.5px] font-semibold"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        — {activeQuote.source}
                      </span>
                    )}
                  </motion.div>
                </AnimatePresence>
              </GlassCard>
            </>
          )}
        </div>
      </div>

      {/* Bottom Sheets */}
      <QadhaNiatSheet prayer={activeNiatPrayer} onClose={() => setActiveNiatPrayer(null)} />
      <QadhaGuideSheet isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
    </motion.div>
  );
}
