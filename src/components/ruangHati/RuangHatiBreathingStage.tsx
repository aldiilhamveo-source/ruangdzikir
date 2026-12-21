import React, { useEffect, useMemo, useRef, useState } from 'react';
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

function rgbaStr(rgb: RGB, alpha: number): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
}

/**
 * Soft feathered radial ripple wave gradient (ZERO hard borders, ZERO CSS filter: blur()).
 * Creates a silky mist ring that radiates effortlessly on GPU compositor transform & opacity.
 */
function buildSoftRippleRing(rgb: RGB, peakAlpha: number): string {
  return `radial-gradient(circle at 50% 50%, ${rgbaStr(rgb, 0)} 46%, ${rgbaStr(
    rgb,
    peakAlpha * 0.22
  )} 58%, ${rgbaStr(rgb, peakAlpha)} 69%, ${rgbaStr(rgb, peakAlpha * 0.42)} 79%, ${rgbaStr(
    rgb,
    0
  )} 91%)`;
}

interface OrbGradients {
  haloBg: string;
  centerCloudBg: string;
  leftPuffBg: string;
  rightPuffBg: string;
  topPuffBg: string;
  innerHeartBg: string;
  rippleOuterBg: string;
  rippleInnerBg: string;
}

function useBreathingOrbGradients(mood: EmotionId | null, isDarkMode: boolean): OrbGradients {
  return useMemo(() => {
    const moodPalette = getMoodCloudPalette(mood, isDarkMode);
    const crown = boostSaturation(moodPalette.crown, isDarkMode ? 1.12 : 1.16);
    const mid = boostSaturation(moodPalette.mid, isDarkMode ? 1.1 : 1.14);
    const lower = moodPalette.lower;

    const leftCore = lerpRgb(mid, crown, 0.34);
    const leftMist = lerpRgb(lower, mid, 0.32);
    const rightCore = lerpRgb(crown, mid, 0.36);
    const rightMist = lerpRgb(lower, mid, 0.28);
    const pearlCore: RGB = isDarkMode
      ? lerpRgb(crown, [238, 244, 255], 0.46)
      : lerpRgb(lower, [255, 255, 255], 0.56);
    const rippleColor: RGB = isDarkMode
      ? lerpRgb(crown, [235, 244, 255], 0.38)
      : lerpRgb(crown, mid, 0.32);
    const rippleSoftColor: RGB = isDarkMode
      ? lerpRgb(mid, [226, 238, 255], 0.28)
      : lerpRgb(mid, [255, 255, 255], 0.2);

    const haloBg = [
      gaussianCloud(crown, isDarkMode ? 0.46 : 0.38, '50%', '48%', '50%', '48%'),
      gaussianCloud(mid, isDarkMode ? 0.34 : 0.32, '50%', '54%', '54%', '50%'),
    ].join(', ');

    const centerCloudBg = [
      gaussianCloud(crown, isDarkMode ? 0.92 : 0.94, '50%', '40%', '48%', '44%'),
      gaussianCloud(mid, isDarkMode ? 0.86 : 0.9, '50%', '52%', '52%', '46%'),
      gaussianCloud(lower, isDarkMode ? 0.7 : 0.84, '50%', '64%', '50%', '38%'),
    ].join(', ');

    const leftPuffBg = [
      gaussianCloud(leftCore, isDarkMode ? 0.84 : 0.88, '50%', '48%', '50%', '48%'),
      gaussianCloud(leftMist, isDarkMode ? 0.68 : 0.8, '46%', '60%', '48%', '42%'),
    ].join(', ');

    const rightPuffBg = [
      gaussianCloud(rightCore, isDarkMode ? 0.86 : 0.9, '50%', '46%', '50%', '48%'),
      gaussianCloud(rightMist, isDarkMode ? 0.68 : 0.8, '54%', '60%', '48%', '42%'),
    ].join(', ');

    const topPuffBg = [
      gaussianCloud(crown, isDarkMode ? 0.88 : 0.92, '50%', '46%', '50%', '46%'),
      gaussianCloud(mid, isDarkMode ? 0.64 : 0.72, '50%', '58%', '48%', '40%'),
    ].join(', ');

    const innerHeartBg = gaussianCloud(
      pearlCore,
      isDarkMode ? 0.46 : 0.56,
      '50%',
      '46%',
      '42%',
      '40%'
    );

    return {
      haloBg,
      centerCloudBg,
      leftPuffBg,
      rightPuffBg,
      topPuffBg,
      innerHeartBg,
      rippleOuterBg: buildSoftRippleRing(rippleColor, isDarkMode ? 0.4 : 0.38),
      rippleInnerBg: buildSoftRippleRing(rippleSoftColor, isDarkMode ? 0.34 : 0.32),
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
  const orbGradients = useBreathingOrbGradients(mood, isDarkMode);
  const uiTokens = useMemo(() => getMoodUiTokens(mood, isDarkMode), [mood, isDarkMode]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0.14 : 0.48, ease: SETTLE_EASE }}
      className="relative z-20 flex-1 min-h-0 w-full flex flex-col items-center justify-between px-6 sm:px-8 max-w-xl mx-auto overflow-hidden"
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

      {/* 2. Center Focal Anchor — Serene Blurred Cloud Character with Calm Resting Expression */}
      <div className="flex-1 flex flex-col items-center justify-center w-full min-h-[240px] py-2">
        <div
          className="relative flex items-center justify-center w-[256px] h-[256px] sm:w-[294px] sm:h-[294px] pointer-events-none select-none"
          aria-hidden="true"
        >
          {/* Soft resting ambient halo */}
          <div
            className="absolute -inset-[24%] pointer-events-none rh-mood-blob-breath"
            style={{
              backgroundImage: orbGradients.haloBg,
              opacity: 0.64,
              WebkitBackfaceVisibility: 'hidden',
              backfaceVisibility: 'hidden',
            }}
          />

          {/* Soft serene invitation ripple */}
          <div
            className="absolute -inset-[10%] pointer-events-none rh-breath-intro-ripple"
            style={{
              backgroundImage: orbGradients.rippleInnerBg,
              WebkitBackfaceVisibility: 'hidden',
              backfaceVisibility: 'hidden',
            }}
          />

          {/* Fluffy feathered cloud-blob body */}
          <div
            className="relative w-[224px] h-[196px] sm:w-[254px] sm:h-[222px] flex items-center justify-center rh-mood-blob-breath"
            style={{
              WebkitBackfaceVisibility: 'hidden',
              backfaceVisibility: 'hidden',
            }}
          >
            <div
              className="absolute -left-[15%] top-[21%] w-[64%] h-[62%] rh-cloud-puff-left"
              style={{
                backgroundImage: orbGradients.leftPuffBg,
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            />
            <div
              className="absolute -right-[15%] top-[19%] w-[66%] h-[64%] rh-cloud-puff-right"
              style={{
                backgroundImage: orbGradients.rightPuffBg,
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            />
            <div
              className="absolute left-[18%] -top-[7%] w-[64%] h-[58%] rh-cloud-puff-top"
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
          className="w-full h-[54px] px-7 rounded-full text-white font-extrabold text-[14.5px] tracking-wide flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap"
          style={{
            background: uiTokens.buttonGradient,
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
   STAGE B: ACTIVE GUIDED BREATHING WITH 3-2-1 CUE, RIPPLES & CALM CLOUD FACE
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
 * - Gentle 3-2-1 countdown cue ("Bersiap menarik napas...") before Putaran 1 begins.
 * - Single large glowing organic blurred-blob cloud orb with serene calm expression &
 *   soft concentric ripple waves (efek riak) synchronized to the breath.
 * - Pure Gaussian multi-stop radial gradients (zero CSS filter: blur(), zero borders/outlines)
 *   for silky 60/120fps and zero flicker on iOS & Android.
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

  const [breathPhase, setBreathPhase] = useState<BreathPhase>('countdown');
  const [countdownNum, setCountdownNum] = useState<number>(3);
  const [cycleNumber, setCycleNumber] = useState<number>(1);
  const [isReady, setIsReady] = useState<boolean>(false);

  // Direct GPU-composited DOM refs so 60/120fps breathing, ripples & calm face cause ZERO React re-renders
  const ambientHaloRef = useRef<HTMLDivElement | null>(null);
  const ripple1Ref = useRef<HTMLDivElement | null>(null);
  const ripple2Ref = useRef<HTMLDivElement | null>(null);
  const ripple3Ref = useRef<HTMLDivElement | null>(null);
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
    // Gentle vertical breath lift on the peaceful face
    const faceY = mode === 'ready' ? -1.5 : 2 - breath * 4.5;
    if (faceGroupRef.current) {
      faceGroupRef.current.setAttribute('transform', `translate(0, ${faceY.toFixed(2)})`);
    }

    // Peaceful closed-eye arcs gently lift during inhale and soften deeply during exhale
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

    // Serene calm mouth: subtle gentle inward calm on inhale, warm relaxed smile on exhale & ready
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
        // Countdown calm neutral-peaceful smile
        mouthPathRef.current.setAttribute('d', 'M 89.5 101.2 C 95.5 107.4, 104.5 107.4, 110.5 101.2');
      }
    }
  };

  const applyRippleWave = (
    el: HTMLDivElement | null,
    scale: number,
    opacity: number
  ) => {
    if (!el) return;
    el.style.transform = `translate3d(0, 0, 0) scale(${scale.toFixed(4)})`;
    el.style.opacity = Math.max(0, Math.min(1, opacity)).toFixed(3);
  };

  const applyRipplesForPhase = (
    mode: BreathPhase | 'ready',
    phaseProgress: number,
    breath: number,
    nowSec: number
  ) => {
    if (mode === 'countdown') {
      // Gentle single preparatory pulse syncing with each 3..2..1 beat
      const beatFrac = (phaseProgress * COUNTDOWN_STEPS) % 1;
      const s1 = 0.88 + beatFrac * 0.42;
      const o1 = Math.sin(beatFrac * Math.PI) * 0.44;
      applyRippleWave(ripple1Ref.current, s1, o1);
      applyRippleWave(ripple2Ref.current, 0.9, 0);
      applyRippleWave(ripple3Ref.current, 0.9, 0);
      return;
    }

    if (mode === 'inhale') {
      // Three lush, staggered soft ripple rings blooming gently outward during the 4s inhale
      const p1 = Math.min(1, phaseProgress * 1.15);
      const p2 = Math.max(0, Math.min(1, (phaseProgress - 0.24) * 1.32));
      const p3 = Math.max(0, Math.min(1, (phaseProgress - 0.48) * 1.55));

      applyRippleWave(ripple1Ref.current, 0.86 + p1 * 0.72, Math.sin(p1 * Math.PI) * 0.68);
      applyRippleWave(ripple2Ref.current, 0.84 + p2 * 0.66, Math.sin(p2 * Math.PI) * 0.56);
      applyRippleWave(ripple3Ref.current, 0.86 + p3 * 0.52, Math.sin(p3 * Math.PI) * 0.48);
      return;
    }

    if (mode === 'pause') {
      // Serene hovering luminous ripples suspended calmly during the 2s hold
      const shimmer = 0.5 + 0.5 * Math.sin(phaseProgress * Math.PI * 2);
      applyRippleWave(ripple1Ref.current, 1.32 + shimmer * 0.04, 0.34 + shimmer * 0.14);
      applyRippleWave(ripple2Ref.current, 1.16 + shimmer * 0.03, 0.42 + shimmer * 0.1);
      applyRippleWave(ripple3Ref.current, 1.04, 0.22);
      return;
    }

    if (mode === 'exhale') {
      // Wide calm concentric ripples diffusing slowly outward and melting into the aurora over 6s
      const easeOut = 1 - Math.pow(1 - phaseProgress, 2);
      const w2 = Math.max(0, Math.min(1, (phaseProgress - 0.18) / 0.82));
      const w3 = Math.max(0, Math.min(1, (phaseProgress - 0.38) / 0.62));

      applyRippleWave(ripple1Ref.current, 1.14 + easeOut * 0.68, (1 - phaseProgress) * 0.54);
      applyRippleWave(ripple2Ref.current, 1.02 + w2 * 0.62, Math.sin(w2 * Math.PI) * 0.44);
      applyRippleWave(ripple3Ref.current, 0.92 + w3 * 0.52, Math.sin(w3 * Math.PI) * 0.36);
      return;
    }

    // Ready state: gentle soft serene resting aura ripple
    const idleWave = (nowSec * 0.22) % 1;
    applyRippleWave(
      ripple1Ref.current,
      0.96 + idleWave * 0.48,
      Math.sin(idleWave * Math.PI) * 0.32 * Math.min(1, breath * 1.8)
    );
    applyRippleWave(ripple2Ref.current, 1.0, 0);
    applyRippleWave(ripple3Ref.current, 1.0, 0);
  };

  // Apply GPU transforms for a normalized breath level b in [0..1]
  const applyBreathVisuals = (
    breath: number,
    mode: BreathPhase | 'ready',
    phaseProgress: number,
    nowSec: number
  ) => {
    const orbScale = 0.8 + breath * 0.36; // 0.80 -> 1.16
    const haloScale = 0.84 + breath * 0.42; // 0.84 -> 1.26
    const haloOpacity = 0.38 + breath * 0.52; // 0.38 -> 0.90
    const heartScale = 0.86 + breath * 0.34;
    const heartOpacity = 0.42 + breath * 0.48;
    const puffSpread = breath * 9;
    const topLift = -breath * 7;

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
      leftPuffRef.current.style.transform = `translate3d(${(-puffSpread).toFixed(2)}px, ${(
        -breath * 2.5
      ).toFixed(2)}px, 0) scale(${(0.96 + breath * 0.1).toFixed(4)})`;
    }
    if (rightPuffRef.current) {
      rightPuffRef.current.style.transform = `translate3d(${puffSpread.toFixed(2)}px, ${(
        -breath * 2.5
      ).toFixed(2)}px, 0) scale(${(0.96 + breath * 0.1).toFixed(4)})`;
    }
    if (topPuffRef.current) {
      topPuffRef.current.style.transform = `translate3d(0, ${topLift.toFixed(2)}px, 0) scale(${(
        0.96 +
        breath * 0.09
      ).toFixed(4)})`;
    }

    applyRipplesForPhase(mode, phaseProgress, breath, nowSec);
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
      applyBreathVisuals(0.18, 'countdown', 0, 0);
      return;
    }

    if (prefersReducedMotion) {
      applyBreathVisuals(0.5, 'countdown', 0, 0);
      applyRippleWave(ripple1Ref.current, 1.05, 0.25);
      applyRippleWave(ripple2Ref.current, 1.0, 0);
      applyRippleWave(ripple3Ref.current, 1.0, 0);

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
    // Start gently gathered at calm resting point (~0.18 -> smoothly eases to 0 during countdown)
    applyBreathVisuals(0.18, 'countdown', 0, 0);

    const tick = (now: number) => {
      const elapsed = now - startedAt;
      const nowSec = elapsed / 1000;

      if (elapsed < COUNTDOWN_TOTAL_MS) {
        const p = elapsed / COUNTDOWN_TOTAL_MS;
        // Gently settle from 0.18 -> 0.00 so Inhale 1 blooms smoothly from full stillness
        const gatherBreath = 0.18 * (0.5 * (1 + Math.cos(Math.PI * p)));
        applyBreathVisuals(gatherBreath, 'countdown', p, nowSec);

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
        } else if (offset < INHALE_MS + PAUSE_MS) {
          nextPhase = 'pause';
          phaseProgress = (offset - INHALE_MS) / PAUSE_MS;
          breathLevel = 1;
        } else {
          nextPhase = 'exhale';
          phaseProgress = (offset - INHALE_MS - PAUSE_MS) / EXHALE_MS;
          breathLevel = 0.5 * (1 + Math.cos(Math.PI * phaseProgress));
        }

        applyBreathVisuals(breathLevel, nextPhase, phaseProgress, nowSec);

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
        applyBreathVisuals(settleEase * gentleIdle, 'ready', settleProgress, nowSec);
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
      className="relative z-20 flex-1 min-h-0 w-full flex flex-col items-center justify-between px-6 sm:px-8 max-w-xl mx-auto overflow-hidden"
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

      {/* 2. Center Focal Stage — Glowing Organic Blurred-Blob Cloud + Concentric Ripples + Calm Expression */}
      <div className="flex-1 flex flex-col items-center justify-center w-full min-h-[250px] py-2">
        <div
          className="relative flex items-center justify-center w-[264px] h-[264px] sm:w-[304px] sm:h-[304px] pointer-events-none select-none"
          aria-hidden="true"
        >
          {/* Wide blurred ambient glow halo that softly brightens on Inhale and recedes on Exhale */}
          <div
            ref={ambientHaloRef}
            className="absolute -inset-[28%] pointer-events-none"
            style={{
              backgroundImage: orbGradients.haloBg,
              opacity: 0.42,
              willChange: 'transform, opacity',
              WebkitBackfaceVisibility: 'hidden',
              backfaceVisibility: 'hidden',
            }}
          />

          {/* Concentric Organic Breath Ripple Waves (Efek Riak — soft feathered radial rings, zero hard borders) */}
          <div
            ref={ripple1Ref}
            className="absolute -inset-[16%] pointer-events-none"
            style={{
              backgroundImage: orbGradients.rippleOuterBg,
              opacity: 0,
              willChange: 'transform, opacity',
              WebkitBackfaceVisibility: 'hidden',
              backfaceVisibility: 'hidden',
            }}
          />
          <div
            ref={ripple2Ref}
            className="absolute -inset-[12%] pointer-events-none"
            style={{
              backgroundImage: orbGradients.rippleInnerBg,
              opacity: 0,
              willChange: 'transform, opacity',
              WebkitBackfaceVisibility: 'hidden',
              backfaceVisibility: 'hidden',
            }}
          />
          <div
            ref={ripple3Ref}
            className="absolute -inset-[8%] pointer-events-none"
            style={{
              backgroundImage: orbGradients.rippleOuterBg,
              opacity: 0,
              willChange: 'transform, opacity',
              WebkitBackfaceVisibility: 'hidden',
              backfaceVisibility: 'hidden',
            }}
          />

          {/* Primary organic blurred cloud-blob orb (zero borders, zero outlines, zero filter: blur()) */}
          <div
            ref={orbCoreRef}
            className="relative w-[224px] h-[198px] sm:w-[258px] sm:h-[228px] flex items-center justify-center"
            style={{
              willChange: 'transform',
              WebkitBackfaceVisibility: 'hidden',
              backfaceVisibility: 'hidden',
            }}
          >
            {/* Left independent organic cloud puff */}
            <div
              ref={leftPuffRef}
              className="absolute -left-[15%] top-[21%] w-[64%] h-[62%]"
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

            {/* Right independent organic cloud puff */}
            <div
              ref={rightPuffRef}
              className="absolute -right-[15%] top-[19%] w-[66%] h-[64%]"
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
              className="absolute left-[18%] -top-[7%] w-[64%] h-[58%]"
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
        <div className="w-full max-w-sm text-center mt-4 sm:mt-6 min-h-[70px] flex flex-col items-center justify-start">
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
      <div className="w-full max-w-md min-h-[58px] flex items-center justify-center shrink-0">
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
              className="w-full max-w-xs h-[54px] px-8 rounded-full text-white font-extrabold text-[14.5px] tracking-wide flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap"
              style={{
                background: uiTokens.buttonGradient,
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
