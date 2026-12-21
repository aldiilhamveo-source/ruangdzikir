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
  stopBreathingGuideAudio,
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
  starOpacity: number;
  haloOuterFill: string;
  haloOuterOpacityBase: number;
  haloInnerFill: string;
  haloInnerOpacityBase: number;
  orbAuraBg: string;
  centerCloudBg: string;
  leftPuffBg: string;
  rightPuffBg: string;
  topPuffBg: string;
  innerHeartBg: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  haloHighlightRing: string;
}

function useBreathingSkyTheme(mood: EmotionId | null, isDarkMode: boolean): SkyOrbTheme {
  return useMemo(() => {
    const moodPalette = getMoodCloudPalette(mood, isDarkMode);
    const crown = boostSaturation(moodPalette.crown, isDarkMode ? 1.08 : 1.12);
    const mid = boostSaturation(moodPalette.mid, isDarkMode ? 1.06 : 1.1);
    const lower = moodPalette.lower;

    const white: RGB = [255, 255, 255];
    const deepNight: RGB = [12, 14, 26];

    // Sky vertical gradient adapted to the selected mood palette (dreamy pastel sky in light, twilight sky in dark)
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
      isDarkMode ? lerpRgb(crown, white, 0.16) : lerpRgb(crown, white, 0.38),
      isDarkMode ? 0.32 : 0.36,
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

    // Iconic 2-layer concentric translucent frosted halo rings hugging the cloud-blob
    const haloOuterRgb = isDarkMode
      ? lerpRgb(crown, white, 0.22)
      : lerpRgb(white, crown, 0.44);
    const haloInnerRgb = isDarkMode
      ? lerpRgb(crown, white, 0.42)
      : lerpRgb(white, mid, 0.22);

    const haloHighlightRgb = isDarkMode
      ? lerpRgb(crown, white, 0.52)
      : white;

    // Cloud-blob layers (kept centered, plump, and 100% free of box cutoff edges)
    const leftCore = lerpRgb(mid, crown, 0.34);
    const leftMist = lerpRgb(lower, mid, 0.32);
    const rightCore = lerpRgb(crown, mid, 0.36);
    const rightMist = lerpRgb(lower, mid, 0.28);
    const pearlCore: RGB = isDarkMode
      ? lerpRgb(crown, [246, 246, 250], 0.42)
      : lerpRgb(lower, white, 0.62);

    const orbAuraBg = [
      gaussianCloud(crown, isDarkMode ? 0.4 : 0.34, '50%', '50%', '43%', '41%'),
      gaussianCloud(mid, isDarkMode ? 0.28 : 0.24, '50%', '52%', '46%', '42%'),
    ].join(', ');

    const centerCloudBg = [
      gaussianCloud(crown, isDarkMode ? 0.92 : 0.95, '50%', '42%', '42%', '38%'),
      gaussianCloud(mid, isDarkMode ? 0.86 : 0.9, '50%', '52%', '45%', '41%'),
      gaussianCloud(lower, isDarkMode ? 0.72 : 0.86, '50%', '60%', '44%', '33%'),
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
      isDarkMode ? 0.42 : 0.56,
      '50%',
      '48%',
      '40%',
      '38%'
    );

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
      starColor: isDarkMode ? '#FFFFFF' : '#FFFFFF',
      starOpacity: isDarkMode ? 0.82 : 0.92,
      haloOuterFill: rgbaCss(haloOuterRgb, 1),
      haloOuterOpacityBase: isDarkMode ? 0.15 : 0.28,
      haloInnerFill: rgbaCss(haloInnerRgb, 1),
      haloInnerOpacityBase: isDarkMode ? 0.26 : 0.44,
      orbAuraBg,
      centerCloudBg,
      leftPuffBg,
      rightPuffBg,
      topPuffBg,
      innerHeartBg,
      textPrimary,
      textSecondary,
      textMuted,
      haloHighlightRing: rgbaCss(haloHighlightRgb, isDarkMode ? 0.18 : 0.36),
    };
  }, [mood, isDarkMode]);
}

/* ============================================================================
   SHARED REFERENCE-INSPIRED SKY ATMOSPHERE:
   Minimalist drifting pastel clouds + crisp 4-point twinkling star sparkles
   (100% pure SVG/CSS gradients, zero filter: blur(), GPU-composited)
   ============================================================================ */

const SKY_SPARKLES: ReadonlyArray<{
  left: string;
  top: string;
  size: number;
  delay: string;
  duration: string;
  opacityScale: number;
}> = [
  { left: '14%', top: '16%', size: 15, delay: '0s', duration: '4.1s', opacityScale: 0.92 },
  { left: '84%', top: '14%', size: 18, delay: '-1.4s', duration: '4.6s', opacityScale: 0.96 },
  { left: '22%', top: '31%', size: 11, delay: '-2.2s', duration: '3.7s', opacityScale: 0.78 },
  { left: '78%', top: '34%', size: 13, delay: '-0.8s', duration: '4.2s', opacityScale: 0.82 },
  { left: '11%', top: '56%', size: 14, delay: '-1.9s', duration: '4.4s', opacityScale: 0.84 },
  { left: '88%', top: '58%', size: 12, delay: '-2.8s', duration: '3.9s', opacityScale: 0.76 },
  { left: '24%', top: '76%', size: 16, delay: '-0.5s', duration: '4.8s', opacityScale: 0.85 },
  { left: '75%', top: '79%', size: 11, delay: '-3.1s', duration: '4.0s', opacityScale: 0.72 },
];

const STAR_FOUR_POINT_PATH =
  'M12 1.5C12.35 7.4 16.6 11.65 22.5 12C16.6 12.35 12.35 16.6 12 22.5C11.65 16.6 7.4 12.35 1.5 12C7.4 11.65 11.65 7.4 12 1.5Z';

const BreathingSkyBackdrop: React.FC<{
  sky: SkyOrbTheme;
  glowRef?: React.RefObject<HTMLDivElement | null>;
}> = ({ sky, glowRef }) => {
  const cloudGradA = useId();
  const cloudGradB = useId();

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
          opacity: 0.55,
          willChange: 'opacity, transform',
        }}
      />

      {/* Minimalist layered drifting pastel sky clouds */}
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

      {/* Crisp minimalist 4-point twinkling star sparkles */}
      {SKY_SPARKLES.map((star, idx) => (
        <svg
          key={idx}
          viewBox="0 0 24 24"
          className="absolute rh-star-twinkle pointer-events-none"
          style={{
            left: star.left,
            top: star.top,
            width: `${star.size}px`,
            height: `${star.size}px`,
            animationDelay: star.delay,
            animationDuration: star.duration,
            opacity: sky.starOpacity * star.opacityScale,
          }}
        >
          <path d={STAR_FOUR_POINT_PATH} fill={sky.starColor} />
        </svg>
      ))}
    </div>
  );
};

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

        {/* 2. Center Focal Anchor — Plump Blurred Cloud Character nested in 2-Layer Frosted Halo Rings */}
        <div className="flex-1 flex flex-col items-center justify-center w-full min-h-[260px] py-2">
          <div
            className="relative flex items-center justify-center w-[280px] h-[280px] sm:w-[320px] sm:h-[320px] pointer-events-none select-none"
            aria-hidden="true"
          >
            {/* Soft Gaussian ambient cloud aura (edge-free) */}
            <div
              className="absolute -inset-[36%] pointer-events-none rh-mood-blob-breath"
              style={{
                backgroundImage: sky.orbAuraBg,
                opacity: 0.65,
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            />

            {/* Reference-inspired 2-layer concentric translucent frosted halo circles */}
            <svg
              viewBox="-220 -220 440 440"
              className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
            >
              <circle
                cx="0"
                cy="0"
                r="174"
                fill={sky.haloOuterFill}
                opacity={sky.haloOuterOpacityBase}
                className="rh-mood-blob-breath"
              />
              <circle
                cx="0"
                cy="0"
                r="140"
                fill={sky.haloInnerFill}
                opacity={sky.haloInnerOpacityBase}
                className="rh-mood-blob-breath"
              />
              <circle
                cx="0"
                cy="0"
                r="139"
                fill="none"
                stroke={sky.haloHighlightRing}
                strokeWidth="1.2"
                opacity="0.7"
                className="rh-mood-blob-breath"
              />
            </svg>

            {/* Plump organic blurred cloud-blob body (kept centered, diagonally tucked puffs) */}
            <div
              className="relative w-[214px] h-[206px] sm:w-[244px] sm:h-[234px] flex items-center justify-center rh-mood-blob-breath"
              style={{
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            >
              <div
                className="absolute -left-[4%] top-[6%] w-[58%] h-[58%] rh-cloud-puff-left"
                style={{
                  backgroundImage: sky.leftPuffBg,
                  WebkitBackfaceVisibility: 'hidden',
                  backfaceVisibility: 'hidden',
                }}
              />
              <div
                className="absolute -right-[5%] top-[16%] w-[60%] h-[58%] rh-cloud-puff-right"
                style={{
                  backgroundImage: sky.rightPuffBg,
                  WebkitBackfaceVisibility: 'hidden',
                  backfaceVisibility: 'hidden',
                }}
              />
              <div
                className="absolute left-[21%] -top-[10%] w-[58%] h-[56%] rh-cloud-puff-top"
                style={{
                  backgroundImage: sky.topPuffBg,
                  WebkitBackfaceVisibility: 'hidden',
                  backfaceVisibility: 'hidden',
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: sky.centerCloudBg,
                  WebkitBackfaceVisibility: 'hidden',
                  backfaceVisibility: 'hidden',
                }}
              />
              <div
                className="absolute inset-[10%]"
                style={{
                  backgroundImage: sky.innerHeartBg,
                  opacity: 0.56,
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
   STAGE B: ACTIVE GUIDED BREATHING (Sky Clouds, Twinkling Stars, 2-Layer Frosted Halo Rings,
            Centered Blurred Cloud-Blob & Reference-Matched Audio Engine)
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

  const [breathPhase, setBreathPhase] = useState<BreathPhase>('countdown');
  const [countdownNum, setCountdownNum] = useState<number>(3);
  const [cycleNumber, setCycleNumber] = useState<number>(1);
  const [isReady, setIsReady] = useState<boolean>(false);

  // Direct GPU-composited DOM refs so 60/120fps breathing & frosted halo rings cause ZERO React re-renders
  const skyBreathGlowRef = useRef<HTMLDivElement | null>(null);
  const ambientHaloRef = useRef<HTMLDivElement | null>(null);
  const haloOuterRef = useRef<SVGCircleElement | null>(null);
  const haloInnerRef = useRef<SVGCircleElement | null>(null);
  const haloStrokeRef = useRef<SVGCircleElement | null>(null);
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
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const sky = useBreathingSkyTheme(mood, isDarkMode);
  const uiTokens = useMemo(() => getMoodUiTokens(mood, isDarkMode), [mood, isDarkMode]);

  // Synchronize reference-matched breathing guide audio with active visibility & mute toggle
  useEffect(() => {
    if (!isActive || !soundEnabled) {
      stopBreathingGuideAudio(0.42);
      return;
    }

    const currentAudioPhase = readyRef.current ? 'ready' : phaseRef.current;
    startBreathingGuideAudio(currentAudioPhase);

    return () => {
      stopBreathingGuideAudio(0.4);
    };
  }, [isActive, soundEnabled]);

  // Push phase cues seamlessly into the breathing guide audio engine
  useEffect(() => {
    if (!isActive || !soundEnabled) return;
    if (isReady) {
      setBreathingAudioPhase('ready');
    } else if (breathPhase !== 'countdown') {
      setBreathingAudioPhase(breathPhase);
    }
  }, [isActive, soundEnabled, breathPhase, isReady]);

  const handleProceedClick = () => {
    stopBreathingGuideAudio(0.46);
    onProceed();
  };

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

  // Apply smooth GPU transforms for a normalized breath level b in [0..1]
  const applyBreathVisuals = (
    breath: number,
    mode: BreathPhase | 'ready',
    holdShimmer = 0
  ) => {
    const orbScale = 0.84 + breath * 0.28; // 0.84 -> 1.12 calm centered expansion
    const haloAuraScale = 0.88 + breath * 0.34;
    const haloAuraOpacity = 0.36 + breath * 0.44;
    const heartScale = 0.88 + breath * 0.28;
    const heartOpacity = 0.42 + breath * 0.44;
    const puffDriftX = breath * 4.8;
    const topLift = -breath * 6.5;

    // 2-layer concentric frosted halo rings hugging the cloud-blob (echoing the reference video)
    const innerRingScale = 0.84 + breath * 0.38 + holdShimmer * 0.015; // 0.84 -> 1.22
    const outerRingScale = 0.86 + breath * 0.48 + holdShimmer * 0.02; // 0.86 -> 1.34
    const innerRingOpacity = sky.haloInnerOpacityBase * (0.86 + breath * 0.32);
    const outerRingOpacity = sky.haloOuterOpacityBase * (0.82 + breath * 0.42);
    const strokeOpacity = mode === 'pause' ? 0.9 : 0.48 + breath * 0.34;

    if (skyBreathGlowRef.current) {
      skyBreathGlowRef.current.style.opacity = (0.38 + breath * 0.46).toFixed(3);
      skyBreathGlowRef.current.style.transform = `translate3d(0, 0, 0) scale(${(
        0.96 +
        breath * 0.12
      ).toFixed(4)})`;
    }
    if (orbCoreRef.current) {
      orbCoreRef.current.style.transform = `translate3d(0, 0, 0) scale(${orbScale.toFixed(4)})`;
    }
    if (ambientHaloRef.current) {
      ambientHaloRef.current.style.transform = `translate3d(0, 0, 0) scale(${haloAuraScale.toFixed(
        4
      )})`;
      ambientHaloRef.current.style.opacity = haloAuraOpacity.toFixed(3);
    }
    if (haloOuterRef.current) {
      haloOuterRef.current.setAttribute('transform', `scale(${outerRingScale.toFixed(4)})`);
      haloOuterRef.current.setAttribute('opacity', Math.min(0.8, outerRingOpacity).toFixed(3));
    }
    if (haloInnerRef.current) {
      haloInnerRef.current.setAttribute('transform', `scale(${innerRingScale.toFixed(4)})`);
      haloInnerRef.current.setAttribute('opacity', Math.min(0.85, innerRingOpacity).toFixed(3));
    }
    if (haloStrokeRef.current) {
      haloStrokeRef.current.setAttribute('transform', `scale(${innerRingScale.toFixed(4)})`);
      haloStrokeRef.current.setAttribute('opacity', strokeOpacity.toFixed(3));
    }
    if (innerHeartRef.current) {
      innerHeartRef.current.style.transform = `translate3d(0, 0, 0) scale(${heartScale.toFixed(4)})`;
      innerHeartRef.current.style.opacity = heartOpacity.toFixed(3);
    }
    if (leftPuffRef.current) {
      leftPuffRef.current.style.transform = `translate3d(${(-puffDriftX).toFixed(2)}px, ${(
        -breath * 5.6
      ).toFixed(2)}px, 0) scale(${(0.96 + breath * 0.09).toFixed(4)})`;
    }
    if (rightPuffRef.current) {
      rightPuffRef.current.style.transform = `translate3d(${puffDriftX.toFixed(2)}px, ${(
        -breath * 3.8
      ).toFixed(2)}px, 0) scale(${(0.96 + breath * 0.09).toFixed(4)})`;
    }
    if (topPuffRef.current) {
      topPuffRef.current.style.transform = `translate3d(0, ${topLift.toFixed(2)}px, 0) scale(${(
        0.96 +
        breath * 0.08
      ).toFixed(4)})`;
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

        {/* 2. Center Focal Stage — Centered Plump Blurred Cloud-Blob nested in 2-Layer Concentric Translucent Halo Rings */}
        <div className="flex-1 flex flex-col items-center justify-center w-full min-h-[268px] py-2">
          <div
            className="relative flex items-center justify-center w-[276px] h-[276px] sm:w-[316px] sm:h-[316px] pointer-events-none select-none"
            aria-hidden="true"
          >
            {/* Soft Gaussian ambient cloud aura */}
            <div
              ref={ambientHaloRef}
              className="absolute -inset-[42%] pointer-events-none"
              style={{
                backgroundImage: sky.orbAuraBg,
                opacity: 0.4,
                willChange: 'transform, opacity',
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            />

            {/* Reference-inspired 2-layer concentric translucent frosted halo circles (zero blur filter, zero box edges) */}
            <svg
              viewBox="-220 -220 440 440"
              className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
              style={{
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            >
              <circle
                ref={haloOuterRef}
                cx="0"
                cy="0"
                r="172"
                fill={sky.haloOuterFill}
                opacity={sky.haloOuterOpacityBase}
                transform="scale(0.86)"
              />
              <circle
                ref={haloInnerRef}
                cx="0"
                cy="0"
                r="138"
                fill={sky.haloInnerFill}
                opacity={sky.haloInnerOpacityBase}
                transform="scale(0.84)"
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
                transform="scale(0.84)"
              />
            </svg>

            {/* Primary plump organic blurred cloud-blob orb (kept centered, diagonally tucked puffs) */}
            <div
              ref={orbCoreRef}
              className="relative w-[216px] h-[208px] sm:w-[248px] sm:h-[238px] flex items-center justify-center"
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
                    backgroundImage: sky.leftPuffBg,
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
                    backgroundImage: sky.rightPuffBg,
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
                    backgroundImage: sky.topPuffBg,
                    WebkitBackfaceVisibility: 'hidden',
                    backfaceVisibility: 'hidden',
                  }}
                />
              </div>

              {/* Soft central feathered blurred cloud core */}
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: sky.centerCloudBg,
                  WebkitBackfaceVisibility: 'hidden',
                  backfaceVisibility: 'hidden',
                }}
              />

              {/* Luminous ethereal inner breath heart */}
              <div
                ref={innerHeartRef}
                className="absolute inset-[10%]"
                style={{
                  backgroundImage: sky.innerHeartBg,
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
