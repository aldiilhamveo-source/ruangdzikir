import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { EmotionId } from '../../data/ruangHatiContextEngine';
import {
  boostSaturation,
  gaussianCloud,
  getMoodCloudPalette,
  getMoodUiTokens,
  lerpRgb,
  RGB,
} from './RuangHatiMoodBlob';

/**
 * Deterministic offline list of emotional states that benefit from a gentle
 * breathing preparation before beginning the generated prayer sequence.
 * Explicitly excludes 'bahagia' and 'bersyukur' (and neutral uplifting moods).
 */
export const BREATHING_ELIGIBLE_MOODS: ReadonlySet<EmotionId> = new Set<EmotionId>([
  'sedih',
  'cemas',
  'lelah',
  'gelisah',
  'kesepian',
  'kosong',
]);

export function shouldShowBreathingPreparation(mood: EmotionId | null): boolean {
  if (!mood) return false;
  return BREATHING_ELIGIBLE_MOODS.has(mood);
}

type BreathPhase = 'countdown' | 'inhale' | 'pause' | 'exhale';

const COUNTDOWN_STEP_MS = 850;
const COUNTDOWN_STEPS = 3;
const COUNTDOWN_TOTAL_MS = COUNTDOWN_STEP_MS * COUNTDOWN_STEPS; // 2,550 ms gentle 3-2-1 cue

const INHALE_MS = 4000;
const PAUSE_MS = 2000;
const EXHALE_MS = 6000;
const CYCLE_MS = INHALE_MS + PAUSE_MS + EXHALE_MS; // 12,000 ms
const TOTAL_CYCLES = 3;
const ACTIVE_BREATHING_MS = CYCLE_MS * TOTAL_CYCLES; // 36,000 ms
const TOTAL_TIMELINE_MS = COUNTDOWN_TOTAL_MS + ACTIVE_BREATHING_MS;

const PHASE_COPY: Record<Exclude<BreathPhase, 'countdown'>, string> = {
  inhale: 'Tarik napas perlahan',
  pause: 'Tahan sebentar',
  exhale: 'Hembuskan perlahan',
};

const CALM_EASE: [number, number, number, number] = [0.4, 0, 0.2, 1];
const SETTLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function rgbCss(rgb: RGB): string {
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

interface OrbGradients {
  haloBg: string;
  centerCloudBg: string;
  leftPuffBg: string;
  rightPuffBg: string;
  topPuffBg: string;
  innerHeartBg: string;
  rippleStrokePrimary: string;
  rippleStrokeSoft: string;
  rippleFillTint: string;
}

function useBreathingOrbGradients(mood: EmotionId | null, isDarkMode: boolean): OrbGradients {
  return useMemo(() => {
    const moodPalette = getMoodCloudPalette(mood, isDarkMode);
    const crown = boostSaturation(moodPalette.crown, isDarkMode ? 1.1 : 1.14);
    const mid = boostSaturation(moodPalette.mid, isDarkMode ? 1.08 : 1.12);
    const lower = moodPalette.lower;

    const leftCore = lerpRgb(mid, crown, 0.34);
    const leftMist = lerpRgb(lower, mid, 0.32);
    const rightCore = lerpRgb(crown, mid, 0.36);
    const rightMist = lerpRgb(lower, mid, 0.28);
    const pearlCore: RGB = isDarkMode
      ? lerpRgb(crown, [246, 246, 250], 0.44)
      : lerpRgb(lower, [255, 255, 255], 0.56);

    const ripplePrimaryRgb: RGB = isDarkMode
      ? lerpRgb(crown, [255, 255, 255], 0.46)
      : lerpRgb(crown, mid, 0.28);
    const rippleSoftRgb: RGB = isDarkMode
      ? lerpRgb(crown, [245, 245, 250], 0.22)
      : lerpRgb(mid, crown, 0.35);

    // Every single Gaussian cloud stays strictly inside [6%, 94%] of its container box
    // (reaching exact alpha 0 at 92%) so ZERO rectangular edge can EVER appear at any scale.
    const haloBg = [
      gaussianCloud(crown, isDarkMode ? 0.44 : 0.36, '50%', '50%', '44%', '42%'),
      gaussianCloud(mid, isDarkMode ? 0.3 : 0.28, '50%', '52%', '46%', '43%'),
    ].join(', ');

    const centerCloudBg = [
      gaussianCloud(crown, isDarkMode ? 0.92 : 0.94, '50%', '42%', '42%', '38%'),
      gaussianCloud(mid, isDarkMode ? 0.86 : 0.9, '50%', '52%', '45%', '41%'),
      gaussianCloud(lower, isDarkMode ? 0.7 : 0.84, '50%', '60%', '44%', '33%'),
    ].join(', ');

    const leftPuffBg = [
      gaussianCloud(leftCore, isDarkMode ? 0.84 : 0.88, '50%', '48%', '45%', '43%'),
      gaussianCloud(leftMist, isDarkMode ? 0.68 : 0.8, '48%', '56%', '44%', '37%'),
    ].join(', ');

    const rightPuffBg = [
      gaussianCloud(rightCore, isDarkMode ? 0.86 : 0.9, '50%', '46%', '45%', '43%'),
      gaussianCloud(rightMist, isDarkMode ? 0.68 : 0.8, '52%', '56%', '44%', '37%'),
    ].join(', ');

    const topPuffBg = [
      gaussianCloud(crown, isDarkMode ? 0.88 : 0.92, '50%', '48%', '45%', '42%'),
      gaussianCloud(mid, isDarkMode ? 0.64 : 0.72, '50%', '56%', '44%', '37%'),
    ].join(', ');

    const innerHeartBg = gaussianCloud(
      pearlCore,
      isDarkMode ? 0.44 : 0.54,
      '50%',
      '48%',
      '40%',
      '38%'
    );

    return {
      haloBg,
      centerCloudBg,
      leftPuffBg,
      rightPuffBg,
      topPuffBg,
      innerHeartBg,
      rippleStrokePrimary: rgbCss(ripplePrimaryRgb),
      rippleStrokeSoft: rgbCss(rippleSoftRgb),
      rippleFillTint: rgbCss(isDarkMode ? crown : mid),
    };
  }, [mood, isDarkMode]);
}

/* ============================================================================
   STAGE A: BREATHING OPENING CUE (ABA-ABA) — User taps "Mulai atur napas"
   Transitions via Shape Transition directly into the active guided breathing stage
   ============================================================================ */

export interface RuangHatiBreathingIntroStageProps {
  mood: EmotionId | null;
  isDarkMode: boolean;
  /** Opens the active breathing guide via Shape Transition */
  onStartBreathing: () => void;
  /** Skips breathing immediately and reveals the prepared Prayer Guide via Shape Transition */
  onSkip: () => void;
}

export const RuangHatiBreathingIntroStage: React.FC<RuangHatiBreathingIntroStageProps> = ({
  mood,
  isDarkMode,
  onStartBreathing,
  onSkip,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const introWaveGradId = useId();
  const orbGradients = useBreathingOrbGradients(mood, isDarkMode);
  const uiTokens = useMemo(() => getMoodUiTokens(mood, isDarkMode), [mood, isDarkMode]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0.14 : 0.48, ease: SETTLE_EASE }}
      className="relative z-20 flex-1 min-h-0 w-full flex flex-col items-center justify-between px-6 sm:px-8 max-w-xl mx-auto"
      style={{
        paddingTop: 'clamp(14px, 4vh, 40px)',
        paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))',
      }}
    >
      {/* 1. Opening Editorial Invitation */}
      <div className="w-full max-w-md text-center flex flex-col items-center shrink-0">
        <h1
          className="text-[26px] sm:text-[32px] font-extrabold tracking-[-0.025em] leading-[1.2] text-balance"
          style={{ color: 'var(--text-primary)' }}
        >
          Tenangkan dirimu sejenak.
        </h1>
        <p
          className="text-[14px] sm:text-[15.5px] font-medium leading-relaxed mt-3 max-w-sm"
          style={{ color: 'var(--text-secondary)' }}
        >
          Ambil waktu untuk bernapas perlahan sebelum memulai doa.
        </p>
      </div>

      {/* 2. Center Focal Anchor — Plump Blurred Cloud Character with Smooth Full-Screen Soft Waves */}
      <div className="flex-1 flex flex-col items-center justify-center w-full min-h-[240px] py-2">
        <div
          className="relative flex items-center justify-center w-[248px] h-[248px] sm:w-[286px] sm:h-[286px] pointer-events-none select-none"
          aria-hidden="true"
        >
          {/* Wide soft ambient halo (100% clipped-edge free) */}
          <div
            className="absolute -inset-[44%] pointer-events-none rh-mood-blob-breath"
            style={{
              backgroundImage: orbGradients.haloBg,
              opacity: 0.62,
              WebkitBackfaceVisibility: 'hidden',
              backfaceVisibility: 'hidden',
            }}
          />

          {/* Silky full-screen feathered radial-gradient wave rings (overflow-visible SVG, zero thin line, zero box edges) */}
          <svg
            viewBox="-220 -220 440 440"
            className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
          >
            <defs>
              <radialGradient id={introWaveGradId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={orbGradients.rippleStrokeSoft} stopOpacity="0" />
                <stop offset="76%" stopColor={orbGradients.rippleStrokeSoft} stopOpacity="0" />
                <stop
                  offset="85%"
                  stopColor={orbGradients.rippleStrokeSoft}
                  stopOpacity={isDarkMode ? 0.09 : 0.11}
                />
                <stop
                  offset="91%"
                  stopColor={orbGradients.rippleStrokePrimary}
                  stopOpacity={isDarkMode ? 0.24 : 0.28}
                />
                <stop
                  offset="95%"
                  stopColor={orbGradients.rippleStrokeSoft}
                  stopOpacity={isDarkMode ? 0.08 : 0.1}
                />
                <stop offset="100%" stopColor={orbGradients.rippleStrokeSoft} stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle
              cx="0"
              cy="0"
              r="150"
              fill={`url(#${introWaveGradId})`}
              className="rh-breath-intro-ripple"
            />
            <circle
              cx="0"
              cy="0"
              r="150"
              fill={`url(#${introWaveGradId})`}
              className="rh-breath-intro-ripple-delayed"
            />
          </svg>

          {/* Plump organic blurred cloud-blob body (diagonally tucked puffs — never wide horizontally) */}
          <div
            className="relative w-[216px] h-[208px] sm:w-[246px] sm:h-[236px] flex items-center justify-center rh-mood-blob-breath"
            style={{
              WebkitBackfaceVisibility: 'hidden',
              backfaceVisibility: 'hidden',
            }}
          >
            <div
              className="absolute -left-[4%] top-[6%] w-[58%] h-[58%] rh-cloud-puff-left"
              style={{
                backgroundImage: orbGradients.leftPuffBg,
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            />
            <div
              className="absolute -right-[5%] top-[16%] w-[60%] h-[58%] rh-cloud-puff-right"
              style={{
                backgroundImage: orbGradients.rightPuffBg,
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            />
            <div
              className="absolute left-[21%] -top-[10%] w-[58%] h-[56%] rh-cloud-puff-top"
              style={{
                backgroundImage: orbGradients.topPuffBg,
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: orbGradients.centerCloudBg,
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            />
            <div
              className="absolute inset-[10%]"
              style={{
                backgroundImage: orbGradients.innerHeartBg,
                opacity: 0.52,
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            />

            {/* Calm peaceful closed-eye resting expression */}
            <svg
              viewBox="0 0 200 200"
              className="relative z-10 w-[64%] h-[70%] overflow-visible"
              style={{
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            >
              <g
                stroke="#FFFFFF"
                strokeWidth="5.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                opacity="0.96"
              >
                <path d="M 68 78 Q 78 86 88 78" />
                <path d="M 112 78 Q 122 86 132 78" />
                <path d="M 89 101 C 95 108, 105 108, 111 101" />
              </g>
            </svg>
          </div>
        </div>

        <p
          className="text-[13px] sm:text-[13.5px] font-medium text-center max-w-xs mt-2"
          style={{ color: 'var(--text-muted)' }}
        >
          3 putaran napas tenang · sekitar setengah menit
        </p>
      </div>

      {/* 3. Soft Cloud-Harmonized Start CTA + Minimal Skip Option */}
      <div className="w-full max-w-xs flex flex-col items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onStartBreathing}
          className="w-full h-[54px] px-7 rounded-full font-extrabold text-[14.5px] tracking-wide flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap"
          style={{
            background: uiTokens.buttonGradient,
            color: uiTokens.buttonTextColor,
            boxShadow: uiTokens.buttonShadow,
          }}
        >
          <span>Mulai atur napas</span>
          <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
        </button>

        <button
          type="button"
          onClick={onSkip}
          className="min-h-[44px] min-w-[96px] px-6 py-2 rounded-full text-[13.5px] font-semibold tracking-wide transition-opacity hover:opacity-80 active:opacity-60 cursor-pointer whitespace-nowrap"
          style={{ color: 'var(--text-secondary)' }}
        >
          Lewati
        </button>
      </div>
    </motion.div>
  );
};

/* ============================================================================
   STAGE B: ACTIVE GUIDED BREATHING WITH 3-2-1 CUE, PURE CIRCULAR RIPPLES & CALM CLOUD FACE
   ============================================================================ */

export interface RuangHatiBreathingStageProps {
  mood: EmotionId | null;
  isDarkMode: boolean;
  themeColor: 'blue' | 'pink';
  /** Only run the 3-2-1 countdown & breathing timeline once visible (prevents premature start while pre-rendered behind portal) */
  isActive?: boolean;
  /** Triggered when the user taps "Lewati" or "Mulai berdoa" to reveal the prepared prayer guide */
  onProceed: () => void;
}

/**
 * Reusable, 100% offline full-screen breathing preparation stage for Ruang Hati.
 * - Gentle 3-2-1 countdown cue ("Bersiap...") before Putaran 1 begins.
 * - Single large glowing organic blurred-blob cloud orb with serene calm expression &
 *   pure mathematical SVG concentric ripple waves (efek riak — zero box edges, zero filter: blur()).
 * - Smooth C1-continuous sinusoidal 4s Inhale -> 2s Pause -> 6s Exhale x 3 cycles.
 * - Respects prefers-reduced-motion and allows skipping at any moment.
 */
export const RuangHatiBreathingStage: React.FC<RuangHatiBreathingStageProps> = ({
  mood,
  isDarkMode,
  isActive = true,
  onProceed,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const activeWaveGradPrimaryId = useId();
  const activeWaveGradSoftId = useId();

  const [breathPhase, setBreathPhase] = useState<BreathPhase>('countdown');
  const [countdownNum, setCountdownNum] = useState<number>(3);
  const [cycleNumber, setCycleNumber] = useState<number>(1);
  const [isReady, setIsReady] = useState<boolean>(false);

  // Direct GPU-composited DOM refs so 60/120fps breathing, full-screen feathered waves & calm face cause ZERO React re-renders
  const ambientHaloRef = useRef<HTMLDivElement | null>(null);
  const ripple1Ref = useRef<SVGCircleElement | null>(null);
  const ripple2Ref = useRef<SVGCircleElement | null>(null);
  const ripple3Ref = useRef<SVGCircleElement | null>(null);
  const ripple4Ref = useRef<SVGCircleElement | null>(null);
  const orbCoreRef = useRef<HTMLDivElement | null>(null);
  const leftPuffRef = useRef<HTMLDivElement | null>(null);
  const rightPuffRef = useRef<HTMLDivElement | null>(null);
  const topPuffRef = useRef<HTMLDivElement | null>(null);
  const innerHeartRef = useRef<HTMLDivElement | null>(null);
  const faceGroupRef = useRef<SVGGElement | null>(null);
  const leftEyePathRef = useRef<SVGPathElement | null>(null);
  const rightEyePathRef = useRef<SVGPathElement | null>(null);
  const mouthPathRef = useRef<SVGPathElement | null>(null);

  const phaseRef = useRef<BreathPhase>('countdown');
  const countdownRef = useRef<number>(3);
  const cycleRef = useRef<number>(1);
  const readyRef = useRef<boolean>(false);
  const readyStartRef = useRef<number | null>(null);

  const orbGradients = useBreathingOrbGradients(mood, isDarkMode);
  const uiTokens = useMemo(() => getMoodUiTokens(mood, isDarkMode), [mood, isDarkMode]);

  const applyCalmFace = (breath: number, mode: BreathPhase | 'ready') => {
    const faceY = mode === 'ready' ? -1.5 : 2 - breath * 4.5;
    if (faceGroupRef.current) {
      faceGroupRef.current.setAttribute('transform', `translate(0, ${faceY.toFixed(2)})`);
    }

    const eyeCtrlY =
      mode === 'ready'
        ? 84.5
        : mode === 'exhale'
        ? 83.2 + (1 - breath) * 4.2
        : 86.2 - breath * 3.0;
    const eyeEndY = mode === 'ready' ? 77.5 : 78.5 - breath * 1.4;

    if (leftEyePathRef.current) {
      leftEyePathRef.current.setAttribute(
        'd',
        `M 68 ${eyeEndY.toFixed(1)} Q 78 ${eyeCtrlY.toFixed(1)} 88 ${eyeEndY.toFixed(1)}`
      );
    }
    if (rightEyePathRef.current) {
      rightEyePathRef.current.setAttribute(
        'd',
        `M 112 ${eyeEndY.toFixed(1)} Q 122 ${eyeCtrlY.toFixed(1)} 132 ${eyeEndY.toFixed(1)}`
      );
    }

    if (mouthPathRef.current) {
      if (mode === 'ready') {
        mouthPathRef.current.setAttribute('d', 'M 87 100 C 94 110, 106 110, 113 100');
      } else if (mode === 'inhale') {
        const w = 90 + breath * 2.2;
        const r = 110 - breath * 2.2;
        const dip = 107.2 - breath * 1.8;
        mouthPathRef.current.setAttribute(
          'd',
          `M ${w.toFixed(1)} 101.5 C 96 ${dip.toFixed(1)}, 104 ${dip.toFixed(1)}, ${r.toFixed(
            1
          )} 101.5`
        );
      } else if (mode === 'pause') {
        mouthPathRef.current.setAttribute('d', 'M 91.5 101.5 C 96.5 105.8, 103.5 105.8, 108.5 101.5');
      } else if (mode === 'exhale') {
        const w = 91.5 - (1 - breath) * 3.0;
        const r = 108.5 + (1 - breath) * 3.0;
        const dip = 105.8 + (1 - breath) * 3.2;
        mouthPathRef.current.setAttribute(
          'd',
          `M ${w.toFixed(1)} 101.2 C 95.5 ${dip.toFixed(1)}, 104.5 ${dip.toFixed(1)}, ${r.toFixed(
            1
          )} 101.2`
        );
      } else {
        mouthPathRef.current.setAttribute('d', 'M 89.5 101.2 C 95.5 107.4, 104.5 107.4, 110.5 101.2');
      }
    }
  };

  const applyRippleRing = (
    el: SVGCircleElement | null,
    scale: number,
    opacity: number
  ) => {
    if (!el) return;
    const clampedOp = Math.max(0, Math.min(1, opacity));
    el.setAttribute('transform', `scale(${scale.toFixed(4)})`);
    el.setAttribute('opacity', clampedOp.toFixed(3));
  };

  /**
   * 4 continuous overlapping silky feathered waves sweeping gracefully across the ENTIRE viewport.
   * Because `wavePhase` advances monotonically across phases (never resets at phase boundaries),
   * the waves glide with hypnotic, seamless calm — gently swelling on Inhale, floating almost
   * weightlessly on Pause, and expanding effortlessly across the full screen on Exhale.
   */
  const applyFullScreenWaves = (
    wavePhase: number,
    mode: BreathPhase | 'ready',
    breath: number
  ) => {
    const waveRefs = [ripple1Ref.current, ripple2Ref.current, ripple3Ref.current, ripple4Ref.current];
    const intensityBoost =
      mode === 'countdown'
        ? 0.62
        : mode === 'inhale'
        ? 0.88 + breath * 0.14
        : mode === 'pause'
        ? 0.96
        : mode === 'exhale'
        ? 0.8 + breath * 0.18
        : 0.66;

    waveRefs.forEach((el, idx) => {
      const t = (wavePhase + idx * 0.25) % 1;
      // Gentle ease-out radial travel from around the cloud (0.82) all the way past viewport corners (5.45)
      const travel = Math.pow(t, 0.92);
      const scale = 0.82 + travel * 4.63;

      // Velvety smooth fade-in (0 -> 0.16), lush luminous glide across screen, silk fade-out to 0 near edge
      const fadeIn = Math.min(1, t / 0.16);
      const fadeInSmooth = fadeIn * fadeIn * (3 - 2 * fadeIn);
      const fadeOut = t <= 0.16 ? 1 : Math.pow(1 - (t - 0.16) / 0.84, 1.38);
      const opacity = fadeInSmooth * fadeOut * intensityBoost;

      applyRippleRing(el, scale, opacity);
    });
  };

  // Apply GPU transforms for a normalized breath level b in [0..1]
  const applyBreathVisuals = (
    breath: number,
    mode: BreathPhase | 'ready',
    wavePhase: number
  ) => {
    const orbScale = 0.8 + breath * 0.36; // 0.80 -> 1.16
    const haloScale = 0.86 + breath * 0.36; // 0.86 -> 1.22
    const haloOpacity = 0.38 + breath * 0.5; // 0.38 -> 0.88
    const heartScale = 0.86 + breath * 0.34;
    const heartOpacity = 0.42 + breath * 0.48;
    const puffDriftX = breath * 5.2;
    const topLift = -breath * 7.5;

    if (orbCoreRef.current) {
      orbCoreRef.current.style.transform = `translate3d(0, 0, 0) scale(${orbScale.toFixed(4)})`;
    }
    if (ambientHaloRef.current) {
      ambientHaloRef.current.style.transform = `translate3d(0, 0, 0) scale(${haloScale.toFixed(4)})`;
      ambientHaloRef.current.style.opacity = haloOpacity.toFixed(3);
    }
    if (innerHeartRef.current) {
      innerHeartRef.current.style.transform = `translate3d(0, 0, 0) scale(${heartScale.toFixed(4)})`;
      innerHeartRef.current.style.opacity = heartOpacity.toFixed(3);
    }
    if (leftPuffRef.current) {
      leftPuffRef.current.style.transform = `translate3d(${(-puffDriftX).toFixed(2)}px, ${(
        -breath * 6.2
      ).toFixed(2)}px, 0) scale(${(0.96 + breath * 0.1).toFixed(4)})`;
    }
    if (rightPuffRef.current) {
      rightPuffRef.current.style.transform = `translate3d(${puffDriftX.toFixed(2)}px, ${(
        -breath * 4.2
      ).toFixed(2)}px, 0) scale(${(0.96 + breath * 0.1).toFixed(4)})`;
    }
    if (topPuffRef.current) {
      topPuffRef.current.style.transform = `translate3d(0, ${topLift.toFixed(2)}px, 0) scale(${(
        0.96 +
        breath * 0.09
      ).toFixed(4)})`;
    }

    applyFullScreenWaves(wavePhase, mode, breath);
    applyCalmFace(breath, mode);
  };

  useEffect(() => {
    phaseRef.current = 'countdown';
    countdownRef.current = 3;
    cycleRef.current = 1;
    readyRef.current = false;
    readyStartRef.current = null;
    setBreathPhase('countdown');
    setCountdownNum(3);
    setCycleNumber(1);
    setIsReady(false);

    if (!isActive) {
      applyBreathVisuals(0.18, 'countdown', 0.08);
      return;
    }

    if (prefersReducedMotion) {
      applyBreathVisuals(0.5, 'countdown', 0.18);
      applyRippleRing(ripple1Ref.current, 1.38, 0.55);
      applyRippleRing(ripple2Ref.current, 2.35, 0.34);
      applyRippleRing(ripple3Ref.current, 3.4, 0.18);
      applyRippleRing(ripple4Ref.current, 1.0, 0);

      const startedAt = performance.now();
      const intervalId = window.setInterval(() => {
        const elapsed = performance.now() - startedAt;
        if (elapsed < COUNTDOWN_TOTAL_MS) {
          const nextNum = Math.max(1, COUNTDOWN_STEPS - Math.floor(elapsed / COUNTDOWN_STEP_MS));
          if (nextNum !== countdownRef.current) {
            countdownRef.current = nextNum;
            setCountdownNum(nextNum);
          }
          return;
        }
        if (elapsed >= TOTAL_TIMELINE_MS) {
          readyRef.current = true;
          setIsReady(true);
          applyCalmFace(0.5, 'ready');
          window.clearInterval(intervalId);
          return;
        }
        const activeElapsed = elapsed - COUNTDOWN_TOTAL_MS;
        const nextCycle = Math.min(TOTAL_CYCLES, Math.floor(activeElapsed / CYCLE_MS) + 1);
        const offset = activeElapsed % CYCLE_MS;
        const nextPhase: BreathPhase =
          offset < INHALE_MS ? 'inhale' : offset < INHALE_MS + PAUSE_MS ? 'pause' : 'exhale';

        if (nextCycle !== cycleRef.current) {
          cycleRef.current = nextCycle;
          setCycleNumber(nextCycle);
        }
        if (nextPhase !== phaseRef.current) {
          phaseRef.current = nextPhase;
          setBreathPhase(nextPhase);
          applyCalmFace(nextPhase === 'exhale' ? 0.2 : 0.7, nextPhase);
        }
      }, 160);

      return () => window.clearInterval(intervalId);
    }

    let rafId = 0;
    const startedAt = performance.now();
    let lastTick = startedAt;
    let wavePhase = 0.08;
    let smoothedWaveSpeed = 0.095;
    applyBreathVisuals(0.18, 'countdown', wavePhase);

    const tick = (now: number) => {
      const elapsed = now - startedAt;
      const dtSec = Math.min(0.05, Math.max(0, (now - lastTick) / 1000));
      lastTick = now;

      let targetSpeed = 0.095;

      if (elapsed < COUNTDOWN_TOTAL_MS) {
        const p = elapsed / COUNTDOWN_TOTAL_MS;
        const gatherBreath = 0.18 * (0.5 * (1 + Math.cos(Math.PI * p)));
        targetSpeed = 0.095;
        smoothedWaveSpeed += (targetSpeed - smoothedWaveSpeed) * Math.min(1, dtSec * 3.2);
        wavePhase = (wavePhase + dtSec * smoothedWaveSpeed) % 1;
        applyBreathVisuals(gatherBreath, 'countdown', wavePhase);

        const nextNum = Math.max(1, COUNTDOWN_STEPS - Math.floor(elapsed / COUNTDOWN_STEP_MS));
        if (nextNum !== countdownRef.current) {
          countdownRef.current = nextNum;
          setCountdownNum(nextNum);
        }
      } else if (elapsed < TOTAL_TIMELINE_MS) {
        const activeElapsed = elapsed - COUNTDOWN_TOTAL_MS;
        const nextCycle = Math.min(TOTAL_CYCLES, Math.floor(activeElapsed / CYCLE_MS) + 1);
        const offset = activeElapsed % CYCLE_MS;

        let nextPhase: Exclude<BreathPhase, 'countdown'>;
        let phaseProgress: number;
        let breathLevel: number;

        if (offset < INHALE_MS) {
          nextPhase = 'inhale';
          phaseProgress = offset / INHALE_MS;
          breathLevel = 0.5 * (1 - Math.cos(Math.PI * phaseProgress));
          targetSpeed = 0.145;
        } else if (offset < INHALE_MS + PAUSE_MS) {
          nextPhase = 'pause';
          phaseProgress = (offset - INHALE_MS) / PAUSE_MS;
          breathLevel = 1;
          targetSpeed = 0.052;
        } else {
          nextPhase = 'exhale';
          phaseProgress = (offset - INHALE_MS - PAUSE_MS) / EXHALE_MS;
          breathLevel = 0.5 * (1 + Math.cos(Math.PI * phaseProgress));
          targetSpeed = 0.125;
        }

        // Smooth velocity easing so wave cadence shifts imperceptibly between Inhale -> Pause -> Exhale
        smoothedWaveSpeed += (targetSpeed - smoothedWaveSpeed) * Math.min(1, dtSec * 2.6);
        wavePhase = (wavePhase + dtSec * smoothedWaveSpeed) % 1;
        applyBreathVisuals(breathLevel, nextPhase, wavePhase);

        if (nextCycle !== cycleRef.current) {
          cycleRef.current = nextCycle;
          setCycleNumber(nextCycle);
        }
        if (nextPhase !== phaseRef.current) {
          phaseRef.current = nextPhase;
          setBreathPhase(nextPhase);
        }
      } else {
        if (!readyRef.current) {
          readyRef.current = true;
          readyStartRef.current = now;
          setIsReady(true);
        }
        const readyElapsed = now - (readyStartRef.current ?? now);
        const settleProgress = Math.min(1, readyElapsed / 2200);
        const settleEase = 0.5 * (1 - Math.cos(Math.PI * settleProgress));
        const gentleIdle = 0.48 + 0.08 * Math.sin((readyElapsed / 5600) * Math.PI * 2);
        targetSpeed = 0.082;
        smoothedWaveSpeed += (targetSpeed - smoothedWaveSpeed) * Math.min(1, dtSec * 2.2);
        wavePhase = (wavePhase + dtSec * smoothedWaveSpeed) % 1;
        applyBreathVisuals(settleEase * gentleIdle, 'ready', wavePhase);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [prefersReducedMotion, isActive]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0.14 : 0.48, ease: SETTLE_EASE }}
      className="relative z-20 flex-1 min-h-0 w-full flex flex-col items-center justify-between px-6 sm:px-8 max-w-xl mx-auto"
      style={{
        paddingTop: 'clamp(14px, 4vh, 40px)',
        paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))',
      }}
    >
      {/* 1. Opening / Ready Editorial Header */}
      <div className="w-full max-w-md text-center min-h-[86px] flex flex-col items-center justify-start shrink-0">
        <AnimatePresence mode="wait" initial={false}>
          {!isReady ? (
            <motion.div
              key="breathing-opening"
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -8 }}
              transition={{ duration: prefersReducedMotion ? 0.14 : 0.48, ease: CALM_EASE }}
              className="flex flex-col items-center"
            >
              <h1
                className="text-[25px] sm:text-[30px] font-extrabold tracking-[-0.025em] leading-[1.2] text-balance"
                style={{ color: 'var(--text-primary)' }}
              >
                Tenangkan dirimu sejenak.
              </h1>
              <p
                className="text-[13.5px] sm:text-[15px] font-medium leading-relaxed mt-2.5 max-w-sm"
                style={{ color: 'var(--text-secondary)' }}
              >
                Ambil waktu untuk bernapas perlahan sebelum memulai doa.
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="breathing-ready"
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0.14 : 0.56, ease: SETTLE_EASE }}
              className="flex flex-col items-center"
            >
              <h1
                className="text-[28px] sm:text-[34px] font-extrabold tracking-[-0.025em] leading-[1.18] text-balance"
                style={{ color: 'var(--text-primary)' }}
              >
                Sudah siap?
              </h1>
              <p
                className="text-[14px] sm:text-[15.5px] font-medium leading-relaxed mt-3 max-w-sm"
                style={{ color: 'var(--text-secondary)' }}
              >
                Luangkan hati dan pikiranmu sejenak. Mari mulai rangkaian doa.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 2. Center Focal Stage — Plump Glowing Blurred-Blob Cloud + Full-Screen Feathered SVG Waves + Calm Expression */}
      <div className="flex-1 flex flex-col items-center justify-center w-full min-h-[250px] py-2">
        <div
          className="relative flex items-center justify-center w-[256px] h-[256px] sm:w-[296px] sm:h-[296px] pointer-events-none select-none"
          aria-hidden="true"
        >
          {/* Wide blurred ambient glow halo (generous zero-alpha buffer -> zero square cutoff ever) */}
          <div
            ref={ambientHaloRef}
            className="absolute -inset-[44%] pointer-events-none"
            style={{
              backgroundImage: orbGradients.haloBg,
              opacity: 0.42,
              willChange: 'transform, opacity',
              WebkitBackfaceVisibility: 'hidden',
              backfaceVisibility: 'hidden',
            }}
          />

          {/* Full-Screen Smooth Feathered SVG Radial-Gradient Waves (no thin wireframe line, ZERO box edges at ANY scale!) */}
          <svg
            viewBox="-220 -220 440 440"
            className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
            style={{
              WebkitBackfaceVisibility: 'hidden',
              backfaceVisibility: 'hidden',
            }}
          >
            <defs>
              {/* Luminous soft velvet wave ribbon (peaking smoothly around 91% with feathered inner/outer shoulders) */}
              <radialGradient id={activeWaveGradPrimaryId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={orbGradients.rippleStrokeSoft} stopOpacity="0" />
                <stop offset="76%" stopColor={orbGradients.rippleStrokeSoft} stopOpacity="0" />
                <stop
                  offset="84%"
                  stopColor={orbGradients.rippleStrokeSoft}
                  stopOpacity={isDarkMode ? 0.1 : 0.12}
                />
                <stop
                  offset="90.5%"
                  stopColor={orbGradients.rippleStrokePrimary}
                  stopOpacity={isDarkMode ? 0.34 : 0.38}
                />
                <stop
                  offset="94.5%"
                  stopColor={orbGradients.rippleStrokeSoft}
                  stopOpacity={isDarkMode ? 0.13 : 0.15}
                />
                <stop offset="100%" stopColor={orbGradients.rippleStrokeSoft} stopOpacity="0" />
              </radialGradient>

              {/* Slightly airier harmonic alternate wave ribbon */}
              <radialGradient id={activeWaveGradSoftId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={orbGradients.rippleStrokeSoft} stopOpacity="0" />
                <stop offset="74%" stopColor={orbGradients.rippleStrokeSoft} stopOpacity="0" />
                <stop
                  offset="83%"
                  stopColor={orbGradients.rippleStrokeSoft}
                  stopOpacity={isDarkMode ? 0.08 : 0.1}
                />
                <stop
                  offset="90%"
                  stopColor={orbGradients.rippleStrokePrimary}
                  stopOpacity={isDarkMode ? 0.26 : 0.3}
                />
                <stop
                  offset="95%"
                  stopColor={orbGradients.rippleStrokeSoft}
                  stopOpacity={isDarkMode ? 0.09 : 0.11}
                />
                <stop offset="100%" stopColor={orbGradients.rippleStrokeSoft} stopOpacity="0" />
              </radialGradient>
            </defs>

            <circle
              ref={ripple1Ref}
              cx="0"
              cy="0"
              r="156"
              fill={`url(#${activeWaveGradPrimaryId})`}
              opacity="0"
              transform="scale(0.82)"
            />
            <circle
              ref={ripple2Ref}
              cx="0"
              cy="0"
              r="156"
              fill={`url(#${activeWaveGradSoftId})`}
              opacity="0"
              transform="scale(0.82)"
            />
            <circle
              ref={ripple3Ref}
              cx="0"
              cy="0"
              r="156"
              fill={`url(#${activeWaveGradPrimaryId})`}
              opacity="0"
              transform="scale(0.82)"
            />
            <circle
              ref={ripple4Ref}
              cx="0"
              cy="0"
              r="156"
              fill={`url(#${activeWaveGradSoftId})`}
              opacity="0"
              transform="scale(0.82)"
            />
          </svg>

          {/* Primary plump organic blurred cloud-blob orb (diagonally staggered puffs — balanced, never wide) */}
          <div
            ref={orbCoreRef}
            className="relative w-[218px] h-[210px] sm:w-[250px] sm:h-[240px] flex items-center justify-center"
            style={{
              willChange: 'transform',
              WebkitBackfaceVisibility: 'hidden',
              backfaceVisibility: 'hidden',
            }}
          >
            {/* Upper-left diagonally angled organic cloud puff */}
            <div
              ref={leftPuffRef}
              className="absolute -left-[4%] top-[6%] w-[58%] h-[58%]"
              style={{
                willChange: 'transform',
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            >
              <div
                className="w-full h-full rh-cloud-puff-left"
                style={{
                  backgroundImage: orbGradients.leftPuffBg,
                  WebkitBackfaceVisibility: 'hidden',
                  backfaceVisibility: 'hidden',
                }}
              />
            </div>

            {/* Right diagonally staggered organic cloud puff */}
            <div
              ref={rightPuffRef}
              className="absolute -right-[5%] top-[16%] w-[60%] h-[58%]"
              style={{
                willChange: 'transform',
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            >
              <div
                className="w-full h-full rh-cloud-puff-right"
                style={{
                  backgroundImage: orbGradients.rightPuffBg,
                  WebkitBackfaceVisibility: 'hidden',
                  backfaceVisibility: 'hidden',
                }}
              />
            </div>

            {/* Upper crown independent organic cloud puff */}
            <div
              ref={topPuffRef}
              className="absolute left-[21%] -top-[10%] w-[58%] h-[56%]"
              style={{
                willChange: 'transform',
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            >
              <div
                className="w-full h-full rh-cloud-puff-top"
                style={{
                  backgroundImage: orbGradients.topPuffBg,
                  WebkitBackfaceVisibility: 'hidden',
                  backfaceVisibility: 'hidden',
                }}
              />
            </div>

            {/* Soft central feathered blurred cloud core */}
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: orbGradients.centerCloudBg,
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            />

            {/* Luminous ethereal inner breath heart */}
            <div
              ref={innerHeartRef}
              className="absolute inset-[10%]"
              style={{
                backgroundImage: orbGradients.innerHeartBg,
                opacity: 0.45,
                willChange: 'transform, opacity',
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            />

            {/* Calm, peaceful meditative cloud expression synchronized gently to every breath */}
            <svg
              viewBox="0 0 200 200"
              className="relative z-10 w-[64%] h-[70%] overflow-visible"
              style={{
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            >
              <g
                ref={faceGroupRef}
                stroke="#FFFFFF"
                strokeWidth="5.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                opacity="0.96"
              >
                <path ref={leftEyePathRef} d="M 68 78 Q 78 86 88 78" />
                <path ref={rightEyePathRef} d="M 112 78 Q 122 86 132 78" />
                <path ref={mouthPathRef} d="M 89.5 101.2 C 95.5 107.4, 104.5 107.4, 110.5 101.2" />
              </g>
            </svg>
          </div>
        </div>

        {/* Live Breathing Instruction (or Gentle 3-2-1 Cue) & Subtle Unboxed Cycle Indicator */}
        <div className="relative z-10 w-full max-w-sm text-center mt-4 sm:mt-6 min-h-[70px] flex flex-col items-center justify-start">
          <AnimatePresence mode="wait" initial={false}>
            {!isReady && (
              <motion.div
                key="breathing-cues-block"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{
                  opacity: 0,
                  transition: { duration: prefersReducedMotion ? 0.12 : 0.4, ease: CALM_EASE },
                }}
                className="flex flex-col items-center"
              >
                <div className="min-h-[36px] flex items-center justify-center">
                  <AnimatePresence mode="wait" initial={false}>
                    {breathPhase === 'countdown' ? (
                      <motion.p
                        key={`cue-${countdownNum}`}
                        initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -6 }}
                        transition={{ duration: prefersReducedMotion ? 0.1 : 0.34, ease: CALM_EASE }}
                        role="status"
                        aria-live="polite"
                        className="text-[20px] sm:text-[23px] font-bold tracking-[-0.015em] leading-snug tabular-nums"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        Bersiap... {countdownNum}
                      </motion.p>
                    ) : (
                      <motion.p
                        key={breathPhase}
                        initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -6 }}
                        transition={{ duration: prefersReducedMotion ? 0.12 : 0.48, ease: CALM_EASE }}
                        role="status"
                        aria-live="polite"
                        className="text-[20px] sm:text-[23px] font-bold tracking-[-0.015em] leading-snug"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {PHASE_COPY[breathPhase]}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                <p
                  className="text-[12.5px] font-semibold tracking-wide mt-2 tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {breathPhase === 'countdown'
                    ? 'Bersiap menarik napas perlahan'
                    : `Putaran ${cycleNumber} dari ${TOTAL_CYCLES}`}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* 3. Minimal Thumb-Zone Action Slot: Quiet "Lewati" during breathing -> Soft Cloud-Colored "Mulai berdoa" when ready */}
      <div className="relative z-10 w-full max-w-md min-h-[58px] flex items-center justify-center shrink-0">
        <AnimatePresence mode="wait" initial={false}>
          {!isReady ? (
            <motion.button
              key="skip-breathing-btn"
              type="button"
              onClick={onProceed}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0.12 : 0.32, ease: CALM_EASE }}
              className="min-h-[44px] min-w-[96px] px-6 py-2.5 rounded-full text-[13.5px] font-semibold tracking-wide transition-opacity hover:opacity-80 active:opacity-60 cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-offset-2"
              style={{
                color: 'var(--text-secondary)',
              }}
            >
              Lewati
            </motion.button>
          ) : (
            <motion.button
              key="start-prayer-btn"
              type="button"
              onClick={onProceed}
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0.14 : 0.48, ease: SETTLE_EASE }}
              className="w-full max-w-xs h-[54px] px-8 rounded-full font-extrabold text-[14.5px] tracking-wide flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap"
              style={{
                background: uiTokens.buttonGradient,
                color: uiTokens.buttonTextColor,
                boxShadow: uiTokens.buttonShadow,
              }}
            >
              <span>Mulai berdoa</span>
              <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
