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
import {
  startBreathingGuideAudio,
  setBreathingAudioPhase,
  stopBreathingNoiseOnly,
} from '../../utils/ruangHatiBreathingAudio';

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

const PHASE_COPY: Record<
  Exclude<BreathPhase, 'countdown'>,
  { title: string; duration: string }
> = {
  inhale: { title: 'Tarik napas perlahan', duration: '4 detik' },
  pause: { title: 'Tahan sebentar', duration: '2 detik' },
  exhale: { title: 'Hembuskan perlahan', duration: '6 detik' },
};

const CALM_EASE: [number, number, number, number] = [0.4, 0, 0.2, 1];
const SETTLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function rgbaCss(rgb: RGB, alpha: number): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
}

interface SkyOrbTheme {
  skyGradient: string;
  skyBreathGlow: string;
  cloudTopColor: string;
  cloudBottomColor: string;
  cloudAltTopColor: string;
  cloudAltBottomColor: string;
  starColor: string;
  starGlowColor: string;
  starGlowPeakAlpha: number;
  starOpacity: number;
  haloOuterFill: string;
  haloOuterOpacityBase: number;
  haloInnerFill: string;
  haloInnerOpacityBase: number;
  orbCoreTopColor: string;
  orbCoreMidColor: string;
  orbCoreBottomColor: string;
  orbCoreGlowColor: string;
  haloHighlightRing: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
}

function useBreathingSkyTheme(mood: EmotionId | null, isDarkMode: boolean): SkyOrbTheme {
  return useMemo(() => {
    const moodPalette = getMoodCloudPalette(mood, isDarkMode);
    const crown = boostSaturation(moodPalette.crown, isDarkMode ? 1.08 : 1.12);
    const mid = boostSaturation(moodPalette.mid, isDarkMode ? 1.06 : 1.1);
    const lower = moodPalette.lower;

    const white: RGB = [255, 255, 255];
    const deepNight: RGB = [12, 14, 26];

    // Vertical dreamy pastel sky adapted to the selected mood palette
    const skyTop = isDarkMode
      ? lerpRgb(deepNight, mid, 0.34)
      : lerpRgb(white, crown, 0.34);
    const skyMid = isDarkMode
      ? lerpRgb(deepNight, crown, 0.24)
      : lerpRgb(white, mid, 0.24);
    const skyBottom = isDarkMode
      ? lerpRgb(deepNight, lower, 0.38)
      : lerpRgb(white, lower, 0.14);

    const skyGradient = `linear-gradient(180deg, ${rgbaCss(skyTop, 1)} 0%, ${rgbaCss(
      skyMid,
      1
    )} 52%, ${rgbaCss(skyBottom, 1)} 100%)`;

    const skyBreathGlow = gaussianCloud(
      isDarkMode ? lerpRgb(crown, white, 0.14) : lerpRgb(crown, white, 0.36),
      isDarkMode ? 0.28 : 0.32,
      '50%',
      '50%',
      '46%',
      '40%'
    );

    // Minimalist drifting sky clouds harmonized gently with the sky palette
    const cloudTop = isDarkMode
      ? lerpRgb(mid, white, 0.18)
      : lerpRgb(white, lower, 0.1);
    const cloudBottom = isDarkMode
      ? lerpRgb(deepNight, mid, 0.22)
      : lerpRgb(white, crown, 0.12);

    const cloudAltTop = isDarkMode
      ? lerpRgb(crown, white, 0.12)
      : lerpRgb(white, mid, 0.08);
    const cloudAltBottom = isDarkMode
      ? lerpRgb(deepNight, lower, 0.18)
      : lerpRgb(white, crown, 0.18);

    // Clean luminous circular orb & 2-layer concentric frosted halo rings (no blurry ears/puffs)
    const haloOuterRgb = isDarkMode
      ? lerpRgb(crown, white, 0.2)
      : lerpRgb(white, crown, 0.42);
    const haloInnerRgb = isDarkMode
      ? lerpRgb(crown, white, 0.38)
      : lerpRgb(white, mid, 0.24);
    const haloHighlightRgb = isDarkMode
      ? lerpRgb(crown, white, 0.56)
      : white;

    const orbCoreTop = isDarkMode
      ? lerpRgb(crown, white, 0.3)
      : lerpRgb(white, crown, 0.48);
    const orbCoreMid = isDarkMode
      ? lerpRgb(mid, crown, 0.55)
      : lerpRgb(crown, mid, 0.35);
    const orbCoreBottom = isDarkMode
      ? lerpRgb(lower, mid, 0.42)
      : lerpRgb(mid, lower, 0.28);

    const starGlowRgb = isDarkMode ? lerpRgb(white, crown, 0.25) : white;

    // High-legibility calm ink contrast tuned specifically to the dreamy sky backdrop
    const textPrimary = isDarkMode
      ? 'rgba(255, 255, 255, 0.96)'
      : 'rgba(24, 31, 48, 0.92)';
    const textSecondary = isDarkMode
      ? 'rgba(232, 238, 252, 0.78)'
      : 'rgba(35, 45, 68, 0.72)';
    const textMuted = isDarkMode
      ? 'rgba(218, 226, 245, 0.62)'
      : 'rgba(42, 53, 76, 0.56)';

    return {
      skyGradient,
      skyBreathGlow,
      cloudTopColor: rgbaCss(cloudTop, isDarkMode ? 0.2 : 0.72),
      cloudBottomColor: rgbaCss(cloudBottom, isDarkMode ? 0.04 : 0.28),
      cloudAltTopColor: rgbaCss(cloudAltTop, isDarkMode ? 0.16 : 0.6),
      cloudAltBottomColor: rgbaCss(cloudAltBottom, isDarkMode ? 0.02 : 0.18),
      starColor: '#FFFFFF',
      starGlowColor: rgbaCss(starGlowRgb, 1),
      starGlowPeakAlpha: isDarkMode ? 0.72 : 0.85,
      starOpacity: isDarkMode ? 0.92 : 0.95,
      haloOuterFill: rgbaCss(haloOuterRgb, 1),
      haloOuterOpacityBase: isDarkMode ? 0.16 : 0.28,
      haloInnerFill: rgbaCss(haloInnerRgb, 1),
      haloInnerOpacityBase: isDarkMode ? 0.28 : 0.44,
      orbCoreTopColor: rgbaCss(orbCoreTop, isDarkMode ? 0.95 : 0.96),
      orbCoreMidColor: rgbaCss(orbCoreMid, isDarkMode ? 0.9 : 0.92),
      orbCoreBottomColor: rgbaCss(orbCoreBottom, isDarkMode ? 0.84 : 0.88),
      orbCoreGlowColor: rgbaCss(isDarkMode ? crown : mid, isDarkMode ? 0.34 : 0.28),
      haloHighlightRing: rgbaCss(haloHighlightRgb, isDarkMode ? 0.22 : 0.42),
      textPrimary,
      textSecondary,
      textMuted,
    };
  }, [mood, isDarkMode]);
}

/* ============================================================================
   SHARED REFERENCE-INSPIRED SKY ATMOSPHERE:
   Slow calm drifting pastel clouds + glowing softly-twinkling 4-point stars
   (Positioned cleanly outside text headings & controls, zero filter: blur())
   ============================================================================ */

const SKY_SPARKLES: ReadonlyArray<{
  left: string;
  top: string;
  size: number;
  delay: string;
  duration: string;
  opacityScale: number;
}> = [
  // Side framing zones only — zero overlap with header title, cycle text, or skip button
  { left: '9%', top: '28%', size: 17, delay: '0s', duration: '6.8s', opacityScale: 0.95 },
  { left: '84%', top: '26%', size: 20, delay: '-2.6s', duration: '7.6s', opacityScale: 1.0 },
  { left: '19%', top: '40%', size: 12, delay: '-4.1s', duration: '6.2s', opacityScale: 0.84 },
  { left: '78%', top: '42%', size: 14, delay: '-1.5s', duration: '7.1s', opacityScale: 0.88 },
  { left: '8%', top: '61%', size: 15, delay: '-3.3s', duration: '7.4s', opacityScale: 0.9 },
  { left: '86%', top: '63%', size: 13, delay: '-5.2s', duration: '6.6s', opacityScale: 0.82 },
  { left: '20%', top: '79%', size: 16, delay: '-0.9s', duration: '8.0s', opacityScale: 0.9 },
  { left: '77%', top: '81%', size: 12, delay: '-4.8s', duration: '6.9s', opacityScale: 0.8 },
];

const STAR_FOUR_POINT_PATH =
  'M12 2.2C12.32 7.5 16.5 11.68 21.8 12C16.5 12.32 12.32 16.5 12 21.8C11.68 16.5 7.5 12.32 2.2 12C7.5 11.68 11.68 7.5 12 2.2Z';

const BreathingSkyBackdrop: React.FC<{
  sky: SkyOrbTheme;
  glowRef?: React.RefObject<HTMLDivElement | null>;
}> = ({ sky, glowRef }) => {
  const cloudGradA = useId();
  const cloudGradB = useId();
  const starGlowGradId = useId();

  return (
    <div
      className="absolute inset-0 pointer-events-none select-none overflow-hidden z-[1]"
      aria-hidden="true"
      style={{
        background: sky.skyGradient,
      }}
    >
      {/* Subtle breath-responsive ambient sky luminance */}
      <div
        ref={glowRef}
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: sky.skyBreathGlow,
          opacity: 0.48,
          willChange: 'opacity, transform',
        }}
      />

      {/* Minimalist layered sky clouds gliding slowly and serenely */}
      <svg
        viewBox="0 0 400 800"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <defs>
          <linearGradient id={cloudGradA} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={sky.cloudTopColor} />
            <stop offset="100%" stopColor={sky.cloudBottomColor} />
          </linearGradient>
          <linearGradient id={cloudGradB} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={sky.cloudAltTopColor} />
            <stop offset="100%" stopColor={sky.cloudAltBottomColor} />
          </linearGradient>
          <radialGradient id={starGlowGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={sky.starGlowColor} stopOpacity={sky.starGlowPeakAlpha} />
            <stop
              offset="34%"
              stopColor={sky.starGlowColor}
              stopOpacity={sky.starGlowPeakAlpha * 0.48}
            />
            <stop
              offset="68%"
              stopColor={sky.starGlowColor}
              stopOpacity={sky.starGlowPeakAlpha * 0.14}
            />
            <stop offset="100%" stopColor={sky.starGlowColor} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Upper-left soft puffy sky cloud */}
        <g className="rh-sky-cloud-slow" opacity="0.92">
          <path
            d="M-24 198 H108 C118 198 124 191 124 182 C124 172 115 166 104 166 C102 150 88 139 71 139 C58 139 46 146 40 156 C35 153 29 152 22 152 C7 152 -6 162 -10 174 C-19 176 -26 182 -26 190 C-26 195 -25 198 -24 198 Z"
            fill={`url(#${cloudGradA})`}
          />
        </g>

        {/* Upper-right serene drifting sky cloud */}
        <g className="rh-sky-cloud-alt" opacity="0.9">
          <path
            d="M276 238 H426 C436 238 442 230 442 221 C442 211 434 203 422 203 C418 184 402 172 382 172 C367 172 353 180 347 192 C341 189 334 188 327 188 C311 188 298 199 294 212 C283 213 274 220 274 228 C274 234 275 238 276 238 Z"
            fill={`url(#${cloudGradB})`}
          />
        </g>

        {/* Lower-left calm horizon cloud */}
        <g className="rh-sky-cloud-alt" opacity="0.86">
          <path
            d="M-36 656 H132 C143 656 150 648 150 638 C150 626 140 618 126 618 C122 598 104 584 82 584 C65 584 50 593 43 606 C36 602 28 600 20 600 C2 600 -12 612 -16 626 C-28 627 -38 635 -38 645 C-38 652 -37 656 -36 656 Z"
            fill={`url(#${cloudGradB})`}
          />
        </g>

        {/* Lower-right delicate horizon cloud */}
        <g className="rh-sky-cloud-slow" opacity="0.84">
          <path
            d="M286 710 H434 C444 710 450 702 450 693 C450 683 442 676 430 676 C427 658 411 646 392 646 C377 646 364 653 358 664 C352 661 346 660 339 660 C324 660 311 670 307 683 C296 684 285 691 285 700 C285 706 285 710 286 710 Z"
            fill={`url(#${cloudGradA})`}
          />
        </g>
      </svg>

      {/* Softly glowing, slowly twinkling 4-point star sparkles (pure Gaussian radial glow — zero blur filter!) */}

      {SKY_SPARKLES.map((star, idx) => (
        <svg
          key={idx}
          viewBox="-4 -4 32 32"
          className="absolute rh-star-twinkle pointer-events-none overflow-visible"
          style={{
            left: star.left,
            top: star.top,
            width: `${star.size + 14}px`,
            height: `${star.size + 14}px`,
            animationDelay: star.delay,
            animationDuration: star.duration,
            opacity: sky.starOpacity * star.opacityScale,
          }}
        >
          <circle cx="12" cy="12" r="14" fill={`url(#${starGlowGradId})`} />
          <path d={STAR_FOUR_POINT_PATH} fill={sky.starColor} />
        </svg>
      ))}
    </div>
  );
};

/* ============================================================================
   STAGE A: BREATHING OPENING CUE (ABA-ABA) — Clean Glowing Circle Orb (No Blur Puffs)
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
  const introCoreGradId = useId();
  const introOuterGlowId = useId();
  const sky = useBreathingSkyTheme(mood, isDarkMode);
  const uiTokens = useMemo(() => getMoodUiTokens(mood, isDarkMode), [mood, isDarkMode]);

  return (
    <>
      <BreathingSkyBackdrop sky={sky} />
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
            style={{ color: sky.textPrimary }}
          >
            Tenangkan dirimu sejenak.
          </h1>
          <p
            className="text-[14px] sm:text-[15.5px] font-medium leading-relaxed mt-3 max-w-sm"
            style={{ color: sky.textSecondary }}
          >
            Ambil waktu untuk bernapas perlahan sebelum memulai doa.
          </p>
        </div>

        {/* 2. Center Focal Anchor — Pure Clean Glowing Concentric Circle Orb & Calm Smile */}
        <div className="flex-1 flex flex-col items-center justify-center w-full min-h-[260px] py-2">
          <div
            className="relative flex items-center justify-center w-[280px] h-[280px] sm:w-[320px] sm:h-[320px] pointer-events-none select-none"
            aria-hidden="true"
          >
            {/* Clean 2-layer frosted halo rings + luminous circular core orb (zero blurry cloud ears) */}
            <svg
              viewBox="-220 -220 440 440"
              className="absolute inset-0 w-full h-full overflow-visible pointer-events-none rh-mood-blob-breath"
            >
              <defs>
                <radialGradient id={introOuterGlowId} cx="50%" cy="50%" r="50%">
                  <stop offset="56%" stopColor={sky.orbCoreGlowColor} stopOpacity="0.65" />
                  <stop offset="100%" stopColor={sky.orbCoreGlowColor} stopOpacity="0" />
                </radialGradient>
                <radialGradient id={introCoreGradId} cx="46%" cy="32%" r="72%">
                  <stop offset="0%" stopColor={sky.orbCoreTopColor} />
                  <stop offset="52%" stopColor={sky.orbCoreMidColor} />
                  <stop offset="100%" stopColor={sky.orbCoreBottomColor} />
                </radialGradient>
              </defs>

              <circle cx="0" cy="0" r="206" fill={`url(#${introOuterGlowId})`} />
              <circle
                cx="0"
                cy="0"
                r="170"
                fill={sky.haloOuterFill}
                opacity={sky.haloOuterOpacityBase}
              />
              <circle
                cx="0"
                cy="0"
                r="138"
                fill={sky.haloInnerFill}
                opacity={sky.haloInnerOpacityBase}
              />
              <circle
                cx="0"
                cy="0"
                r="137"
                fill="none"
                stroke={sky.haloHighlightRing}
                strokeWidth="1.25"
                opacity="0.72"
              />
              <circle cx="0" cy="0" r="106" fill={`url(#${introCoreGradId})`} />
            </svg>

            {/* Calm peaceful closed-eye resting expression centered cleanly inside the circle */}
            <svg
              viewBox="0 0 200 200"
              className="relative z-10 w-[56%] h-[56%] overflow-visible rh-mood-blob-breath"
            >
              <g
                stroke="#FFFFFF"
                strokeWidth="5.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                opacity="0.97"
              >
                <path d="M 68 82 Q 78 90 88 82" />
                <path d="M 112 82 Q 122 90 132 82" />
                <path d="M 89 106 C 95 113, 105 113, 111 106" />
              </g>
            </svg>
          </div>

          <p
            className="text-[13px] sm:text-[13.5px] font-medium text-center max-w-xs mt-4"
            style={{ color: sky.textMuted }}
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
            style={{ color: sky.textSecondary }}
          >
            Lewati
          </button>
        </div>
      </motion.div>
    </>
  );
};

/* ============================================================================
   STAGE B: ACTIVE GUIDED BREATHING
   (Clean Glowing Concentric Circle Orb, Calm Expression, Slow Drifting Sky Clouds,
    Glowing Twinkling 4-Point Stars & Reference-Matched Audio Engine)
   ============================================================================ */

export interface RuangHatiBreathingStageProps {
  mood: EmotionId | null;
  isDarkMode: boolean;
  themeColor: 'blue' | 'pink';
  /** Only run timeline & audio once visible (prevents premature start while pre-rendered behind portal) */
  isActive?: boolean;
  /** Respects user sound toggle cleanly */
  soundEnabled?: boolean;
  /** Triggered when the user taps "Lewati" or "Mulai berdoa" to reveal the prepared prayer guide */
  onProceed: () => void;
}

export const RuangHatiBreathingStage: React.FC<RuangHatiBreathingStageProps> = ({
  mood,
  isDarkMode,
  isActive = true,
  soundEnabled = true,
  onProceed,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const activeCoreGradId = useId();
  const activeOuterGlowId = useId();

  const [breathPhase, setBreathPhase] = useState<BreathPhase>('countdown');
  const [countdownNum, setCountdownNum] = useState<number>(3);
  const [cycleNumber, setCycleNumber] = useState<number>(1);
  const [isReady, setIsReady] = useState<boolean>(false);

  // Direct GPU-composited SVG/DOM refs for silky 60/120fps breathing with zero React re-renders
  const skyBreathGlowRef = useRef<HTMLDivElement | null>(null);
  const outerGlowCircleRef = useRef<SVGCircleElement | null>(null);
  const haloOuterRef = useRef<SVGCircleElement | null>(null);
  const haloInnerRef = useRef<SVGCircleElement | null>(null);
  const haloStrokeRef = useRef<SVGCircleElement | null>(null);
  const coreCircleRef = useRef<SVGCircleElement | null>(null);
  const faceGroupRef = useRef<SVGGElement | null>(null);
  const leftEyePathRef = useRef<SVGPathElement | null>(null);
  const rightEyePathRef = useRef<SVGPathElement | null>(null);
  const mouthPathRef = useRef<SVGPathElement | null>(null);

  const phaseRef = useRef<BreathPhase>('countdown');
  const countdownRef = useRef<number>(3);
  const cycleRef = useRef<number>(1);
  const readyRef = useRef<boolean>(false);
  const readyStartRef = useRef<number | null>(null);

  const sky = useBreathingSkyTheme(mood, isDarkMode);
  const uiTokens = useMemo(() => getMoodUiTokens(mood, isDarkMode), [mood, isDarkMode]);

  // Synchronize VelvetAudioEngine Breathe mode with active visibility & mute toggle
  // Note: full engine stop on mute/exit is owned by parent RuangHatiView so music flows continuously to prayer.
  useEffect(() => {
    if (!isActive || !soundEnabled) {
      stopBreathingNoiseOnly(0.48);
      return;
    }

    const currentAudioPhase = readyRef.current ? 'ready' : phaseRef.current;
    startBreathingGuideAudio(currentAudioPhase);

    return () => {
      stopBreathingNoiseOnly(0.55);
    };
  }, [isActive, soundEnabled]);

  // Push phase cues seamlessly into the centralized VelvetAudioEngine
  useEffect(() => {
    if (!isActive || !soundEnabled) return;
    if (isReady) {
      setBreathingAudioPhase('ready');
    } else if (breathPhase !== 'countdown') {
      setBreathingAudioPhase(breathPhase);
    }
  }, [isActive, soundEnabled, breathPhase, isReady]);

  const handleProceedClick = () => {
    stopBreathingNoiseOnly(0.55);
    onProceed();
  };

  const applyCalmFace = (breath: number, mode: BreathPhase | 'ready') => {
    const faceY = mode === 'ready' ? -1.5 : 2 - breath * 4.2;
    if (faceGroupRef.current) {
      faceGroupRef.current.setAttribute('transform', `translate(0, ${faceY.toFixed(2)})`);
    }

    const eyeCtrlY =
      mode === 'ready'
        ? 89
        : mode === 'exhale'
        ? 87.5 + (1 - breath) * 4.2
        : 90.5 - breath * 3.0;
    const eyeEndY = mode === 'ready' ? 81.5 : 82.8 - breath * 1.4;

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
        mouthPathRef.current.setAttribute('d', 'M 87 105 C 94 115, 106 115, 113 105');
      } else if (mode === 'inhale') {
        const w = 90 + breath * 2.2;
        const r = 110 - breath * 2.2;
        const dip = 112.2 - breath * 1.8;
        mouthPathRef.current.setAttribute(
          'd',
          `M ${w.toFixed(1)} 106.5 C 96 ${dip.toFixed(1)}, 104 ${dip.toFixed(1)}, ${r.toFixed(
            1
          )} 106.5`
        );
      } else if (mode === 'pause') {
        mouthPathRef.current.setAttribute('d', 'M 91.5 106.5 C 96.5 110.8, 103.5 110.8, 108.5 106.5');
      } else if (mode === 'exhale') {
        const w = 91.5 - (1 - breath) * 3.0;
        const r = 108.5 + (1 - breath) * 3.0;
        const dip = 110.8 + (1 - breath) * 3.2;
        mouthPathRef.current.setAttribute(
          'd',
          `M ${w.toFixed(1)} 106.2 C 95.5 ${dip.toFixed(1)}, 104.5 ${dip.toFixed(1)}, ${r.toFixed(
            1
          )} 106.2`
        );
      } else {
        mouthPathRef.current.setAttribute('d', 'M 89.5 106.2 C 95.5 112.4, 104.5 112.4, 110.5 106.2');
      }
    }
  };

  // Apply smooth transforms for a normalized breath level b in [0..1]
  const applyBreathVisuals = (
    breath: number,
    mode: BreathPhase | 'ready',
    holdShimmer = 0
  ) => {
    const coreScale = 0.84 + breath * 0.28; // 0.84 -> 1.12 calm circular orb expansion
    const innerRingScale = 0.86 + breath * 0.36 + holdShimmer * 0.015; // 0.86 -> 1.22
    const outerRingScale = 0.88 + breath * 0.44 + holdShimmer * 0.02; // 0.88 -> 1.32
    const glowScale = 0.9 + breath * 0.42;

    const innerRingOpacity = sky.haloInnerOpacityBase * (0.86 + breath * 0.32);
    const outerRingOpacity = sky.haloOuterOpacityBase * (0.82 + breath * 0.42);
    const strokeOpacity = mode === 'pause' ? 0.92 : 0.5 + breath * 0.32;

    if (skyBreathGlowRef.current) {
      skyBreathGlowRef.current.style.opacity = (0.34 + breath * 0.44).toFixed(3);
      skyBreathGlowRef.current.style.transform = `translate3d(0, 0, 0) scale(${(
        0.96 +
        breath * 0.1
      ).toFixed(4)})`;
    }
    if (outerGlowCircleRef.current) {
      outerGlowCircleRef.current.setAttribute('transform', `scale(${glowScale.toFixed(4)})`);
      outerGlowCircleRef.current.setAttribute('opacity', (0.55 + breath * 0.45).toFixed(3));
    }
    if (haloOuterRef.current) {
      haloOuterRef.current.setAttribute('transform', `scale(${outerRingScale.toFixed(4)})`);
      haloOuterRef.current.setAttribute('opacity', Math.min(0.82, outerRingOpacity).toFixed(3));
    }
    if (haloInnerRef.current) {
      haloInnerRef.current.setAttribute('transform', `scale(${innerRingScale.toFixed(4)})`);
      haloInnerRef.current.setAttribute('opacity', Math.min(0.88, innerRingOpacity).toFixed(3));
    }
    if (haloStrokeRef.current) {
      haloStrokeRef.current.setAttribute('transform', `scale(${innerRingScale.toFixed(4)})`);
      haloStrokeRef.current.setAttribute('opacity', strokeOpacity.toFixed(3));
    }
    if (coreCircleRef.current) {
      coreCircleRef.current.setAttribute('transform', `scale(${coreScale.toFixed(4)})`);
    }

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
      applyBreathVisuals(0.16, 'countdown', 0);
      return;
    }

    if (prefersReducedMotion) {
      applyBreathVisuals(0.5, 'countdown', 0);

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
    applyBreathVisuals(0.16, 'countdown', 0);

    const tick = (now: number) => {
      const elapsed = now - startedAt;

      if (elapsed < COUNTDOWN_TOTAL_MS) {
        const p = elapsed / COUNTDOWN_TOTAL_MS;
        const gatherBreath = 0.16 * (0.5 * (1 + Math.cos(Math.PI * p)));
        applyBreathVisuals(gatherBreath, 'countdown', 0);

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
        let holdShimmer = 0;

        if (offset < INHALE_MS) {
          nextPhase = 'inhale';
          phaseProgress = offset / INHALE_MS;
          breathLevel = 0.5 * (1 - Math.cos(Math.PI * phaseProgress));
        } else if (offset < INHALE_MS + PAUSE_MS) {
          nextPhase = 'pause';
          phaseProgress = (offset - INHALE_MS) / PAUSE_MS;
          breathLevel = 1;
          holdShimmer = Math.sin(phaseProgress * Math.PI);
        } else {
          nextPhase = 'exhale';
          phaseProgress = (offset - INHALE_MS - PAUSE_MS) / EXHALE_MS;
          breathLevel = 0.5 * (1 + Math.cos(Math.PI * phaseProgress));
        }

        applyBreathVisuals(breathLevel, nextPhase, holdShimmer);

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
        const gentleIdle = 0.44 + 0.08 * Math.sin((readyElapsed / 5600) * Math.PI * 2);
        applyBreathVisuals(settleEase * gentleIdle, 'ready', 0);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [prefersReducedMotion, isActive, sky]);

  return (
    <>
      <BreathingSkyBackdrop sky={sky} glowRef={skyBreathGlowRef} />

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: prefersReducedMotion ? 0.14 : 0.48, ease: SETTLE_EASE }}
        className="relative z-20 flex-1 min-h-0 w-full flex flex-col items-center justify-between px-6 sm:px-8 max-w-xl mx-auto"
        style={{
          paddingTop: 'clamp(14px, 4.5vh, 44px)',
          paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))',
        }}
      >
        {/* 1. Reference-Inspired Serene Top Cue (bold phase title + duration subtitle, transitioning to "Sudah siap?") */}
        <div className="w-full max-w-md text-center min-h-[104px] flex flex-col items-center justify-center shrink-0">
          <AnimatePresence mode="wait" initial={false}>
            {isReady ? (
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
                  style={{ color: sky.textPrimary }}
                >
                  Sudah siap?
                </h1>
                <p
                  className="text-[14px] sm:text-[15.5px] font-medium leading-relaxed mt-3 max-w-sm"
                  style={{ color: sky.textSecondary }}
                >
                  Luangkan hati dan pikiranmu sejenak. Mari mulai rangkaian doa.
                </p>
              </motion.div>
            ) : breathPhase === 'countdown' ? (
              <motion.div
                key={`cue-${countdownNum}`}
                initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -6 }}
                transition={{ duration: prefersReducedMotion ? 0.1 : 0.34, ease: CALM_EASE }}
                className="flex flex-col items-center"
                role="status"
                aria-live="polite"
              >
                <h1
                  className="text-[30px] sm:text-[36px] font-extrabold tracking-[-0.025em] leading-[1.14] tabular-nums"
                  style={{ color: sky.textPrimary }}
                >
                  Bersiap... {countdownNum}
                </h1>
                <p
                  className="text-[14.5px] sm:text-[15.5px] font-medium leading-relaxed mt-2"
                  style={{ color: sky.textSecondary }}
                >
                  Tenangkan dirimu sejenak
                </p>
              </motion.div>
            ) : (
              <motion.div
                key={breathPhase}
                initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 7 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -7 }}
                transition={{ duration: prefersReducedMotion ? 0.12 : 0.48, ease: CALM_EASE }}
                className="flex flex-col items-center"
                role="status"
                aria-live="polite"
              >
                <h1
                  className="text-[28px] sm:text-[34px] font-extrabold tracking-[-0.025em] leading-[1.16] text-balance"
                  style={{ color: sky.textPrimary }}
                >
                  {PHASE_COPY[breathPhase].title}
                </h1>
                <p
                  className="text-[15px] sm:text-[16px] font-semibold tracking-wide mt-2 tabular-nums"
                  style={{ color: sky.textSecondary }}
                >
                  {PHASE_COPY[breathPhase].duration}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 2. Center Focal Stage — Pure Clean Luminous Concentric Circle Orb & Calm Smile (Zero Blur Ears!) */}
        <div className="flex-1 flex flex-col items-center justify-center w-full min-h-[268px] py-2">
          <div
            className="relative flex items-center justify-center w-[276px] h-[276px] sm:w-[316px] sm:h-[316px] pointer-events-none select-none"
            aria-hidden="true"
          >
            {/* Clean 2-layer frosted halo circles + pure radial-gradient core circle */}
            <svg
              viewBox="-220 -220 440 440"
              className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
              style={{
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            >
              <defs>
                <radialGradient id={activeOuterGlowId} cx="50%" cy="50%" r="50%">
                  <stop offset="52%" stopColor={sky.orbCoreGlowColor} stopOpacity="0.68" />
                  <stop offset="100%" stopColor={sky.orbCoreGlowColor} stopOpacity="0" />
                </radialGradient>
                <radialGradient id={activeCoreGradId} cx="46%" cy="32%" r="72%">
                  <stop offset="0%" stopColor={sky.orbCoreTopColor} />
                  <stop offset="52%" stopColor={sky.orbCoreMidColor} />
                  <stop offset="100%" stopColor={sky.orbCoreBottomColor} />
                </radialGradient>
              </defs>

              <circle
                ref={outerGlowCircleRef}
                cx="0"
                cy="0"
                r="204"
                fill={`url(#${activeOuterGlowId})`}
                opacity="0.55"
                transform="scale(0.9)"
              />
              <circle
                ref={haloOuterRef}
                cx="0"
                cy="0"
                r="170"
                fill={sky.haloOuterFill}
                opacity={sky.haloOuterOpacityBase}
                transform="scale(0.88)"
              />
              <circle
                ref={haloInnerRef}
                cx="0"
                cy="0"
                r="138"
                fill={sky.haloInnerFill}
                opacity={sky.haloInnerOpacityBase}
                transform="scale(0.86)"
              />
              <circle
                ref={haloStrokeRef}
                cx="0"
                cy="0"
                r="137"
                fill="none"
                stroke={sky.haloHighlightRing}
                strokeWidth="1.25"
                opacity="0.52"
                transform="scale(0.86)"
              />
              <circle
                ref={coreCircleRef}
                cx="0"
                cy="0"
                r="106"
                fill={`url(#${activeCoreGradId})`}
                transform="scale(0.84)"
              />
            </svg>

            {/* Calm, peaceful meditative expression centered cleanly inside the circular orb */}
            <svg
              viewBox="0 0 200 200"
              className="relative z-10 w-[56%] h-[56%] overflow-visible"
              style={{
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            >
              <g
                ref={faceGroupRef}
                stroke="#FFFFFF"
                strokeWidth="5.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                opacity="0.97"
              >
                <path ref={leftEyePathRef} d="M 68 82.8 Q 78 90.5 88 82.8" />
                <path ref={rightEyePathRef} d="M 112 82.8 Q 122 90.5 132 82.8" />
                <path ref={mouthPathRef} d="M 89.5 106.2 C 95.5 112.4, 104.5 112.4, 110.5 106.2" />
              </g>
            </svg>
          </div>

          {/* Subtle unboxed cycle indicator underneath the halo orb */}
          <div className="relative z-10 w-full max-w-sm text-center mt-5 min-h-[28px] flex items-center justify-center">
            {!isReady && (
              <p
                className="text-[13px] font-semibold tracking-wide tabular-nums"
                style={{ color: sky.textMuted }}
              >
                {breathPhase === 'countdown'
                  ? 'Putaran 1 dari 3 · bersiap'
                  : `Putaran ${cycleNumber} dari ${TOTAL_CYCLES}`}
              </p>
            )}
          </div>
        </div>

        {/* 3. Minimal Thumb-Zone Action Slot: Quiet "Lewati" during breathing -> Soft Cloud-Colored "Mulai berdoa" when ready */}
        <div className="relative z-10 w-full max-w-md min-h-[58px] flex items-center justify-center shrink-0">
          <AnimatePresence mode="wait" initial={false}>
            {!isReady ? (
              <motion.button
                key="skip-breathing-btn"
                type="button"
                onClick={handleProceedClick}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: prefersReducedMotion ? 0.12 : 0.32, ease: CALM_EASE }}
                className="min-h-[44px] min-w-[96px] px-6 py-2.5 rounded-full text-[13.5px] font-semibold tracking-wide transition-opacity hover:opacity-80 active:opacity-60 cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-offset-2"
                style={{
                  color: sky.textSecondary,
                }}
              >
                Lewati
              </motion.button>
            ) : (
              <motion.button
                key="start-prayer-btn"
                type="button"
                onClick={handleProceedClick}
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
    </>
  );
};
