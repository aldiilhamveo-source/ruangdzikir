import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronLeft,
  X,
  Volume2,
  VolumeX,
  ArrowRight,
  Clock,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Check,
  Compass,
} from 'lucide-react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useWakeLock } from '../../hooks/useWakeLock';
import {
  TOTAL_QUESTION_STEPS,
  RuangHatiAnswers,
  PersonalizedGuide,
  generateRuangHatiGuide,
  generateRuangHatiCompletion,
  getCompletionAtmosphereForMood,
  getAnswerLabel,
  getContextualQuestion,
  reconcileAnswersAfterChange,
  isNonSpecificIntention,
  sanitizeSavedAnswers,
} from '../../data/ruangHatiData';
import {
  getRuangHatiSoundEnabled,
  setRuangHatiSoundEnabled,
  unlockRuangHatiAudio,
  playChoiceSelect,
  playStepForward,
  playStepBack,
  playGuideTap,
  playCompletionClosing,
} from '../../utils/ruangHatiAudio';
import {
  ProgressiveAudioStage,
  startProgressiveAmbient,
  setProgressiveAudioStage,
  updateGenerationSound,
  resolveProgressiveAmbient,
  stopProgressiveAmbient,
} from '../../utils/ruangHatiProcessingAudio';
import {
  velvetAudioEngine,
  VelvetMode,
} from '../../utils/velvetAudioEngine';
import { EmotionId } from '../../data/ruangHatiContextEngine';
import {
  applySystemStatusBarColor,
  getAppThemeTopHex,
  getMoodTopHex,
} from '../../utils/statusBarColor';
import { isAndroid } from '../../utils/platform';
import { RuangHatiAurora, AuroraPhase } from './RuangHatiAurora';
import { RuangHatiQuestionStage } from './RuangHatiQuestionStage';
import { RuangHatiMoodSliderStage } from './RuangHatiMoodSliderStage';
import {
  DEFAULT_MOOD_SLIDER_INDEX,
  MOOD_SLIDER_SPECS,
  RuangHatiCraftingBlob,
  getMoodUiTokens,
} from './RuangHatiMoodBlob';
import {
  RuangHatiBreathingIntroStage,
  RuangHatiBreathingStage,
  shouldShowBreathingPreparation,
} from './RuangHatiBreathingStage';
import { usePerformanceConfig } from '../../performance';

type ScreenPhase =
  | 'questions'
  | 'generating'
  | 'breathing-intro'
  | 'breathing'
  | 'result'
  | 'guided'
  | 'complete';

interface SavedSession {
  answers: RuangHatiAnswers;
  guidedStep: number;
  practiceCounts: Record<string, number>;
  updatedAt: number;
}

interface RuangHatiViewProps {
  onClose: (exitingMood?: EmotionId | null) => void;
  themeColor: 'blue' | 'pink';
  isDarkMode: boolean;
  /** Attached to root full-screen container so App's opening portal directly reveals Ruang Hati */
  portalContainerRef?: React.RefObject<HTMLDivElement | null>;
  /** True while App's opening or closing portal transition is animating */
  isPortalEntering?: boolean;
  /** True while App is actively running the reverse exit portal back to Beranda */
  isExiting?: boolean;
  /** True when opened via the App-level Shape Transition so Question 1 is pre-rendered ready */
  enteredViaShapeTransition?: boolean;
}

const EMPTY_ANSWERS: RuangHatiAnswers = {
  emotion: null,
  need: null,
  intention: null,
  duration: null,
};

const STEP_AUDIO_STAGES: readonly ProgressiveAudioStage[] = ['q1', 'q2', 'q3', 'q4'];

function getQuestionAudioStage(step: number): ProgressiveAudioStage {
  const clamped = Math.max(0, Math.min(STEP_AUDIO_STAGES.length - 1, step));
  return STEP_AUDIO_STAGES[clamped];
}

export default function RuangHatiView({
  onClose,
  themeColor,
  isDarkMode,
  portalContainerRef,
  isPortalEntering = false,
  isExiting = false,
  enteredViaShapeTransition = false,
}: RuangHatiViewProps) {
  const perfConfig = usePerformanceConfig();
  const [savedSession, setSavedSession] = useLocalStorage<SavedSession | null>(
    'ruangDzikir_ruangHatiSession_v1',
    null
  );

  const [phase, setPhase] = useState<ScreenPhase>('questions');
  // 1 = forward swipe-left, -1 = back swipe-right
  const [stageDirection, setStageDirection] = useState<1 | -1>(1);
  const [questionStep, setQuestionStep] = useState<number>(0);
  const [questionVisitId, setQuestionVisitId] = useState<number>(0);
  // Scoped strictly to a visitId so clicking Question 1 NEVER flips CSS classes & replays its entrance!
  const [instantRevealVisitId, setInstantRevealVisitId] = useState<number | null>(() =>
    enteredViaShapeTransition ? 0 : null
  );
  const [direction, setDirection] = useState<1 | -1>(1);
  const [answers, setAnswers] = useState<RuangHatiAnswers>(EMPTY_ANSWERS);
  const [previewMood, setPreviewMood] = useState<EmotionId>(
    () => MOOD_SLIDER_SPECS[DEFAULT_MOOD_SLIDER_INDEX].id
  );
  const [justSelected, setJustSelected] = useState<{ visitId: number; id: string | number } | null>(
    null
  );
  const [guide, setGuide] = useState<PersonalizedGuide | null>(null);

  // Guided Worship Mode states
  const [guidedIndex, setGuidedIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [practiceCounts, setPracticeCounts] = useState<Record<string, number>>({});
  const [showOptionalCounter, setShowOptionalCounter] = useState<boolean>(false);

  // Sound toggle state (persisted locally)
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => getRuangHatiSoundEnabled());
  // Keep screen awake automatically during guided breathing so display never dims mid-cycle
  const { acquire: acquireBreathingWakeLock, release: releaseBreathingWakeLock } = useWakeLock();
  const processingIntensityRef = useRef<number>(0);

  const isClosingRef = useRef<boolean>(false);
  const hasTouchedMoodSliderRef = useRef<boolean>(false);
  const advanceTimerRef = useRef<number | null>(null);
  const generateTimerRef = useRef<number | null>(null);
  const resolveTimerRef = useRef<number | null>(null);
  const processingRafRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (generateTimerRef.current !== null) {
      window.clearTimeout(generateTimerRef.current);
      generateTimerRef.current = null;
    }
    if (resolveTimerRef.current !== null) {
      window.clearTimeout(resolveTimerRef.current);
      resolveTimerRef.current = null;
    }
    if (processingRafRef.current !== null) {
      window.cancelAnimationFrame(processingRafRef.current);
      processingRafRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (isExiting) {
      isClosingRef.current = true;
      clearTimers();
    }
  }, [isExiting, clearTimers]);

  useEffect(() => {
    return () => {
      const wasPlannedExit = isClosingRef.current;
      isClosingRef.current = true;
      clearTimers();
      if (wasPlannedExit) {
        // Smooth exit fade-out was already initiated by handleCloseRuangHati
        return;
      }
      // Abrupt unmount: stop & disconnect every oscillator/LFO/node cleanly
      velvetAudioEngine.disposeImmediate();
    };
  }, [clearTimers]);

  const goToPhase = useCallback((nextPhase: ScreenPhase, dir: 1 | -1 = 1) => {
    setStageDirection(dir);
    setPhase(nextPhase);
  }, []);

  // Unified VelvetAudioEngine orchestration:
  // - Single rotating session theme locked from Ruang Hati entry through Breathe (mood slider NEVER changes music)
  // - Entering Breathe only activates the looping dual-formant Pink Noise breath layer
  // - Prayer / Dzikir ('result', 'guided', 'complete') is strictly silent (1.1s fade-out -> 1.2s full stop/disconnect/suspend)
  useEffect(() => {
    if (isExiting || isClosingRef.current) return;

    if (!soundEnabled) {
      velvetAudioEngine.muteSmooth();
      return;
    }

    if (phase === 'result' || phase === 'guided' || phase === 'complete') {
      velvetAudioEngine.fadeOutForPrayer();
      return;
    }

    if (phase === 'breathing') {
      velvetAudioEngine.setMode('breathe');
      return;
    }

    const velvetMode: VelvetMode = phase === 'generating' ? 'generating' : 'ambient';
    velvetAudioEngine.setMode(velvetMode);
  }, [phase, soundEnabled, isExiting]);

  // Automatically keep device screen awake (no dimming/sleeping) throughout breathing preparation
  useEffect(() => {
    const isBreathingActive = phase === 'breathing-intro' || phase === 'breathing';

    if (isBreathingActive) {
      void acquireBreathingWakeLock({ silent: true });
    } else {
      void releaseBreathingWakeLock();
    }
  }, [phase, acquireBreathingWakeLock, releaseBreathingWakeLock]);

  // Synchronize top status bar + html/body background seamlessly with the active mood & phase
  useEffect(() => {
    if (isExiting) {
      applySystemStatusBarColor(getAppThemeTopHex(themeColor, isDarkMode));
      return;
    }
    // Dynamic 3-phase Breathe sky canvas owns live status bar color interpolation during Breathe
    if (phase === 'breathing-intro' || phase === 'breathing') {
      return;
    }
    const moodForBar =
      phase === 'questions' && questionStep === 0
        ? previewMood
        : (answers.emotion ?? previewMood);
    applySystemStatusBarColor(getMoodTopHex(moodForBar, isDarkMode));
  }, [phase, questionStep, previewMood, answers.emotion, isDarkMode, themeColor, isExiting]);

  const handleToggleSound = () => {
    if (isExiting || isClosingRef.current) return;
    unlockRuangHatiAudio();
    const next = !soundEnabled;
    setSoundEnabled(next);
    setRuangHatiSoundEnabled(next);
    if (!next) {
      // Smooth 0.3s fade-out on Mute (no instant cut)
      velvetAudioEngine.muteSmooth();
    } else if (phase === 'result' || phase === 'guided' || phase === 'complete') {
      // Prayer / Dzikir stays strictly silent even when audio preference is toggled on
      velvetAudioEngine.fadeOutForPrayer();
    } else {
      // Smooth 0.3s fade-in on Unmute preserving the locked session theme
      velvetAudioEngine.unmuteSmooth();
    }
  };

  const handleSelectChoice = (field: keyof RuangHatiAnswers, value: string | number) => {
    unlockRuangHatiAudio();
    if (soundEnabled && phase === 'questions') {
      startProgressiveAmbient(getQuestionAudioStage(questionStep));
    }
    playChoiceSelect();
    clearTimers();

    // Deterministically update & reconcile downstream answers if an earlier answer changed
    const nextAnswers = reconcileAnswersAfterChange(answers, field, value);
    setAnswers(nextAnswers);
    if (field === 'emotion') {
      hasTouchedMoodSliderRef.current = true;
      setPreviewMood(value as EmotionId);
      // Keep relaxing default ambience untouched during Ruang Hati selection
    }

    const isLastQuestion = questionStep >= TOTAL_QUESTION_STEPS - 1;

    if (!isLastQuestion) {
      // Immediately advance to the next question on click (zero lingering delay, zero Q1 replay)
      setJustSelected(null);
      setDirection(1);
      setQuestionStep((prev) => Math.min(TOTAL_QUESTION_STEPS - 1, prev + 1));
      setQuestionVisitId((v) => v + 1);
      playStepForward();
    } else {
      // Immediately enter AI Processing screen while pre-rendering the next destination portal
      setJustSelected(null);
      const builtGuide = generateRuangHatiGuide(nextAnswers);
      setGuide(builtGuide);
      setGuidedIndex(0);
      setPracticeCounts({});
      setIsPaused(false);
      processingIntensityRef.current = 0.08;

      const needsBreathing = shouldShowBreathingPreparation(nextAnswers.emotion);
      if (needsBreathing) {
        // Acquire inside tap gesture for strict iOS Safari / mobile wake-lock permission
        void acquireBreathingWakeLock({ silent: true });
      }

      // Swipe-left smoothly into generating screen
      goToPhase('generating', 1);
      setProgressiveAudioStage('generating');

      setSavedSession({
        answers: builtGuide.answers,
        guidedStep: 0,
        practiceCounts: {},
        updatedAt: Date.now(),
      });

      const startedAt = performance.now();
      const peakMs = 2500;

      const stepIntensity = (now: number) => {
        const linear = Math.min(1, (now - startedAt) / peakMs);
        const eased =
          linear < 0.5
            ? 2 * linear * linear
            : 1 - Math.pow(-2 * linear + 2, 2) / 2;
        const intensity = 0.08 + eased * 0.92;

        processingIntensityRef.current = intensity;
        updateGenerationSound(intensity);

        if (linear < 1) {
          processingRafRef.current = window.requestAnimationFrame(stepIntensity);
        } else {
          processingRafRef.current = null;
        }
      };

      processingRafRef.current = window.requestAnimationFrame(stepIntensity);

      generateTimerRef.current = window.setTimeout(() => {
        if (processingRafRef.current !== null) {
          window.cancelAnimationFrame(processingRafRef.current);
          processingRafRef.current = null;
        }
        processingIntensityRef.current = 0;

        if (needsBreathing) {
          updateGenerationSound(0);
          setProgressiveAudioStage('q1');
          goToPhase('breathing-intro', 1);
        } else {
          // Mandatory silent Prayer fade-out + swipe-left straight into Prayer Guide
          resolveProgressiveAmbient();
          goToPhase('result', 1);
        }
      }, 1360);
    }
  };

  const handleStartBreathingFromIntro = useCallback(() => {
    unlockRuangHatiAudio();
    // Ensure screen stays awake immediately inside user tap gesture (iOS Safari safe)
    void acquireBreathingWakeLock({ silent: true });
    if (soundEnabled) {
      // Keep the locked session ambience unchanged; only activate the Breath noise layer
      velvetAudioEngine.setMode('breathe');
    }
    playStepForward();
    clearTimers();
    goToPhase('breathing', 1);
  }, [acquireBreathingWakeLock, soundEnabled, clearTimers, goToPhase]);

  const handleProceedFromBreathing = useCallback(() => {
    unlockRuangHatiAudio();
    void releaseBreathingWakeLock();
    // Mandatory Prayer Entry: begin 1.15s auto fade-out immediately on button tap
    velvetAudioEngine.fadeOutForPrayer();
    playStepForward();
    clearTimers();
    goToPhase('result', 1);
  }, [releaseBreathingWakeLock, clearTimers, goToPhase]);

  const handlePreviousQuestion = () => {
    clearTimers();
    processingIntensityRef.current = 0;
    setJustSelected(null);
    if (questionStep > 0) {
      unlockRuangHatiAudio();
      const prevStep = questionStep - 1;
      if (prevStep === 0 && answers.emotion) {
        setPreviewMood(answers.emotion);
      }
      setDirection(-1);
      setQuestionStep(prevStep);
      setQuestionVisitId((v) => v + 1);
      playStepBack();
    } else {
      isClosingRef.current = true;
      stopProgressiveAmbient(1.1, { includeSfx: true, includeResolving: true });
      onClose(activeMood);
    }
  };

  const handleBackControl = () => {
    const isClosingFromStart = phase === 'questions' && questionStep === 0;
    if (!isClosingFromStart) {
      unlockRuangHatiAudio();
    }
    clearTimers();
    processingIntensityRef.current = 0;
    setJustSelected(null);

    if (phase === 'questions') {
      handlePreviousQuestion();
      return;
    }
    if (phase === 'generating' || phase === 'breathing-intro') {
      setDirection(-1);
      setQuestionStep(TOTAL_QUESTION_STEPS - 1);
      setQuestionVisitId((v) => v + 1);
      goToPhase('questions', -1);
      playStepBack();
      return;
    }
    if (phase === 'breathing') {
      goToPhase('breathing-intro', -1);
      playStepBack();
      return;
    }
    if (phase === 'result') {
      setDirection(-1);
      setQuestionStep(TOTAL_QUESTION_STEPS - 1);
      setQuestionVisitId((v) => v + 1);
      goToPhase('questions', -1);
      playStepBack();
      return;
    }
    if (phase === 'guided') {
      setIsPaused(false);
      goToPhase('result', -1);
      playStepBack();
      return;
    }
    if (phase === 'complete') {
      goToPhase('result', -1);
      playStepBack();
    }
  };

  const validSavedAnswers = sanitizeSavedAnswers(savedSession?.answers);

  const handleResumeSavedGuide = () => {
    if (!savedSession || !validSavedAnswers) return;
    unlockRuangHatiAudio();
    playChoiceSelect();
    clearTimers();
    setJustSelected(null);
    const restored = generateRuangHatiGuide(validSavedAnswers);
    setAnswers(validSavedAnswers);
    setGuide(restored);
    setGuidedIndex(Math.min(savedSession.guidedStep || 0, Math.max(0, restored.practices.length - 1)));
    setPracticeCounts(savedSession.practiceCounts || {});
    setIsPaused(false);
    velvetAudioEngine.fadeOutForPrayer();
    goToPhase('result', 1);
  };

  const handleStartGuided = (startIndex?: number) => {
    if (!guide) return;
    unlockRuangHatiAudio();
    playStepForward();
    if (typeof startIndex === 'number') {
      setGuidedIndex(startIndex);
    }
    setIsPaused(false);
    setShowOptionalCounter(false);
    goToPhase('guided', 1);
  };

  const handleRestartQuestions = () => {
    unlockRuangHatiAudio();
    playStepBack();
    clearTimers();
    const nextVisit = questionVisitId + 1;
    setJustSelected(null);
    setDirection(-1);
    setQuestionStep(0);
    setQuestionVisitId(nextVisit);
    setInstantRevealVisitId(nextVisit);
    setAnswers(EMPTY_ANSWERS);
    setPreviewMood(MOOD_SLIDER_SPECS[DEFAULT_MOOD_SLIDER_INDEX].id);
    setIsPaused(false);
    setGuide(null);
    setGuidedIndex(0);
    setPracticeCounts({});
    goToPhase('questions', -1);
  };

  const handleRepeatGuide = () => {
    if (!guide) return;
    unlockRuangHatiAudio();
    playStepForward();
    setGuidedIndex(0);
    setPracticeCounts({});
    setIsPaused(false);
    setShowOptionalCounter(false);
    setSavedSession({
      answers: guide.answers,
      guidedStep: 0,
      practiceCounts: {},
      updatedAt: Date.now(),
    });
    goToPhase('guided', 1);
  };

  const persistGuidedProgress = useCallback(
    (nextStep: number, nextCounts: Record<string, number>) => {
      if (!guide) return;
      setSavedSession({
        answers: guide.answers,
        guidedStep: nextStep,
        practiceCounts: nextCounts,
        updatedAt: Date.now(),
      });
    },
    [guide, setSavedSession]
  );

  const handleGuidedNext = () => {
    if (!guide) return;
    unlockRuangHatiAudio();
    setShowOptionalCounter(false);

    if (guidedIndex < guide.practices.length - 1) {
      const nextIdx = guidedIndex + 1;
      setDirection(1);
      setGuidedIndex(nextIdx);
      persistGuidedProgress(nextIdx, practiceCounts);
      playStepForward();
    } else {
      const closingAtmo = getCompletionAtmosphereForMood(guide.answers.emotion);
      playCompletionClosing(closingAtmo.audioProfile);
      persistGuidedProgress(0, {});
      goToPhase('complete', 1);
    }
  };

  const handleGuidedPrev = () => {
    if (!guide || guidedIndex <= 0) return;
    unlockRuangHatiAudio();
    setShowOptionalCounter(false);
    const prevIdx = guidedIndex - 1;
    setDirection(-1);
    setGuidedIndex(prevIdx);
    persistGuidedProgress(prevIdx, practiceCounts);
    playStepBack();
  };

  const handleTapCounter = (practiceId: string, recommendedCount: number | null) => {
    unlockRuangHatiAudio();
    playGuideTap();
    setPracticeCounts((prev) => {
      const current = prev[practiceId] || 0;
      const nextVal = recommendedCount !== null ? Math.min(recommendedCount, current + 1) : current + 1;
      const updated = { ...prev, [practiceId]: nextVal };
      persistGuidedProgress(guidedIndex, updated);
      return updated;
    });
  };

  const handleResetPracticeCount = (practiceId: string) => {
    unlockRuangHatiAudio();
    setPracticeCounts((prev) => {
      const updated = { ...prev, [practiceId]: 0 };
      persistGuidedProgress(guidedIndex, updated);
      return updated;
    });
  };

  const getAuroraPhaseFor = (targetPhase: ScreenPhase): AuroraPhase =>
    targetPhase === 'generating'
      ? 'generating'
      : targetPhase === 'breathing-intro' || targetPhase === 'breathing'
      ? 'breathing'
      : targetPhase === 'complete'
      ? 'complete'
      : targetPhase === 'questions'
      ? 'ambient'
      : 'calm';

  const activeMood =
    phase === 'questions' && questionStep === 0
      ? previewMood
      : guide?.answers.emotion ?? answers.emotion ?? previewMood;

  const moodUi = useMemo(
    () => getMoodUiTokens(activeMood, isDarkMode),
    [activeMood, isDarkMode]
  );

  const completion = useMemo(() => {
    if (!guide) return null;
    return generateRuangHatiCompletion({
      emotion: guide.answers.emotion,
      need: guide.answers.need,
      intention: guide.answers.intention,
      duration: guide.estimatedMinutes,
      practices: guide.practices,
    });
  }, [guide]);

  const currentQuestion = getContextualQuestion(questionStep, answers);
  const currentPractice = guide ? guide.practices[guidedIndex] : null;
  const currentPracticeCount = currentPractice ? practiceCounts[currentPractice.id] || 0 : 0;

  const themeCanvasBg = moodUi.canvasBg;

  const useStageSwipe = perfConfig.stageSwipeEnabled && !isAndroid;

  const stageSwipeVariants = useStageSwipe
    ? {
        enter: (dir: 1 | -1) => ({
          x: dir > 0 ? '100%' : '-28%',
          opacity: dir > 0 ? 0.96 : 0.55,
        }),
        center: {
          x: '0%',
          opacity: 1,
        },
        exit: (dir: 1 | -1) => ({
          x: dir > 0 ? '-28%' : '100%',
          opacity: dir > 0 ? 0.4 : 0.92,
        }),
      }
    : {
        enter: { opacity: 0, y: 6 },
        center: { opacity: 1, y: 0 },
        exit: { opacity: 0 },
      };

  const stageTransitionDuration = useStageSwipe
    ? 0.44
    : isAndroid
    ? 0.18
    : perfConfig.tier === 'low'
    ? 0.18
    : 0.08;

  const scrimBackdrop =
    isAndroid
      ? undefined
      : perfConfig.blurMode === 'full'
      ? 'blur(18px) saturate(150%)'
      : perfConfig.blurMode === 'reduced'
      ? 'blur(10px) saturate(135%)'
      : undefined;

  const ctaButtonBackdrop =
    isAndroid
      ? undefined
      : perfConfig.blurMode === 'full'
      ? 'blur(20px) saturate(160%)'
      : perfConfig.blurMode === 'reduced'
      ? 'blur(10px) saturate(140%)'
      : undefined;

  const secondaryFrostedBackdrop =
    isAndroid
      ? undefined
      : perfConfig.blurMode === 'full'
      ? 'blur(24px) saturate(170%)'
      : perfConfig.blurMode === 'reduced'
      ? 'blur(12px) saturate(140%)'
      : undefined;

  const getSwipeMotionProps = () => ({
    custom: stageDirection,
    variants: stageSwipeVariants,
    initial: 'enter' as const,
    animate: 'center' as const,
    exit: 'exit' as const,
    transition: {
      duration: stageTransitionDuration,
      ease: useStageSwipe ? ([0.22, 1, 0.36, 1] as const) : ('easeOut' as const),
    },
    className: 'absolute inset-0 z-10 flex flex-col w-full max-w-full h-full overflow-hidden box-border',
    style: {
      background: themeCanvasBg,
      willChange: useStageSwipe ? ('transform, opacity' as const) : ('opacity' as const),
      WebkitBackfaceVisibility: 'hidden' as const,
      backfaceVisibility: 'hidden' as const,
    },
  });

  const renderTopHeader = (forPhase: ScreenPhase) => (
    <header
      className="relative z-30 shrink-0 w-full max-w-3xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-3"
      style={{
        paddingTop: 'max(16px, env(safe-area-inset-top, 0px))',
        paddingBottom: '8px',
        minHeight: '56px',
      }}
    >
      {/* Minimal Back / Close Control */}
      <button
        type="button"
        data-rh-exit={forPhase === 'questions' && questionStep === 0 ? 'true' : undefined}
        onClick={handleBackControl}
        aria-label={forPhase === 'questions' && questionStep === 0 ? 'Tutup Ruang Hati' : 'Kembali'}
        className="w-10 h-10 rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer shrink-0"
        style={{
          background: moodUi.softSurfaceBg,
          boxShadow: moodUi.softSurfaceShadow,
          color: 'var(--text-primary)',
        }}
      >
        {forPhase === 'questions' && questionStep === 0 ? (
          <X className="w-[18px] h-[18px]" strokeWidth={2.1} />
        ) : (
          <ChevronLeft className="w-5 h-5" strokeWidth={2.2} />
        )}
      </button>

      {/* Minimal Center Progress Indicator */}
      <div className="flex-1 flex items-center justify-center min-w-0">
        {forPhase === 'questions' && (
          <div
            className="flex items-center gap-1.5"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={TOTAL_QUESTION_STEPS}
            aria-valuenow={questionStep + 1}
            aria-label={`Langkah ${questionStep + 1} dari ${TOTAL_QUESTION_STEPS}`}
          >
            {Array.from({ length: TOTAL_QUESTION_STEPS }, (_, stepIdx) => {
              const isDone = stepIdx < questionStep;
              const isCurrent = stepIdx === questionStep;
              return (
                <span
                  key={stepIdx}
                  className="h-1 rounded-full transition-all duration-300"
                  style={{
                    width: isCurrent ? '24px' : '8px',
                    background:
                      isCurrent || isDone
                        ? moodUi.progressFill
                        : isDarkMode
                        ? 'rgba(255, 255, 255, 0.16)'
                        : 'rgba(15, 23, 42, 0.12)',
                    opacity: isDone ? 0.55 : 1,
                  }}
                />
              );
            })}
          </div>
        )}

        {forPhase === 'guided' && guide && (
          <div className="flex items-center gap-2">
            <span
              className="text-[11.5px] font-bold tracking-wide tabular-nums"
              style={{ color: 'var(--text-secondary)' }}
            >
              {guidedIndex + 1} / {guide.practices.length}
            </span>
          </div>
        )}

        {(forPhase === 'result' || forPhase === 'complete') && (
          <span
            className="text-[11px] font-bold uppercase tracking-[0.16em]"
            style={{ color: 'var(--text-muted)' }}
          >
            Ruang Hati
          </span>
        )}
      </div>

      {/* Right Controls: Sound Toggle + Quick Close when deeper */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={handleToggleSound}
          aria-label={soundEnabled ? 'Matikan suara Ruang Hati' : 'Nyalakan suara Ruang Hati'}
          title={soundEnabled ? 'Suara aktif' : 'Suara senyap'}
          className="w-10 h-10 rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
          style={{
            background: moodUi.softSurfaceBg,
            boxShadow: moodUi.softSurfaceShadow,
            color: soundEnabled ? moodUi.accentText : 'var(--text-muted)',
          }}
        >
          {soundEnabled ? (
            <Volume2 className="w-[17px] h-[17px]" strokeWidth={2.1} />
          ) : (
            <VolumeX className="w-[17px] h-[17px]" strokeWidth={2.1} />
          )}
        </button>

        {!(forPhase === 'questions' && questionStep === 0) && (
          <button
            type="button"
            data-rh-exit="true"
            onClick={() => {
              isClosingRef.current = true;
              clearTimers();
              stopProgressiveAmbient(0.7, { includeSfx: true, includeResolving: true });
              onClose(activeMood);
            }}
            aria-label="Keluar dari Ruang Hati"
            className="w-10 h-10 rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
            style={{
              background: moodUi.softSurfaceBg,
              boxShadow: moodUi.softSurfaceShadow,
              color: 'var(--text-secondary)',
            }}
          >
            <X className="w-[17px] h-[17px]" strokeWidth={2.1} />
          </button>
        )}
      </div>
    </header>
  );

  return (
    <div
      ref={portalContainerRef}
      onPointerDown={(e) => {
        if (isExiting || isClosingRef.current) return;
        const target = e.target as HTMLElement | null;
        if (target?.closest('[data-rh-exit="true"]')) return;
        if (soundEnabled && phase !== 'result' && phase !== 'guided' && phase !== 'complete') {
          unlockRuangHatiAudio();
          const targetMode: VelvetMode =
            phase === 'generating'
              ? 'generating'
              : phase === 'breathing'
              ? 'breathe'
              : 'ambient';
          velvetAudioEngine.start({
            mode: targetMode,
            theme: phase === 'breathing' ? undefined : 'default',
          });
        }
      }}
      className={`fixed inset-x-0 top-0 -bottom-[2px] z-[80] w-full overflow-hidden overflow-x-hidden select-none ${
        isPortalEntering ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
      style={{
        height: 'calc(100% + 2px)',
        background: themeCanvasBg,
        paddingLeft: 'env(safe-area-inset-left, 0px)',
        paddingRight: 'env(safe-area-inset-right, 0px)',
        WebkitBackfaceVisibility: 'hidden',
        backfaceVisibility: 'hidden',
      }}
    >
      {/* Smooth Stage Stack (all stages are absolute inset-0; avoid popLayout horizontal shift bugs on Android) */}
      <div className="relative w-full max-w-full h-full overflow-hidden box-border">
        <AnimatePresence initial={false} custom={stageDirection}>
        {/* ================================================================
            STAGE 1: STEP-BY-STEP PERSONALIZATION WITH STAGGERED ENTRANCE
           ================================================================ */}
        {phase === 'questions' && currentQuestion && (
          <motion.div key="rh-stage-questions" {...getSwipeMotionProps()}>
            <RuangHatiAurora
              phase={getAuroraPhaseFor('questions')}
              isDarkMode={isDarkMode}
              themeColor={themeColor}
              mood={activeMood}
            />
            {renderTopHeader('questions')}
            <div className="relative z-20 flex-1 min-h-0 w-full flex flex-col overflow-hidden">
              <AnimatePresence initial={false} mode="wait">
                {questionStep === 0 && currentQuestion.field === 'emotion' ? (
                  <RuangHatiMoodSliderStage
                    key={`mood-slider-${questionVisitId}`}
                    question={currentQuestion}
                    selectedValue={answers.emotion}
                    direction={direction}
                    isDarkMode={isDarkMode}
                    hasSavedGuide={Boolean(validSavedAnswers)}
                    onPreviewMood={(mood) => {
                      hasTouchedMoodSliderRef.current = true;
                      setPreviewMood(mood);
                      // Music strictly does NOT change when sliding mood
                    }}
                    onConfirmMood={(mood) => handleSelectChoice('emotion', mood)}
                    onResumeSavedGuide={handleResumeSavedGuide}
                  />
                ) : (
                  <RuangHatiQuestionStage
                    key={`q-${currentQuestion.step}-${questionVisitId}-${currentQuestion.title}`}
                    question={currentQuestion}
                    selectedValue={answers[currentQuestion.field]}
                    justSelectedId={
                      justSelected && justSelected.visitId === questionVisitId ? justSelected.id : null
                    }
                    direction={direction}
                    isDarkMode={isDarkMode}
                    mood={activeMood}
                    questionStep={questionStep}
                    hasSavedGuide={Boolean(validSavedAnswers)}
                    isInitialMount={questionVisitId === 0 && questionStep === 0}
                    instantReveal={instantRevealVisitId === questionVisitId}
                    onSelectChoice={handleSelectChoice}
                    onPreviousQuestion={handlePreviousQuestion}
                    onResumeSavedGuide={handleResumeSavedGuide}
                  />
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* ================================================================
            STAGE 2: SIGNATURE GENERATING TRANSITION
           ================================================================ */}
        {phase === 'generating' && (
          <motion.div key="rh-stage-generating" {...getSwipeMotionProps()}>
            <RuangHatiAurora
              phase={getAuroraPhaseFor('generating')}
              isDarkMode={isDarkMode}
              themeColor={themeColor}
              mood={activeMood}
            />
            {renderTopHeader('generating')}
            <div className="relative z-20 flex-1 min-h-0 w-full flex flex-col overflow-hidden">
              <motion.div
                key="generating-stage"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                className="flex-1 flex flex-col items-center justify-center text-center px-8 pb-16 max-w-xl mx-auto"
              >
                <div className="mb-3">
                  <RuangHatiCraftingBlob
                    mood={activeMood}
                    isDarkMode={isDarkMode}
                    themeColor={themeColor}
                  />
                </div>

                <h2
                  className="text-[24px] sm:text-[28px] font-extrabold tracking-tight leading-snug"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Merangkai panduan untukmu...
                </h2>
                <p
                  className="text-[14px] sm:text-[15px] font-medium leading-relaxed mt-3 max-w-sm"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Menyiapkan dzikir dan doa sesuai kebutuhan hatimu.
                </p>
              </motion.div>
            </div>
          </motion.div>
        )}

        {/* ================================================================
            STAGE 2.4: BREATHING OPENING CUE (ABA-ABA) -> Swipe Left -> Active Breathing
           ================================================================ */}
        {phase === 'breathing-intro' && guide && (
          <motion.div key="rh-stage-breathing-intro" {...getSwipeMotionProps()}>
            {renderTopHeader('breathing-intro')}
            <RuangHatiBreathingIntroStage
              mood={activeMood}
              isDarkMode={isDarkMode}
              onStartBreathing={handleStartBreathingFromIntro}
              onSkip={handleProceedFromBreathing}
            />
          </motion.div>
        )}

        {/* ================================================================
            STAGE 2.5: ACTIVE GUIDED BREATHING (Sky Clouds, Frosted Halo Rings & Calm Cloud Face)
           ================================================================ */}
        {phase === 'breathing' && guide && (
          <motion.div key="rh-stage-breathing" {...getSwipeMotionProps()}>
            {renderTopHeader('breathing')}
            <RuangHatiBreathingStage
              mood={activeMood}
              isDarkMode={isDarkMode}
              themeColor={themeColor}
              isActive={phase === 'breathing'}
              soundEnabled={soundEnabled}
              onProceed={handleProceedFromBreathing}
            />
          </motion.div>
        )}

        {/* ================================================================
            STAGE 3: PERSONALIZED GUIDE RESULT (Swipe Left Entry)
           ================================================================ */}
        {phase === 'result' && guide && (
          <motion.div key="rh-stage-result" {...getSwipeMotionProps()}>
            <RuangHatiAurora
              phase={getAuroraPhaseFor('result')}
              isDarkMode={isDarkMode}
              themeColor={themeColor}
              mood={activeMood}
            />
            {renderTopHeader('result')}
            <div className="relative z-20 flex-1 flex flex-col min-h-0 w-full">
              <div
                className="flex-1 overflow-y-auto scrollbar-none px-6 sm:px-8 pt-4 w-full max-w-2xl mx-auto"
                style={{ paddingBottom: 'calc(140px + env(safe-area-inset-bottom, 0px))' }}
              >
                {/* Personalized Editorial Header */}
                <div className="text-left mb-6">
                  <h1
                    className="text-[28px] sm:text-[34px] font-extrabold tracking-[-0.025em] leading-[1.16]"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {guide.title}
                  </h1>
                  <p
                    className="text-[14px] sm:text-[15px] font-medium leading-relaxed mt-3"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {guide.description}
                    {guide.intentionNote ? ` ${guide.intentionNote}` : ''}
                  </p>

                  {/* Metadata Strip */}
                  <div className="flex items-center flex-wrap gap-x-4 gap-y-2 mt-5">
                    <span
                      className="inline-flex items-center gap-1.5 text-[12px] font-bold"
                      style={{ color: moodUi.accentText }}
                    >
                      <Clock className="w-3.5 h-3.5" strokeWidth={2.2} />
                      <span>Sekitar {guide.estimatedMinutes} menit</span>
                    </span>
                    <span
                      className="inline-flex items-center gap-1.5 text-[12px] font-bold"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <Layers className="w-3.5 h-3.5" strokeWidth={2.2} />
                      <span>{guide.practices.length} rangkaian</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleRestartQuestions}
                      className="text-[12px] font-bold underline underline-offset-4 cursor-pointer transition-opacity hover:opacity-75"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Ubah pilihan
                    </button>
                  </div>

                  {/* Subtle Context Reflection Tags */}
                  <div className="flex flex-wrap justify-start gap-1.5 mt-4">
                    {[
                      getAnswerLabel('emotion', guide.answers.emotion, guide.answers),
                      getAnswerLabel('need', guide.answers.need, guide.answers),
                      !isNonSpecificIntention(
                        guide.answers.emotion,
                        guide.answers.need,
                        guide.answers.intention
                      )
                        ? getAnswerLabel('intention', guide.answers.intention, guide.answers)
                        : '',
                    ]
                      .filter(Boolean)
                      .map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold"
                          style={{
                            background: moodUi.softSurfaceBg,
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                  </div>
                </div>

                {/* Ordered Sequence List */}
                <div className="flex flex-col gap-3 text-left">
                  <span
                    className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] px-1"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Rangkaian Bacaan
                  </span>

                  {guide.practices.map((item, idx) => {
                    const isCompletedStep = idx < guidedIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleStartGuided(idx)}
                        className="w-full text-left p-4.5 rounded-[22px] transition-transform active:scale-[0.985] cursor-pointer flex items-start gap-3.5"
                        style={{
                          background: moodUi.softSurfaceBg,
                          boxShadow: moodUi.softSurfaceShadow,
                        }}
                      >
                        <span
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[11.5px] font-extrabold shrink-0 mt-0.5 tabular-nums"
                          style={
                            isCompletedStep
                              ? {
                                  background: moodUi.buttonGradient,
                                  color: moodUi.buttonTextColor,
                                }
                              : {
                                  background: moodUi.softBadgeBg,
                                  color: moodUi.accentText,
                                }
                          }
                        >
                          {isCompletedStep ? <Check className="w-3.5 h-3.5" strokeWidth={2.6} /> : idx + 1}
                        </span>

                        <div className="flex-1 min-w-0 flex flex-col gap-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3
                              className="text-[14px] font-bold leading-snug"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {item.title}
                            </h3>
                            {item.recommendedCount && (
                              <span
                                className="text-[10.5px] font-bold shrink-0 tabular-nums"
                                style={{ color: moodUi.accentText }}
                              >
                                {item.recommendedCount}x
                              </span>
                            )}
                          </div>

                          <p
                            className="text-[12px] leading-relaxed line-clamp-2"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {item.reflectionNote}
                          </p>

                          <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 mt-1 text-[10.5px] font-medium">
                            <span style={{ color: 'var(--text-muted)' }}>{item.source}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Frosted Glass Bottom Mist Scrim (adapts blur & opacity cleanly by tier) */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 z-10 pointer-events-none"
                style={{
                  height: 'calc(108px + env(safe-area-inset-bottom, 0px))',
                  background: isDarkMode
                    ? perfConfig.blurMode === 'none'
                      ? 'linear-gradient(to top, rgba(12, 16, 15, 0.96) 0%, rgba(12, 16, 15, 0.80) 56%, transparent 100%)'
                      : 'linear-gradient(to top, rgba(12, 16, 15, 0.78) 0%, rgba(12, 16, 15, 0.42) 52%, transparent 100%)'
                    : perfConfig.blurMode === 'none'
                    ? 'linear-gradient(to top, rgba(250, 252, 255, 0.96) 0%, rgba(250, 252, 255, 0.82) 56%, transparent 100%)'
                    : 'linear-gradient(to top, rgba(250, 252, 255, 0.80) 0%, rgba(250, 252, 255, 0.42) 52%, transparent 100%)',
                  ...(scrimBackdrop
                    ? {
                        backdropFilter: scrimBackdrop,
                        WebkitBackdropFilter: scrimBackdrop,
                        maskImage: 'linear-gradient(to top, black 0%, black 50%, transparent 100%)',
                        WebkitMaskImage: 'linear-gradient(to top, black 0%, black 50%, transparent 100%)',
                      }
                    : {}),
                }}
              />

              {/* Floating Frosted Primary Action CTA */}
              <div
                className="absolute inset-x-0 z-20 px-6 flex justify-center pointer-events-none"
                style={{
                  bottom: 'max(16px, env(safe-area-inset-bottom, 0px))',
                }}
              >
                <button
                  type="button"
                  onClick={() => handleStartGuided()}
                  className="pointer-events-auto w-full max-w-md h-[54px] rounded-full font-extrabold text-[14px] tracking-wide flex items-center justify-center transition-transform active:scale-[0.98] cursor-pointer"
                  style={{
                    background: moodUi.buttonGradient,
                    color: moodUi.buttonTextColor,
                    boxShadow: moodUi.buttonShadow,
                    ...(ctaButtonBackdrop
                      ? { backdropFilter: ctaButtonBackdrop, WebkitBackdropFilter: ctaButtonBackdrop }
                      : {}),
                  }}
                >
                  <span>{guidedIndex > 0 ? 'Lanjutkan panduan' : 'Mulai panduan'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* ================================================================
            STAGE 4: GUIDED WORSHIP MODE (Swipe Left Entry)
           ================================================================ */}
        {phase === 'guided' && guide && currentPractice && (
          <motion.div key="rh-stage-guided" {...getSwipeMotionProps()}>
            <RuangHatiAurora
              phase={getAuroraPhaseFor('guided')}
              isDarkMode={isDarkMode}
              themeColor={themeColor}
              mood={activeMood}
            />
            {renderTopHeader('guided')}
            <div className="relative z-20 flex-1 flex flex-col min-h-0 w-full">
              {/* Subtle Overall Progress Bar + Pause/Resume Control */}
              <div className="shrink-0 w-full max-w-2xl mx-auto px-6 sm:px-8 pt-1 pb-2 flex items-center gap-3">
                <div
                  className="flex-1 h-1 rounded-full overflow-hidden"
                  style={{
                    background: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(15, 23, 42, 0.08)',
                  }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-400"
                    style={{
                      width: `${((guidedIndex + 1) / guide.practices.length) * 100}%`,
                      background: moodUi.progressFill,
                    }}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    unlockRuangHatiAudio();
                    playChoiceSelect();
                    setIsPaused((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer active:scale-95 transition-transform shrink-0"
                  style={{
                    background: moodUi.softSurfaceBg,
                    color: 'var(--text-secondary)',
                  }}
                >
                  {isPaused ? (
                    <>
                      <Play className="w-3 h-3 fill-current" />
                      <span>Lanjutkan</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3 h-3" strokeWidth={2.3} />
                      <span>Jeda</span>
                    </>
                  )}
                </button>
              </div>

              {/* Single Focused Activity Card (Width-locked, zero blanking, clean 180ms opacity + translateY) */}
              <div
                className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-none px-6 sm:px-8 pt-4 w-full max-w-2xl mx-auto box-border"
                style={{ paddingBottom: 'calc(140px + env(safe-area-inset-bottom, 0px))' }}
              >
                <div className="w-full max-w-full overflow-x-hidden box-border">
                  {isPaused ? (
                    <motion.div
                      key="paused-state"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                      className="w-full shrink-0 h-full min-h-[320px] flex flex-col items-center justify-center text-center gap-4 py-12 box-border"
                    >
                      <h2
                        className="text-[24px] font-extrabold tracking-tight"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        Panduan dijeda sejenak
                      </h2>
                      <p
                        className="text-[14px] font-medium max-w-xs leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Ambil waktu yang kamu butuhkan. Lanjutkan kapan saja saat hatimu siap.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          unlockRuangHatiAudio();
                          playChoiceSelect();
                          setIsPaused(false);
                        }}
                        className="mt-2 px-6 py-3 rounded-full font-bold text-[13px] inline-flex items-center gap-2 active:scale-95 transition-transform cursor-pointer"
                        style={{
                          background: moodUi.buttonGradient,
                          color: moodUi.buttonTextColor,
                          boxShadow: moodUi.buttonShadow,
                        }}
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>Lanjutkan bacaan</span>
                      </button>
                    </motion.div>
                  ) : (
                    <motion.div
                      key={`${currentPractice.id}-${guidedIndex}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                      className="w-full shrink-0 flex flex-col gap-5 text-left box-border"
                    >
                      {/* Title & Category */}
                      <div className="flex flex-col gap-1.5">
                        <span
                          className="text-[10.5px] font-extrabold uppercase tracking-[0.14em]"
                          style={{ color: moodUi.accentText }}
                        >
                          {currentPractice.categoryLabel}
                        </span>
                        <h2
                          className="text-[22px] sm:text-[26px] font-extrabold tracking-tight leading-snug"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {currentPractice.title}
                        </h2>
                        <p
                          className="text-[13px] font-medium leading-relaxed"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {currentPractice.reflectionNote}
                        </p>
                      </div>

                      {/* Large Readable Arabic Text */}
                      <div
                        className="rounded-[26px] px-5 sm:px-7 py-7 sm:py-8"
                        style={{
                          background: moodUi.softSurfaceBg,
                          boxShadow: moodUi.softSurfaceShadow,
                        }}
                      >
                        <p
                          dir="rtl"
                          className="font-arabic text-[26px] sm:text-[31px] leading-[2.05] text-center select-text antialiased"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {currentPractice.arabic}
                        </p>
                      </div>

                      {/* Latin Transliteration & Indonesian Meaning */}
                      <div className="flex flex-col gap-3.5 px-1">
                        <div>
                          <span
                            className="text-[10px] font-extrabold uppercase tracking-[0.14em] block mb-1"
                            style={{ color: moodUi.accentText }}
                          >
                            Latin
                          </span>
                          <p
                            className="text-[14.5px] sm:text-[15.5px] italic font-medium leading-relaxed select-text"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {currentPractice.latin}
                          </p>
                        </div>

                        <div>
                          <span
                            className="text-[10px] font-extrabold uppercase tracking-[0.14em] block mb-1"
                            style={{ color: moodUi.accentText }}
                          >
                            Artinya
                          </span>
                          <p
                            className="text-[14px] sm:text-[15px] leading-relaxed select-text"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            “{currentPractice.translation}”
                          </p>
                        </div>
                      </div>

                      {/* Optional Repetition Counter (when supported or toggled by user) */}
                      {(currentPractice.recommendedCount !== null || showOptionalCounter) ? (
                        <div
                          className="rounded-[22px] p-4 flex items-center justify-between gap-3"
                          style={{
                            background: moodUi.softSurfaceBg,
                            boxShadow: moodUi.softSurfaceShadow,
                          }}
                        >
                          <div className="flex flex-col min-w-0">
                            <span
                              className="text-[11px] font-bold"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {currentPractice.recommendedCount !== null
                                ? `Penghitung Bacaan (${currentPracticeCount}/${currentPractice.recommendedCount})`
                                : `Penghitung Opsional (${currentPracticeCount})`}
                            </span>
                            <span
                              className="text-[11px] font-medium mt-0.5 leading-snug"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {currentPractice.countNote}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {currentPracticeCount > 0 && (
                              <button
                                type="button"
                                onClick={() => handleResetPracticeCount(currentPractice.id)}
                                aria-label="Reset hitungan"
                                className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
                                style={{
                                  background: moodUi.softBadgeBg,
                                  color: 'var(--text-secondary)',
                                }}
                              >
                                <RotateCcw className="w-3.5 h-3.5" strokeWidth={2.2} />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                handleTapCounter(currentPractice.id, currentPractice.recommendedCount)
                              }
                              disabled={
                                currentPractice.recommendedCount !== null &&
                                currentPracticeCount >= currentPractice.recommendedCount
                              }
                              className="h-10 px-4.5 rounded-full text-[12.5px] font-extrabold tabular-nums active:scale-95 transition-transform cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
                              style={{
                                background: moodUi.buttonGradient,
                                color: moodUi.buttonTextColor,
                                boxShadow: moodUi.buttonShadow,
                              }}
                            >
                              {currentPractice.recommendedCount !== null &&
                              currentPracticeCount >= currentPractice.recommendedCount ? (
                                <>
                                  <Check className="w-4 h-4" strokeWidth={2.6} />
                                  <span>Selesai</span>
                                </>
                              ) : (
                                <span>+1 Hitung</span>
                              )}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3 px-1">
                          <span
                            className="text-[11.5px] font-medium"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {currentPractice.countNote}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              unlockRuangHatiAudio();
                              playChoiceSelect();
                              setShowOptionalCounter(true);
                            }}
                            className="text-[11.5px] font-bold shrink-0 cursor-pointer"
                            style={{ color: moodUi.accentText }}
                          >
                            Buka penghitung
                          </button>
                        </div>
                      )}

                      {/* Authentic Reference Citation */}
                      <div
                        className="pt-3 border-t flex flex-col gap-0.5 px-1"
                        style={{ borderColor: 'var(--divider-color)' }}
                      >
                        <span
                          className="text-[11px] font-semibold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Rujukan: {currentPractice.source}
                        </span>
                        <span
                          className="text-[10.5px]"
                          style={{ color: 'var(--text-muted)', opacity: 0.8 }}
                        >
                          {currentPractice.practiceOrigin === 'sourced-sunnah'
                            ? 'Amalan berdasarkan riwayat yang shahih/hasan.'
                            : 'Bacaan bersumber shahih; urutan & jumlah bersifat anjuran pribadi yang tidak mengikat.'}
                        </span>
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>

              {/* Bottom Frosted Glass Mist & Navigation Controls */}
              {!isPaused && (
                <>
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 z-10 pointer-events-none"
                    style={{
                      height: 'calc(104px + env(safe-area-inset-bottom, 0px))',
                      background: isDarkMode
                        ? perfConfig.blurMode === 'none'
                          ? 'linear-gradient(to top, rgba(12, 16, 15, 0.96) 0%, rgba(12, 16, 15, 0.82) 56%, transparent 100%)'
                          : 'linear-gradient(to top, rgba(12, 16, 15, 0.80) 0%, rgba(12, 16, 15, 0.44) 52%, transparent 100%)'
                        : perfConfig.blurMode === 'none'
                        ? 'linear-gradient(to top, rgba(250, 252, 255, 0.96) 0%, rgba(250, 252, 255, 0.84) 56%, transparent 100%)'
                        : 'linear-gradient(to top, rgba(250, 252, 255, 0.82) 0%, rgba(250, 252, 255, 0.44) 52%, transparent 100%)',
                      ...(scrimBackdrop
                        ? {
                            backdropFilter: scrimBackdrop,
                            WebkitBackdropFilter: scrimBackdrop,
                            maskImage: 'linear-gradient(to top, black 0%, black 52%, transparent 100%)',
                            WebkitMaskImage: 'linear-gradient(to top, black 0%, black 52%, transparent 100%)',
                          }
                        : {}),
                    }}
                  />
                  <div
                    className="absolute inset-x-0 z-20 px-6 flex justify-center pointer-events-none"
                    style={{
                      bottom: 'max(16px, env(safe-area-inset-bottom, 0px))',
                    }}
                  >
                    <div className="w-full max-w-2xl flex items-center justify-between gap-3 pointer-events-auto">
                      <button
                        type="button"
                        onClick={handleGuidedPrev}
                        disabled={guidedIndex === 0}
                        className="h-[50px] px-5 rounded-full font-bold text-[13px] inline-flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer disabled:opacity-35 disabled:pointer-events-none"
                        style={{
                          background: isDarkMode
                            ? perfConfig.blurMode === 'none'
                              ? 'rgba(24, 30, 28, 0.95)'
                              : 'rgba(24, 30, 28, 0.72)'
                            : perfConfig.blurMode === 'none'
                            ? 'rgba(255, 255, 255, 0.96)'
                            : 'rgba(255, 255, 255, 0.78)',
                          ...(secondaryFrostedBackdrop
                            ? {
                                backdropFilter: secondaryFrostedBackdrop,
                                WebkitBackdropFilter: secondaryFrostedBackdrop,
                              }
                            : {}),
                          boxShadow: isDarkMode
                            ? '0 10px 26px -8px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.12)'
                            : '0 8px 22px -6px rgba(15, 23, 42, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.85)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <ChevronLeft className="w-4 h-4" strokeWidth={2.4} />
                        <span>Sebelumnya</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleGuidedNext}
                        className="h-[50px] px-6 rounded-full font-extrabold text-[13.5px] inline-flex items-center gap-2 transition-transform active:scale-95 cursor-pointer"
                        style={{
                          background: moodUi.buttonGradient,
                          color: moodUi.buttonTextColor,
                          boxShadow: moodUi.buttonShadow,
                          ...(ctaButtonBackdrop
                            ? { backdropFilter: ctaButtonBackdrop, WebkitBackdropFilter: ctaButtonBackdrop }
                            : {}),
                        }}
                      >
                        <span>
                          {guidedIndex < guide.practices.length - 1 ? 'Selanjutnya' : 'Selesai'}
                        </span>
                        {guidedIndex < guide.practices.length - 1 ? (
                          <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
                        ) : (
                          <Check className="w-4 h-4" strokeWidth={2.6} />
                        )}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}

        {/* ================================================================
            STAGE 5: DYNAMIC PERSONALIZED COMPLETION & CLOSING EXPERIENCE
           ================================================================ */}
        {phase === 'complete' && completion && (
          <motion.div key="rh-stage-complete" {...getSwipeMotionProps()}>
            <RuangHatiAurora
              phase={getAuroraPhaseFor('complete')}
              isDarkMode={isDarkMode}
              themeColor={themeColor}
              mood={activeMood}
            />
            {renderTopHeader('complete')}
            <div className="relative z-20 flex-1 overflow-y-auto scrollbar-none w-full">
              <div
                className="min-h-full flex flex-col items-center justify-center text-center px-6 sm:px-8 max-w-lg mx-auto"
                style={{
                  paddingTop: 'clamp(20px, 5vh, 44px)',
                  paddingBottom: 'calc(32px + env(safe-area-inset-bottom, 0px))',
                }}
              >
                {/* Calm Luminous Presence Emblem (Cloud-Harmonized Soft Breathing Halo) */}
                <div
                  className="relative w-14 h-14 rounded-full flex items-center justify-center mb-6"
                  style={{
                    background: moodUi.softSurfaceBg,
                    color: moodUi.accentText,
                    boxShadow: `0 0 ${Math.round(28 + completion.atmosphere.coreGlow * 90)}px ${moodUi.accentGlow}`,
                  }}
                  aria-hidden="true"
                >
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 3.5C12.9 8.1 15.9 11.1 20.5 12C15.9 12.9 12.9 15.9 12 20.5C11.1 15.9 8.1 12.9 3.5 12C8.1 11.1 11.1 8.1 12 3.5Z"
                      fill="currentColor"
                    />
                  </svg>
                </div>

                {/* Dynamic Mood-Attuned Title */}
                <h1
                  className="text-[26px] sm:text-[31px] font-extrabold tracking-[-0.025em] leading-[1.18]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {completion.title}
                </h1>

                {/* Personalized Supporting Message */}
                <p
                  className="text-[14.5px] sm:text-[15px] font-medium leading-relaxed mt-3.5 max-w-md"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {completion.message}
                </p>

                {/* Contextual Need & Personal Intention Continuation */}
                {completion.contextualDetail && (
                  <p
                    className="text-[13.5px] font-medium leading-relaxed mt-2.5 max-w-md"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {completion.contextualDetail}
                  </p>
                )}

                {/* Closing Reflection & Grounded Suggested Next Action Card */}
                <div
                  className="w-full mt-6 rounded-[24px] p-5 text-left flex flex-col gap-4"
                  style={{
                    background: moodUi.softSurfaceBg,
                    boxShadow: moodUi.softSurfaceShadow,
                  }}
                >
                  {/* Closing Reflection */}
                  <div className="flex flex-col gap-1.5">
                    <span
                      className="text-[10px] font-extrabold uppercase tracking-[0.14em]"
                      style={{ color: moodUi.accentText }}
                    >
                      Refleksi Penutup
                    </span>
                    <p
                      className="text-[13.5px] sm:text-[14px] font-medium leading-relaxed"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {completion.closingReflection}
                    </p>
                  </div>

                  {/* Subtle Divider */}
                  <div
                    className="h-px w-full"
                    style={{ background: 'var(--divider-color)' }}
                  />

                  {/* Suggested Next Action */}
                  <div className="flex items-start gap-2.5">
                    <span
                      className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        background: moodUi.softBadgeBg,
                        color: moodUi.accentText,
                      }}
                      aria-hidden="true"
                    >
                      <Compass className="w-3.5 h-3.5" strokeWidth={2.2} />
                    </span>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span
                        className="text-[10px] font-extrabold uppercase tracking-[0.12em]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Langkah Kecil Berikutnya
                      </span>
                      <p
                        className="text-[13.5px] font-semibold leading-snug"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {completion.suggestedNextAction}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Quiet Sequence Acknowledgment */}
                <p
                  className="text-[11.5px] font-medium leading-relaxed mt-4 px-2"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {completion.sequenceSummary}
                </p>

                {/* Calm Closing Navigation Actions */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-7 w-full">
                  <button
                    type="button"
                    onClick={handleRepeatGuide}
                    className="w-full sm:w-auto px-6 h-[48px] rounded-full font-extrabold text-[13.5px] inline-flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
                    style={{
                      background: moodUi.buttonGradient,
                      color: moodUi.buttonTextColor,
                      boxShadow: moodUi.buttonShadow,
                    }}
                  >
                    <RotateCcw className="w-4 h-4" strokeWidth={2.3} />
                    <span>Ulangi panduan</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRestartQuestions}
                    className="w-full sm:w-auto px-6 h-[48px] rounded-full font-bold text-[13.5px] inline-flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
                    style={{
                      background: moodUi.softSurfaceBg,
                      boxShadow: moodUi.softSurfaceShadow,
                      color: 'var(--text-primary)',
                    }}
                  >
                    Kembali ke Ruang Hati
                  </button>
                </div>

                <button
                  type="button"
                  data-rh-exit="true"
                  onClick={() => {
                    isClosingRef.current = true;
                    clearTimers();
                    stopProgressiveAmbient(0.7, { includeSfx: true, includeResolving: true });
                    onClose(activeMood);
                  }}
                  className="mt-5 text-[12.5px] font-semibold transition-opacity hover:opacity-75 cursor-pointer py-1"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Kembali ke Beranda
                </button>
              </div>
            </div>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </div>
  );
}
