import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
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
  { title: string; durationSec: number }
> = {
  inhale: { title: 'Tarik napas perlahan', durationSec: Math.round(INHALE_MS / 1000) },
  pause: { title: 'Tahan sebentar', durationSec: Math.round(PAUSE_MS / 1000) },
  exhale: { title: 'Hembuskan perlahan', durationSec: Math.round(EXHALE_MS / 1000) },
};

const CALM_EASE: [number, number, number, number] = [0.4, 0, 0.2, 1];
const SETTLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface StaggeredCueWordsProps {
  text: string;
  color: string;
  className?: string;
  wordDelayStep?: number;
  initialDelay?: number;
  reducedMotion?: boolean;
}

const StaggeredCueWords: React.FC<StaggeredCueWordsProps> = ({
  text,
  color,
  className = '',
  wordDelayStep = 0.095,
  initialDelay = 0.02,
  reducedMotion = false,
}) => {
  const words = useMemo(() => text.split(' '), [text]);
  return (
    <h1 className={className} style={{ color }}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-visible mr-[0.26em] last:mr-0">
          <motion.span
            className="inline-block"
            initial={{ opacity: 0, y: reducedMotion ? 0 : 9 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reducedMotion ? 0.14 : 0.48,
              delay: reducedMotion ? 0 : initialDelay + idx * wordDelayStep,
              ease: SETTLE_EASE,
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </h1>
  );
};

interface CalmCountdownNumberProps {
  value: number;
  color: string;
  pillBg: string;
  pillShadow: string;
  suffix?: string;
  reducedMotion?: boolean;
}

const CalmCountdownNumber: React.FC<CalmCountdownNumberProps> = ({
  value,
  color,
  pillBg,
  pillShadow,
  suffix = 'detik',
  reducedMotion = false,
}) => (
  <div
    className={`inline-flex items-baseline justify-center gap-1.5 rounded-full px-4 py-1.5 text-[15.5px] sm:text-[16.5px] font-semibold tracking-wide tabular-nums ${
      suffix ? 'min-w-[88px]' : 'min-w-[54px]'
    }`}
    style={{
      color,
      background: pillBg,
      boxShadow: pillShadow,
      backdropFilter: 'blur(14px) saturate(140%)',
      WebkitBackdropFilter: 'blur(14px) saturate(140%)',
    }}
  >
    <span className="relative inline-flex items-center justify-center min-w-[1.05em] h-[1.35em] overflow-hidden">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={value}
          initial={{ opacity: 0, y: reducedMotion ? 0 : 9 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reducedMotion ? 0 : -9 }}
          transition={{ duration: reducedMotion ? 0.1 : 0.36, ease: SETTLE_EASE }}
          className="inline-block leading-none"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
    {suffix && (
      <span className="text-[13px] sm:text-[13.5px] font-medium opacity-80 leading-none">
        {suffix}
      </span>
    )}
  </div>
);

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
  starDotGradient: string;
  haloOuterFill: string;
  haloOuterOpacityBase: number;
  haloInnerFill: string;
  haloInnerOpacityBase: number;
  haloHighlightRing: string;
  orbGradTop: string;
  orbGradMid: string;
  orbGradBottom: string;
  orbHighlightColor: string;
  orbRimStroke: string;
  cheekColor: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  countdownPillBg: string;
  countdownPillShadow: string;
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

    // Minimalist upward-drifting sky clouds harmonized gently with the sky palette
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

    // 2-layer concentric frosted halo rings
    const haloOuterRgb = isDarkMode
      ? lerpRgb(crown, white, 0.2)
      : lerpRgb(white, crown, 0.42);
    const haloInnerRgb = isDarkMode
      ? lerpRgb(crown, white, 0.38)
      : lerpRgb(white, mid, 0.24);
    const haloHighlightRgb = isDarkMode
      ? lerpRgb(crown, white, 0.56)
      : white;

    // Clean luminous circular orb gradient (zero blur, crisp smooth silhouette)
    const orbCrown = isDarkMode ? lerpRgb(crown, white, 0.22) : lerpRgb(crown, white, 0.08);
    const orbMid = isDarkMode ? mid : lerpRgb(mid, crown, 0.24);
    const orbLower = isDarkMode ? lerpRgb(lower, mid, 0.36) : lower;
    const orbPearl = isDarkMode
      ? lerpRgb(crown, white, 0.54)
      : lerpRgb(white, lower, 0.36);

    // Delicate glowing pinpoint dot star (crisp tiny white dot + whisper-soft halo, no filter banding)
    const starGlowRgb = isDarkMode ? lerpRgb(white, crown, 0.18) : white;
    const starDotGradient = `radial-gradient(circle at 50% 50%, rgba(255,255,255,${
      isDarkMode ? '0.94' : '0.96'
    }) 0%, rgba(255,255,255,${isDarkMode ? '0.78' : '0.84'}) 14%, ${rgbaCss(
      starGlowRgb,
      isDarkMode ? 0.3 : 0.36
    )} 32%, ${rgbaCss(starGlowRgb, isDarkMode ? 0.08 : 0.1)} 60%, ${rgbaCss(
      starGlowRgb,
      0
    )} 100%)`;

    // Rosy cheerful cheek tint when ready to pray
    const cheekColor = isDarkMode
      ? 'rgba(255, 198, 214, 0.42)'
      : 'rgba(255, 180, 200, 0.46)';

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
      cloudTopColor: rgbaCss(cloudTop, isDarkMode ? 0.2 : 0.68),
      cloudBottomColor: rgbaCss(cloudBottom, isDarkMode ? 0.02 : 0.18),
      cloudAltTopColor: rgbaCss(cloudAltTop, isDarkMode ? 0.16 : 0.56),
      cloudAltBottomColor: rgbaCss(cloudAltBottom, isDarkMode ? 0.01 : 0.12),
      starDotGradient,
      haloOuterFill: rgbaCss(haloOuterRgb, 1),
      haloOuterOpacityBase: isDarkMode ? 0.14 : 0.24,
      haloInnerFill: rgbaCss(haloInnerRgb, 1),
      haloInnerOpacityBase: isDarkMode ? 0.22 : 0.38,
      haloHighlightRing: rgbaCss(haloHighlightRgb, isDarkMode ? 0.18 : 0.32),
      orbGradTop: rgbaCss(orbCrown, 1),
      orbGradMid: rgbaCss(orbMid, 1),
      orbGradBottom: rgbaCss(orbLower, 1),
      orbHighlightColor: rgbaCss(orbPearl, isDarkMode ? 0.44 : 0.58),
      orbRimStroke: rgbaCss(white, isDarkMode ? 0.22 : 0.45),
      cheekColor,
      textPrimary,
      textSecondary,
      textMuted,
      countdownPillBg: isDarkMode
        ? `rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.18)`
        : 'rgba(255, 255, 255, 0.46)',
      countdownPillShadow: isDarkMode
        ? '0 6px 20px -8px rgba(0, 0, 0, 0.34)'
        : `0 6px 18px -6px ${rgbaCss(crown, 0.18)}`,
    };
  }, [mood, isDarkMode]);
}

/* ============================================================================
   RANDOM GLOWING TINY DOT STARS (no 4-point sparkle icon!)
   Each tiny dot fades in, glows softly, fades out, and picks a fresh random
   open-sky coordinate while invisible so the sky truly twinkles organically.
   ============================================================================ */

interface StarDotState {
  left: number;
  top: number;
  size: number;
  duration: number;
  delay: number;
  opacityScale: number;
}

const STAR_DOT_COUNT = 8;

const STAR_OPEN_SLOTS: ReadonlyArray<{ left: number; top: number }> = [
  { left: 13, top: 18 },
  { left: 86, top: 21 },
  { left: 18, top: 34 },
  { left: 83, top: 38 },
  { left: 12, top: 61 },
  { left: 88, top: 64 },
  { left: 21, top: 78 },
  { left: 79, top: 76 },
  { left: 9, top: 47 },
  { left: 91, top: 49 },
  { left: 26, top: 27 },
  { left: 75, top: 28 },
];

function pickOpenSkyCoordinate(exclude?: ReadonlyArray<{ left: number; top: number }>): {
  left: number;
  top: number;
} {
  // Shuffle gently around open sky anchor zones so stars never crowd or overlap text/orb/CTA
  const base = STAR_OPEN_SLOTS[Math.floor(Math.random() * STAR_OPEN_SLOTS.length)];
  const jitterLeft = base.left + (Math.random() - 0.5) * 6;
  const jitterTop = base.top + (Math.random() - 0.5) * 5;
  if (exclude && exclude.length > 0) {
    const tooClose = exclude.some(
      (p) => Math.hypot(p.left - jitterLeft, p.top - jitterTop) < 12
    );
    if (tooClose) {
      const fallback = STAR_OPEN_SLOTS.find(
        (s) => !exclude.some((p) => Math.hypot(p.left - s.left, p.top - s.top) < 12)
      );
      if (fallback) {
        return {
          left: fallback.left + (Math.random() - 0.5) * 3,
          top: fallback.top + (Math.random() - 0.5) * 3,
        };
      }
    }
  }
  return { left: jitterLeft, top: jitterTop };
}

function createInitialStarDots(): StarDotState[] {
  const placed: StarDotState[] = [];
  for (let idx = 0; idx < STAR_DOT_COUNT; idx++) {
    const { left, top } = pickOpenSkyCoordinate(placed);
    const size = 8 + (idx % 3) * 2.5; // delicate halo container 8–13px -> crisp pinpoint core ~1.5–2.2px
    const duration = 7.4 + (idx % 4) * 1.35; // 7.4s–11.45s slow tranquil breathing cycle
    const delay = -((idx * 2.7) % duration); // softly staggered at initial frame
    placed.push({ left, top, size, duration, delay, opacityScale: 1 });
  }
  return placed;
}

const RandomGlowingStarDots: React.FC<{ sky: SkyOrbTheme }> = ({ sky }) => {
  const [stars, setStars] = useState<StarDotState[]>(createInitialStarDots);

  const handleStarCycle = useCallback((idx: number) => {
    // Runs strictly at the invisible end of the cycle (opacity: 0 from 84% -> 100% and 0% -> 8%)
    setStars((prev) => {
      const others = prev.filter((_, i) => i !== idx);
      const nextPos = pickOpenSkyCoordinate(others);
      const next = prev.slice();
      next[idx] = {
        ...next[idx],
        left: nextPos.left,
        top: nextPos.top,
      };
      return next;
    });
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
      {stars.map((star, idx) => (
        <span
          key={idx}
          onAnimationIteration={() => handleStarCycle(idx)}
          className="absolute rounded-full rh-star-twinkle pointer-events-none"
          style={{
            left: `${star.left.toFixed(1)}%`,
            top: `${star.top.toFixed(1)}%`,
            width: `${star.size.toFixed(1)}px`,
            height: `${star.size.toFixed(1)}px`,
            marginLeft: `${(-star.size / 2).toFixed(1)}px`,
            marginTop: `${(-star.size / 2).toFixed(1)}px`,
            backgroundImage: sky.starDotGradient,
            animationDuration: `${star.duration.toFixed(2)}s`,
            animationDelay: `${star.delay.toFixed(2)}s`,
          }}
        />
      ))}
    </div>
  );
};

/* ============================================================================
   SHARED SKY BACKDROP:
   Theme-tinted sky gradient + upward-drifting smooth clouds + glowing dot stars
   ============================================================================ */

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
          opacity: 0.48,
          willChange: 'opacity, transform',
        }}
      />

      {/* Minimalist pastel sky clouds drifting smoothly UPWARD with soft fade-in/out */}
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

        {/* Left rising soft cloud */}
        <g className="rh-sky-cloud-slow" style={{ animationDelay: '-4s' }}>
          <path
            d="M-24 440 H108 C118 440 124 433 124 424 C124 414 115 408 104 408 C102 392 88 381 71 381 C58 381 46 388 40 398 C35 395 29 394 22 394 C7 394 -6 404 -10 416 C-19 418 -26 424 -26 432 C-26 437 -25 440 -24 440 Z"
            fill={`url(#${cloudGradA})`}
          />
        </g>

        {/* Right rising serene cloud */}
        <g className="rh-sky-cloud-alt" style={{ animationDelay: '-11s' }}>
          <path
            d="M276 470 H426 C436 470 442 462 442 453 C442 443 434 435 422 435 C418 416 402 404 382 404 C367 404 353 412 347 424 C341 421 334 420 327 420 C311 420 298 431 294 444 C283 445 274 452 274 460 C274 466 275 470 276 470 Z"
            fill={`url(#${cloudGradB})`}
          />
        </g>

        {/* Lower-left staggered rising cloud */}
        <g className="rh-sky-cloud-alt" style={{ animationDelay: '-26s' }}>
          <path
            d="M-36 520 H132 C143 520 150 512 150 502 C150 490 140 482 126 482 C122 462 104 448 82 448 C65 448 50 457 43 470 C36 466 28 464 20 464 C2 464 -12 476 -16 490 C-28 491 -38 499 -38 509 C-38 516 -37 520 -36 520 Z"
            fill={`url(#${cloudGradB})`}
          />
        </g>

        {/* Right staggered rising cloud */}
        <g className="rh-sky-cloud-slow" style={{ animationDelay: '-20s' }}>
          <path
            d="M286 550 H434 C444 550 450 542 450 533 C450 523 442 516 430 516 C427 498 411 486 392 486 C377 486 364 493 358 504 C352 501 346 500 339 500 C324 500 311 510 307 523 C296 524 285 531 285 540 C285 546 285 550 286 550 Z"
            fill={`url(#${cloudGradA})`}
          />
        </g>
      </svg>

      {/* Randomly appearing & softly twinkling glowing circular dot stars */}
      <RandomGlowingStarDots sky={sky} />
    </div>
  );
};

/* ============================================================================
   STAGE A: BREATHING OPENING CUE (ABA-ABA) — Circular Blurred-Blob Center Orb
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
  const introOrbGradId = useId();
  const introOrbHighlightId = useId();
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

        {/* 2. Center Focal Anchor — Clean Crisp Circular Orb inside 2-Layer Frosted Halo Rings */}
        <div className="flex-1 flex flex-col items-center justify-center w-full min-h-[260px] py-2">
          <div
            className="relative flex items-center justify-center w-[280px] h-[280px] sm:w-[320px] sm:h-[320px] pointer-events-none select-none"
            aria-hidden="true"
          >
            {/* Clean 2-layer frosted concentric halo rings + crisp smooth circular orb (zero blur) */}
            <svg
              viewBox="-220 -220 440 440"
              className="w-full h-full overflow-visible pointer-events-none rh-mood-blob-breath"
            >
              <defs>
                <linearGradient id={introOrbGradId} x1="25%" y1="10%" x2="75%" y2="90%">
                  <stop offset="0%" stopColor={sky.orbGradTop} />
                  <stop offset="52%" stopColor={sky.orbGradMid} />
                  <stop offset="100%" stopColor={sky.orbGradBottom} />
                </linearGradient>
                <radialGradient id={introOrbHighlightId} cx="38%" cy="32%" r="60%">
                  <stop offset="0%" stopColor={sky.orbHighlightColor} stopOpacity="1" />
                  <stop offset="100%" stopColor={sky.orbHighlightColor} stopOpacity="0" />
                </radialGradient>
              </defs>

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
                opacity="0.7"
              />

              {/* Clean crisp luminous circle character */}
              <circle cx="0" cy="0" r="108" fill={`url(#${introOrbGradId})`} />
              <circle cx="0" cy="0" r="108" fill={`url(#${introOrbHighlightId})`} />
              <circle
                cx="0"
                cy="0"
                r="107.4"
                fill="none"
                stroke={sky.orbRimStroke}
                strokeWidth="1.2"
              />

              {/* Calm peaceful closed-eye resting expression */}
              <g
                transform="translate(-100, -96) scale(1.0)"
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
            className="w-full h-[54px] px-7 rounded-full font-extrabold text-[14.5px] tracking-wide flex items-center justify-center transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap"
            style={{
              background: uiTokens.buttonGradient,
              color: uiTokens.buttonTextColor,
              boxShadow: uiTokens.buttonShadow,
            }}
          >
            <span>Mulai atur napas</span>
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
   (Circular Blurred-Blob Orb, Rising Clouds, Random Glowing Dot Stars,
    Rounded "O" Exhale Mouth, Cheerful Ready Smile & VelvetAudioEngine Sync)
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
  const activeOrbGradId = useId();
  const activeOrbHighlightId = useId();

  const [breathPhase, setBreathPhase] = useState<BreathPhase>('countdown');
  const [countdownNum, setCountdownNum] = useState<number>(3);
  const [phaseSecond, setPhaseSecond] = useState<number>(4);
  const [cycleNumber, setCycleNumber] = useState<number>(1);
  const [isReady, setIsReady] = useState<boolean>(false);

  // Direct GPU-composited refs for buttery 60/120fps breathing & facial morphing
  const skyBreathGlowRef = useRef<HTMLDivElement | null>(null);
  const haloOuterRef = useRef<SVGCircleElement | null>(null);
  const haloInnerRef = useRef<SVGCircleElement | null>(null);
  const haloStrokeRef = useRef<SVGCircleElement | null>(null);
  const orbGroupRef = useRef<SVGGElement | null>(null);
  const faceGroupRef = useRef<SVGGElement | null>(null);
  const leftEyePathRef = useRef<SVGPathElement | null>(null);
  const rightEyePathRef = useRef<SVGPathElement | null>(null);
  const mouthPathRef = useRef<SVGPathElement | null>(null);
  const exhaleMouthRef = useRef<SVGEllipseElement | null>(null);
  const cheekLeftRef = useRef<SVGEllipseElement | null>(null);
  const cheekRightRef = useRef<SVGEllipseElement | null>(null);

  const phaseRef = useRef<BreathPhase>('countdown');
  const countdownRef = useRef<number>(3);
  const phaseSecondRef = useRef<number>(4);
  const cycleRef = useRef<number>(1);
  const readyRef = useRef<boolean>(false);
  const readyStartRef = useRef<number | null>(null);

  const sky = useBreathingSkyTheme(mood, isDarkMode);
  const uiTokens = useMemo(() => getMoodUiTokens(mood, isDarkMode), [mood, isDarkMode]);

  // Synchronize VelvetAudioEngine Breathe mode with active visibility & mute toggle
  // Full engine fade-out to silence when entering Prayer / Dzikir is owned by parent RuangHatiView.
  useEffect(() => {
    if (!isActive || !soundEnabled) {
      stopBreathingNoiseOnly(0.5);
      return;
    }

    const currentAudioPhase = readyRef.current ? 'ready' : phaseRef.current;
    startBreathingGuideAudio(currentAudioPhase);

    return () => {
      stopBreathingNoiseOnly(0.5);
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
    onProceed();
  };

  const applyExpression = (
    breath: number,
    mode: BreathPhase | 'ready',
    phaseProgress = 0,
    readyBlend = 0
  ) => {
    if (mode === 'ready') {
      // Smooth joyful mood-lifting cheerful expression (^ ^ happy eyes + wide warm smile + soft rosy cheeks!)
      const b = Math.max(0, Math.min(1, readyBlend));
      const faceY = -1.5 - Math.sin(b * Math.PI) * 2.5;
      if (faceGroupRef.current) {
        faceGroupRef.current.setAttribute('transform', `translate(0, ${faceY.toFixed(2)})`);
      }

      // Upturned joyful happy crescents: curve upward above baseline
      const eyeEndY = 82.5;
      const eyeCtrlY = 89 - b * 24; // 89 (resting) -> 65 (big cheerful ^ ^ eyes!)
      if (leftEyePathRef.current) {
        leftEyePathRef.current.setAttribute(
          'd',
          `M 67 ${eyeEndY.toFixed(1)} Q 78 ${eyeCtrlY.toFixed(1)} 89 ${eyeEndY.toFixed(1)}`
        );
      }
      if (rightEyePathRef.current) {
        rightEyePathRef.current.setAttribute(
          'd',
          `M 111 ${eyeEndY.toFixed(1)} Q 122 ${eyeCtrlY.toFixed(1)} 133 ${eyeEndY.toFixed(1)}`
        );
      }

      // Big uplifting cheerful happy smile
      if (mouthPathRef.current) {
        const lx = 89 - b * 6;
        const rx = 111 + b * 6;
        const endY = 105 - b * 4;
        const dipY = 112 + b * 14;
        mouthPathRef.current.setAttribute('opacity', '0.98');
        mouthPathRef.current.setAttribute(
          'd',
          `M ${lx.toFixed(1)} ${endY.toFixed(1)} C 92 ${dipY.toFixed(1)}, 108 ${dipY.toFixed(
            1
          )}, ${rx.toFixed(1)} ${endY.toFixed(1)}`
        );
      }

      if (exhaleMouthRef.current) {
        exhaleMouthRef.current.setAttribute('opacity', '0');
      }

      // Soft warm cheerful rosy cheeks
      if (cheekLeftRef.current) {
        cheekLeftRef.current.setAttribute('opacity', (b * 0.92).toFixed(3));
      }
      if (cheekRightRef.current) {
        cheekRightRef.current.setAttribute('opacity', (b * 0.92).toFixed(3));
      }
      return;
    }

    // Hide rosy cheeks during calm breathing phases
    if (cheekLeftRef.current) cheekLeftRef.current.setAttribute('opacity', '0');
    if (cheekRightRef.current) cheekRightRef.current.setAttribute('opacity', '0');

    const faceY = 2 - breath * 4.2;
    if (faceGroupRef.current) {
      faceGroupRef.current.setAttribute('transform', `translate(0, ${faceY.toFixed(2)})`);
    }

    const eyeCtrlY =
      mode === 'exhale'
        ? 87.5 + (1 - breath) * 4.0
        : 90.5 - breath * 3.0;
    const eyeEndY = 82.8 - breath * 1.4;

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

    // Exhale: smooth rounded "O" mouth blowing gently out ("huuuuh...")
    if (mode === 'exhale') {
      // Smooth bell envelope: opens quickly over first 18%, holds round "O", softens closed in last 18%
      const oShape = Math.sin(Math.min(1, Math.max(0, phaseProgress)) * Math.PI);
      const oOpen = Math.pow(oShape, 0.55); // holds nicely rounded during exhale mid-phase
      const rx = 2.5 + oOpen * 6.8; // 2.5 -> 9.3
      const ry = 3.2 + oOpen * 8.4; // 3.2 -> 11.6

      const smileOpacity = Math.max(0, 1 - oOpen * 2.2);
      const oOpacity = Math.min(0.97, oOpen * 1.65);

      if (mouthPathRef.current) {
        mouthPathRef.current.setAttribute('opacity', smileOpacity.toFixed(3));
        mouthPathRef.current.setAttribute('d', 'M 92 106.5 C 96 110.2, 104 110.2, 108 106.5');
      }
      if (exhaleMouthRef.current) {
        exhaleMouthRef.current.setAttribute('cx', '100');
        exhaleMouthRef.current.setAttribute('cy', (107.2 + oOpen * 1.2).toFixed(1));
        exhaleMouthRef.current.setAttribute('rx', rx.toFixed(2));
        exhaleMouthRef.current.setAttribute('ry', ry.toFixed(2));
        exhaleMouthRef.current.setAttribute('opacity', oOpacity.toFixed(3));
      }
    } else {
      if (exhaleMouthRef.current) {
        exhaleMouthRef.current.setAttribute('opacity', '0');
      }
      if (mouthPathRef.current) {
        mouthPathRef.current.setAttribute('opacity', '0.97');
        if (mode === 'inhale') {
          const w = 90 + breath * 2.0;
          const r = 110 - breath * 2.0;
          const dip = 112.2 - breath * 1.8;
          mouthPathRef.current.setAttribute(
            'd',
            `M ${w.toFixed(1)} 106.5 C 96 ${dip.toFixed(1)}, 104 ${dip.toFixed(1)}, ${r.toFixed(
              1
            )} 106.5`
          );
        } else if (mode === 'pause') {
          mouthPathRef.current.setAttribute(
            'd',
            'M 91.5 106.5 C 96.5 110.8, 103.5 110.8, 108.5 106.5'
          );
        } else {
          mouthPathRef.current.setAttribute(
            'd',
            'M 89.5 106.2 C 95.5 112.4, 104.5 112.4, 110.5 106.2'
          );
        }
      }
    }
  };

  // Apply smooth transforms for a normalized breath level b in [0..1]
  const applyBreathVisuals = (
    breath: number,
    mode: BreathPhase | 'ready',
    phaseProgress = 0,
    holdShimmer = 0,
    readyBlend = 0
  ) => {
    const orbScale = 0.84 + breath * 0.28; // 0.84 -> 1.12 calm circular expansion
    const innerRingScale = 0.86 + breath * 0.36 + holdShimmer * 0.015; // 0.86 -> 1.22
    const outerRingScale = 0.88 + breath * 0.44 + holdShimmer * 0.02; // 0.88 -> 1.32

    const innerRingOpacity = sky.haloInnerOpacityBase * (0.86 + breath * 0.32);
    const outerRingOpacity = sky.haloOuterOpacityBase * (0.82 + breath * 0.42);
    const strokeOpacity = mode === 'pause' ? 0.9 : 0.48 + breath * 0.32;

    if (skyBreathGlowRef.current) {
      skyBreathGlowRef.current.style.opacity = (0.34 + breath * 0.44).toFixed(3);
      skyBreathGlowRef.current.style.transform = `translate3d(0, 0, 0) scale(${(
        0.96 +
        breath * 0.1
      ).toFixed(4)})`;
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
    if (orbGroupRef.current) {
      orbGroupRef.current.setAttribute('transform', `scale(${orbScale.toFixed(4)})`);
    }

    applyExpression(breath, mode, phaseProgress, readyBlend);
  };

  useEffect(() => {
    phaseRef.current = 'countdown';
    countdownRef.current = 3;
    phaseSecondRef.current = Math.round(INHALE_MS / 1000);
    cycleRef.current = 1;
    readyRef.current = false;
    readyStartRef.current = null;
    setBreathPhase('countdown');
    setCountdownNum(3);
    setPhaseSecond(Math.round(INHALE_MS / 1000));
    setCycleNumber(1);
    setIsReady(false);

    if (!isActive) {
      applyBreathVisuals(0.16, 'countdown', 0, 0, 0);
      return;
    }

    if (prefersReducedMotion) {
      applyBreathVisuals(0.5, 'countdown', 0, 0, 0);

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
          applyBreathVisuals(0.52, 'ready', 1, 0, 1);
          window.clearInterval(intervalId);
          return;
        }
        const activeElapsed = elapsed - COUNTDOWN_TOTAL_MS;
        const nextCycle = Math.min(TOTAL_CYCLES, Math.floor(activeElapsed / CYCLE_MS) + 1);
        const offset = activeElapsed % CYCLE_MS;
        const nextPhase: BreathPhase =
          offset < INHALE_MS ? 'inhale' : offset < INHALE_MS + PAUSE_MS ? 'pause' : 'exhale';
        const remainingMs =
          nextPhase === 'inhale'
            ? INHALE_MS - offset
            : nextPhase === 'pause'
              ? INHALE_MS + PAUSE_MS - offset
              : CYCLE_MS - offset;
        const nextSecond = Math.max(1, Math.ceil(remainingMs / 1000));

        if (nextCycle !== cycleRef.current) {
          cycleRef.current = nextCycle;
          setCycleNumber(nextCycle);
        }
        if (nextSecond !== phaseSecondRef.current) {
          phaseSecondRef.current = nextSecond;
          setPhaseSecond(nextSecond);
        }
        if (nextPhase !== phaseRef.current) {
          phaseRef.current = nextPhase;
          setBreathPhase(nextPhase);
          applyExpression(
            nextPhase === 'exhale' ? 0.3 : 0.7,
            nextPhase,
            nextPhase === 'exhale' ? 0.5 : 0,
            0
          );
        }
      }, 160);

      return () => window.clearInterval(intervalId);
    }

    let rafId = 0;
    const startedAt = performance.now();
    applyBreathVisuals(0.16, 'countdown', 0, 0, 0);

    const tick = (now: number) => {
      const elapsed = now - startedAt;

      if (elapsed < COUNTDOWN_TOTAL_MS) {
        const p = elapsed / COUNTDOWN_TOTAL_MS;
        const gatherBreath = 0.16 * (0.5 * (1 + Math.cos(Math.PI * p)));
        applyBreathVisuals(gatherBreath, 'countdown', p, 0, 0);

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
        let remainingMs: number;
        let holdShimmer = 0;

        if (offset < INHALE_MS) {
          nextPhase = 'inhale';
          phaseProgress = offset / INHALE_MS;
          remainingMs = INHALE_MS - offset;
          breathLevel = 0.5 * (1 - Math.cos(Math.PI * phaseProgress));
        } else if (offset < INHALE_MS + PAUSE_MS) {
          nextPhase = 'pause';
          phaseProgress = (offset - INHALE_MS) / PAUSE_MS;
          remainingMs = INHALE_MS + PAUSE_MS - offset;
          breathLevel = 1;
          holdShimmer = Math.sin(phaseProgress * Math.PI);
        } else {
          nextPhase = 'exhale';
          phaseProgress = (offset - INHALE_MS - PAUSE_MS) / EXHALE_MS;
          remainingMs = CYCLE_MS - offset;
          breathLevel = 0.5 * (1 + Math.cos(Math.PI * phaseProgress));
        }

        const nextSecond = Math.max(1, Math.ceil(remainingMs / 1000));
        applyBreathVisuals(breathLevel, nextPhase, phaseProgress, holdShimmer, 0);

        if (nextCycle !== cycleRef.current) {
          cycleRef.current = nextCycle;
          setCycleNumber(nextCycle);
        }
        if (nextSecond !== phaseSecondRef.current) {
          phaseSecondRef.current = nextSecond;
          setPhaseSecond(nextSecond);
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
        const readyBlendRaw = Math.min(1, readyElapsed / 680);
        const readyBlend = 0.5 * (1 - Math.cos(Math.PI * readyBlendRaw));
        const settleProgress = Math.min(1, readyElapsed / 1800);
        const settleEase = 0.5 * (1 - Math.cos(Math.PI * settleProgress));
        const gentleBounce = 0.5 + 0.08 * Math.sin((readyElapsed / 3800) * Math.PI * 2);
        applyBreathVisuals(settleEase * gentleBounce, 'ready', 1, 0, readyBlend);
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
        {/* 1. Serene Top Cue (word-by-word entrance + staggered calm live countdown) */}
        <div className="w-full max-w-md text-center min-h-[112px] flex flex-col items-center justify-center shrink-0">
          <AnimatePresence mode="wait" initial={false}>
            {isReady ? (
              <motion.div
                key="breathing-ready"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: prefersReducedMotion ? 0.14 : 0.34, ease: SETTLE_EASE }}
                className="flex flex-col items-center"
              >
                <StaggeredCueWords
                  text="Sudah siap?"
                  color={sky.textPrimary}
                  className="text-[28px] sm:text-[34px] font-extrabold tracking-[-0.025em] leading-[1.18] text-balance"
                  wordDelayStep={0.12}
                  initialDelay={0.04}
                  reducedMotion={!!prefersReducedMotion}
                />
                <motion.p
                  initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 7 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: prefersReducedMotion ? 0.14 : 0.5,
                    delay: prefersReducedMotion ? 0 : 0.36,
                    ease: SETTLE_EASE,
                  }}
                  className="text-[14px] sm:text-[15.5px] font-medium leading-relaxed mt-3 max-w-sm"
                  style={{ color: sky.textSecondary }}
                >
                  Luangkan hati dan pikiranmu sejenak. Mari mulai rangkaian doa.
                </motion.p>
              </motion.div>
            ) : breathPhase === 'countdown' ? (
              <motion.div
                key="breathing-countdown"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -6 }}
                transition={{ duration: prefersReducedMotion ? 0.1 : 0.36, ease: CALM_EASE }}
                className="flex flex-col items-center"
                role="status"
                aria-live="polite"
              >
                <StaggeredCueWords
                  text="Bersiap perlahan"
                  color={sky.textPrimary}
                  className="text-[28px] sm:text-[34px] font-extrabold tracking-[-0.025em] leading-[1.16]"
                  wordDelayStep={0.12}
                  initialDelay={0.03}
                  reducedMotion={!!prefersReducedMotion}
                />
                <motion.div
                  initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: prefersReducedMotion ? 0.12 : 0.42,
                    delay: prefersReducedMotion ? 0 : 0.28,
                    ease: SETTLE_EASE,
                  }}
                  className="mt-2.5 flex items-center justify-center"
                >
                  <CalmCountdownNumber
                    value={countdownNum}
                    color={sky.textSecondary}
                    pillBg={sky.countdownPillBg}
                    pillShadow={sky.countdownPillShadow}
                    suffix=""
                    reducedMotion={!!prefersReducedMotion}
                  />
                </motion.div>
              </motion.div>
            ) : (
              <motion.div
                key={breathPhase}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -6 }}
                transition={{ duration: prefersReducedMotion ? 0.12 : 0.34, ease: CALM_EASE }}
                className="flex flex-col items-center"
                role="status"
                aria-live="polite"
              >
                <StaggeredCueWords
                  text={PHASE_COPY[breathPhase].title}
                  color={sky.textPrimary}
                  className="text-[28px] sm:text-[34px] font-extrabold tracking-[-0.025em] leading-[1.16] text-balance"
                  wordDelayStep={0.095}
                  initialDelay={0.02}
                  reducedMotion={!!prefersReducedMotion}
                />
                <motion.div
                  initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 7 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: prefersReducedMotion ? 0.12 : 0.42,
                    delay: prefersReducedMotion ? 0 : 0.34,
                    ease: SETTLE_EASE,
                  }}
                  className="mt-3"
                >
                  <CalmCountdownNumber
                    value={phaseSecond}
                    color={sky.textSecondary}
                    pillBg={sky.countdownPillBg}
                    pillShadow={sky.countdownPillShadow}
                    suffix="detik"
                    reducedMotion={!!prefersReducedMotion}
                  />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 2. Center Focal Stage — Clean Crisp Circular Orb inside 2-Layer Frosted Halo Rings */}
        <div className="flex-1 flex flex-col items-center justify-center w-full min-h-[268px] py-2">
          <div
            className="relative flex items-center justify-center w-[276px] h-[276px] sm:w-[316px] sm:h-[316px] pointer-events-none select-none"
            aria-hidden="true"
          >
            <svg
              viewBox="-220 -220 440 440"
              className="w-full h-full overflow-visible pointer-events-none"
              style={{
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
              }}
            >
              <defs>
                <linearGradient id={activeOrbGradId} x1="25%" y1="10%" x2="75%" y2="90%">
                  <stop offset="0%" stopColor={sky.orbGradTop} />
                  <stop offset="52%" stopColor={sky.orbGradMid} />
                  <stop offset="100%" stopColor={sky.orbGradBottom} />
                </linearGradient>
                <radialGradient id={activeOrbHighlightId} cx="38%" cy="32%" r="60%">
                  <stop offset="0%" stopColor={sky.orbHighlightColor} stopOpacity="1" />
                  <stop offset="100%" stopColor={sky.orbHighlightColor} stopOpacity="0" />
                </radialGradient>
              </defs>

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
                opacity="0.48"
                transform="scale(0.86)"
              />

              {/* Crisp luminous smooth circular orb character (zero blur) */}
              <g ref={orbGroupRef} transform="scale(0.84)">
                <circle cx="0" cy="0" r="108" fill={`url(#${activeOrbGradId})`} />
                <circle cx="0" cy="0" r="108" fill={`url(#${activeOrbHighlightId})`} />
                <circle
                  cx="0"
                  cy="0"
                  r="107.4"
                  fill="none"
                  stroke={sky.orbRimStroke}
                  strokeWidth="1.2"
                />

                {/* Expressive Face centered cleanly inside orb: closed smile -> rounded "O" exhale -> cheerful ^ ^ ready */}
                <g transform="translate(-100, -96)">
                  <g ref={faceGroupRef}>
                    {/* Soft rosy cheeks visible only during cheerful "Sudah siap?" expression */}
                    <ellipse
                      ref={cheekLeftRef}
                      cx="63"
                      cy="99"
                      rx="11"
                      ry="6.5"
                      fill={sky.cheekColor}
                      opacity="0"
                    />
                    <ellipse
                      ref={cheekRightRef}
                      cx="137"
                      cy="99"
                      rx="11"
                      ry="6.5"
                      fill={sky.cheekColor}
                      opacity="0"
                    />

                    <g
                      stroke="#FFFFFF"
                      strokeWidth="5.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                      opacity="0.97"
                    >
                      <path ref={leftEyePathRef} d="M 68 82.8 Q 78 90.5 88 82.8" />
                      <path ref={rightEyePathRef} d="M 112 82.8 Q 122 90.5 132 82.8" />
                      <path
                        ref={mouthPathRef}
                        d="M 89.5 106.2 C 95.5 112.4, 104.5 112.4, 110.5 106.2"
                      />
                    </g>

                    {/* Rounded "O" exhale blowing mouth */}
                    <ellipse
                      ref={exhaleMouthRef}
                      cx="100"
                      cy="108"
                      rx="7"
                      ry="9"
                      fill="rgba(255, 255, 255, 0.16)"
                      stroke="#FFFFFF"
                      strokeWidth="4.6"
                      opacity="0"
                    />
                  </g>
                </g>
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
                className="w-full max-w-xs h-[54px] px-8 rounded-full font-extrabold text-[14.5px] tracking-wide flex items-center justify-center transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap"
                style={{
                  background: uiTokens.buttonGradient,
                  color: uiTokens.buttonTextColor,
                  boxShadow: uiTokens.buttonShadow,
                }}
              >
                <span>Mulai berdoa</span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </>
  );
};
