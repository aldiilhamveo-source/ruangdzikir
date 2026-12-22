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
import { useDemandingMonitor, usePerformanceConfig } from '../../performance';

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
}) => {
  const perfConfig = usePerformanceConfig();
  const pillBlur =
    perfConfig.blurMode === 'full'
      ? 'blur(14px) saturate(140%)'
      : perfConfig.blurMode === 'reduced'
      ? 'blur(8px) saturate(130%)'
      : undefined;

  return (
  <div
    className={`inline-flex items-baseline justify-center gap-1.5 rounded-full px-4 py-1.5 text-[15.5px] sm:text-[16.5px] font-semibold tracking-wide tabular-nums ${
      suffix ? 'min-w-[88px]' : 'min-w-[54px]'
    }`}
    style={{
      color,
      background: pillBg,
      boxShadow: pillShadow,
      ...(pillBlur ? { backdropFilter: pillBlur, WebkitBackdropFilter: pillBlur } : {}),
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
};

function rgbaCss(rgb: RGB, alpha: number): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
}

/**
 * Mathematically smooth 5-lobe fluffy cloud silhouette (centered near 0,0; ~196x172)
 * modeled directly after the luminous puffy cloud character with soft rounded domes.
 */
const BREATHE_CLOUD_PATH =
  'M -59.8 -39.0 ' +
  'A 54 54 0 0 1 45.3 -50.9 ' +
  'A 45 45 0 0 1 69.7 33.4 ' +
  'A 40 40 0 0 1 5.6 69.7 ' +
  'A 42 42 0 0 1 -67.2 50.0 ' +
  'A 45 45 0 0 1 -59.8 -39.0 Z';

/**
 * Right cartoon arm + 4-fingered open hand (local origin = right shoulder pivot).
 * Left arm mirrors horizontally with scale(-1, 1) around the left shoulder pivot.
 * Open shoulder on stroke path lets the arm blend seamlessly out of the fluffy cloud.
 */
const RIGHT_ARM_STROKE_PATH =
  'M -4 -12 ' +
  'C 12 -4, 26 4, 37 10 ' +
  'C 45 8, 53 10, 52 15 ' +
  'C 51 18, 46 19, 43 19 ' +
  'C 51 22, 57 26, 54 31 ' +
  'C 51 35, 44 31, 39 27 ' +
  'C 46 32, 51 36, 47 40 ' +
  'C 44 43, 38 38, 34 33 ' +
  'C 39 38, 42 42, 38 45 ' +
  'C 34 48, 28 41, 24 34 ' +
  'C 15 28, 3 21, -12 14';

const RIGHT_ARM_FILL_PATH = `${RIGHT_ARM_STROKE_PATH} C -10 5, -8 -4, -4 -12 Z`;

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
  cloudGlowOuter: string;
  cloudShadowColor: string;
  faceInk: string;
  faceInkSoft: string;
  faceRimStroke: string;
  handFill: string;
  handStroke: string;
  handHaloStroke: string;
  exhaleDashColor: string;
  exhaleMistColor: string;
  waveAccentColor: string;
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
    const crown = boostSaturation(moodPalette.crown, isDarkMode ? 1.1 : 1.18);
    const mid = boostSaturation(moodPalette.mid, isDarkMode ? 1.08 : 1.14);
    const lower = moodPalette.lower;

    const white: RGB = [255, 255, 255];
    const deepNight: RGB = [12, 14, 26];

    // Dreamy luminous mood sky with enough pastel depth for the glowing white cloud & white hands to pop cleanly
    const skyTop = isDarkMode
      ? lerpRgb(deepNight, mid, 0.36)
      : lerpRgb(white, crown, 0.48);
    const skyMid = isDarkMode
      ? lerpRgb(deepNight, crown, 0.28)
      : lerpRgb(white, mid, 0.38);
    const skyBottom = isDarkMode
      ? lerpRgb(deepNight, lower, 0.4)
      : lerpRgb(white, lower, 0.24);

    const skyGradient = `linear-gradient(180deg, ${rgbaCss(skyTop, 1)} 0%, ${rgbaCss(
      skyMid,
      1
    )} 52%, ${rgbaCss(skyBottom, 1)} 100%)`;

    const skyBreathGlow = gaussianCloud(
      isDarkMode ? lerpRgb(crown, white, 0.16) : lerpRgb(white, crown, 0.24),
      isDarkMode ? 0.3 : 0.38,
      '50%',
      '50%',
      '48%',
      '42%'
    );

    // Minimalist upward-drifting sky clouds harmonized gently with the sky palette
    const cloudTop = isDarkMode
      ? lerpRgb(mid, white, 0.18)
      : lerpRgb(white, lower, 0.12);
    const cloudBottom = isDarkMode
      ? lerpRgb(deepNight, mid, 0.22)
      : lerpRgb(white, crown, 0.16);

    const cloudAltTop = isDarkMode
      ? lerpRgb(crown, white, 0.12)
      : lerpRgb(white, mid, 0.1);
    const cloudAltBottom = isDarkMode
      ? lerpRgb(deepNight, lower, 0.18)
      : lerpRgb(white, crown, 0.22);

    // 2-layer concentric frosted halo rings
    const haloOuterRgb = isDarkMode
      ? lerpRgb(crown, white, 0.2)
      : lerpRgb(white, crown, 0.26);
    const haloInnerRgb = isDarkMode
      ? lerpRgb(crown, white, 0.38)
      : lerpRgb(white, lower, 0.18);
    const haloHighlightRgb = isDarkMode
      ? lerpRgb(crown, white, 0.56)
      : white;

    // Luminous pearlescent puffy cloud character gradient (snowy bright top -> soft mood-tinted lower belly)
    const cloudBodyTop = isDarkMode ? lerpRgb(white, lower, 0.08) : white;
    const cloudBodyMid = isDarkMode
      ? lerpRgb(white, crown, 0.28)
      : lerpRgb(white, lower, 0.32);
    const cloudBodyBottom = isDarkMode
      ? lerpRgb(crown, mid, 0.52)
      : lerpRgb(white, mid, 0.58);
    const orbPearl = white;

    // Rich carved-sky eye & mouth tone inside the luminous fluffy cloud
    const faceInkRgb = isDarkMode
      ? lerpRgb(deepNight, mid, 0.44)
      : boostSaturation(lerpRgb(crown, mid, 0.12), 1.15);

    const handFillRgb = isDarkMode
      ? lerpRgb(white, crown, 0.34)
      : lerpRgb(white, mid, 0.4);

    // Delicate glowing pinpoint dot star (crisp tiny white dot + whisper-soft halo)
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
      ? 'rgba(255, 166, 194, 0.52)'
      : 'rgba(255, 148, 178, 0.46)';

    // High-legibility calm ink contrast tuned specifically to the dreamy sky backdrop
    const textPrimary = isDarkMode
      ? 'rgba(255, 255, 255, 0.96)'
      : 'rgba(20, 27, 44, 0.94)';
    const textSecondary = isDarkMode
      ? 'rgba(232, 238, 252, 0.8)'
      : 'rgba(28, 38, 60, 0.78)';
    const textMuted = isDarkMode
      ? 'rgba(218, 226, 245, 0.64)'
      : 'rgba(34, 46, 70, 0.64)';

    return {
      skyGradient,
      skyBreathGlow,
      cloudTopColor: rgbaCss(cloudTop, isDarkMode ? 0.2 : 0.64),
      cloudBottomColor: rgbaCss(cloudBottom, isDarkMode ? 0.02 : 0.18),
      cloudAltTopColor: rgbaCss(cloudAltTop, isDarkMode ? 0.16 : 0.52),
      cloudAltBottomColor: rgbaCss(cloudAltBottom, isDarkMode ? 0.01 : 0.12),
      starDotGradient,
      haloOuterFill: rgbaCss(haloOuterRgb, 1),
      haloOuterOpacityBase: isDarkMode ? 0.14 : 0.22,
      haloInnerFill: rgbaCss(haloInnerRgb, 1),
      haloInnerOpacityBase: isDarkMode ? 0.2 : 0.34,
      haloHighlightRing: rgbaCss(haloHighlightRgb, isDarkMode ? 0.2 : 0.42),
      orbGradTop: rgbaCss(cloudBodyTop, 1),
      orbGradMid: rgbaCss(cloudBodyMid, 1),
      orbGradBottom: rgbaCss(cloudBodyBottom, 1),
      orbHighlightColor: rgbaCss(orbPearl, isDarkMode ? 0.52 : 0.88),
      orbRimStroke: rgbaCss(white, isDarkMode ? 0.42 : 0.85),
      cloudGlowOuter: rgbaCss(white, isDarkMode ? 0.16 : 0.48),
      cloudShadowColor: rgbaCss(isDarkMode ? deepNight : crown, isDarkMode ? 0.34 : 0.22),
      faceInk: rgbaCss(faceInkRgb, 0.96),
      faceInkSoft: rgbaCss(faceInkRgb, 0.2),
      faceRimStroke: rgbaCss(white, isDarkMode ? 0.45 : 0.82),
      handFill: rgbaCss(handFillRgb, isDarkMode ? 0.24 : 0.5),
      handStroke: rgbaCss(white, isDarkMode ? 0.94 : 0.98),
      handHaloStroke: rgbaCss(isDarkMode ? crown : faceInkRgb, isDarkMode ? 0.22 : 0.2),
      exhaleDashColor: rgbaCss(isDarkMode ? lerpRgb(white, crown, 0.26) : faceInkRgb, 0.82),
      exhaleMistColor: rgbaCss(isDarkMode ? lerpRgb(white, crown, 0.22) : lerpRgb(crown, mid, 0.25), isDarkMode ? 0.42 : 0.34),
      waveAccentColor: rgbaCss(white, isDarkMode ? 0.86 : 0.94),
      cheekColor,
      textPrimary,
      textSecondary,
      textMuted,
      countdownPillBg: isDarkMode
        ? `rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.18)`
        : 'rgba(255, 255, 255, 0.52)',
      countdownPillShadow: isDarkMode
        ? '0 6px 20px -8px rgba(0, 0, 0, 0.34)'
        : `0 6px 18px -6px ${rgbaCss(crown, 0.2)}`,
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

const RandomGlowingStarDots: React.FC<{ sky: SkyOrbTheme; count: number }> = ({ sky, count }) => {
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

  if (count <= 0) return null;
  const visibleStars = stars.slice(0, count);

  return (
    <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
      {visibleStars.map((star, idx) => (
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
  const perfConfig = usePerformanceConfig();
  const cloudGradA = useId();
  const cloudGradB = useId();
  const skyCloudCount = perfConfig.breathingSkyCloudCount;
  const starCount = perfConfig.breathingStarCount;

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
          willChange: perfConfig.enableBreathingContinuousRaf ? 'opacity, transform' : 'auto',
        }}
      />

      {/* Minimalist pastel sky clouds (4 on HIGH, 2 on MEDIUM, 0 on LOW/MINIMAL) */}
      {skyCloudCount > 0 && (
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

          {skyCloudCount >= 4 && (
            <>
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
            </>
          )}
        </svg>
      )}

      {/* Randomly appearing & softly twinkling glowing circular dot stars (8 HIGH, 4 MED, 0 LOW/MIN) */}
      <RandomGlowingStarDots sky={sky} count={starCount} />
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
  const osReducedMotion = useReducedMotion();
  const perfConfig = usePerformanceConfig();
  const prefersReducedMotion = Boolean(osReducedMotion || perfConfig.reducedMotion || perfConfig.tier === 'minimal');
  const introOrbGradId = useId();
  const introOrbHighlightId = useId();
  const introHandFadeGradId = useId();
  const introHandFadeMaskId = useId();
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

        {/* 2. Center Focal Anchor — Luminous Fluffy Cloud Character with Expressive Hands */}
        <div className="flex-1 flex flex-col items-center justify-center w-full min-h-[260px] py-2">
          <div
            className="relative flex items-center justify-center w-[288px] h-[288px] sm:w-[330px] sm:h-[330px] pointer-events-none select-none"
            aria-hidden="true"
          >
            {/* Clean 2-layer frosted concentric halo rings + luminous puffy cloud character */}
            <svg
              viewBox="-220 -220 440 440"
              className="w-full h-full overflow-visible pointer-events-none rh-mood-blob-breath"
            >
              <defs>
                <linearGradient id={introOrbGradId} x1="20%" y1="8%" x2="72%" y2="96%">
                  <stop offset="0%" stopColor={sky.orbGradTop} />
                  <stop offset="56%" stopColor={sky.orbGradMid} />
                  <stop offset="100%" stopColor={sky.orbGradBottom} />
                </linearGradient>
                <radialGradient id={introOrbHighlightId} cx="36%" cy="26%" r="58%">
                  <stop offset="0%" stopColor={sky.orbHighlightColor} stopOpacity="1" />
                  <stop offset="100%" stopColor={sky.orbHighlightColor} stopOpacity="0" />
                </radialGradient>
                <linearGradient
                  id={introHandFadeGradId}
                  gradientUnits="userSpaceOnUse"
                  x1="-10"
                  y1="0"
                  x2="32"
                  y2="20"
                >
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                  <stop offset="18%" stopColor="#FFFFFF" stopOpacity="0.08" />
                  <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.62" />
                  <stop offset="78%" stopColor="#FFFFFF" stopOpacity="0.94" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
                </linearGradient>
                <mask
                  id={introHandFadeMaskId}
                  maskUnits="userSpaceOnUse"
                  x="-26"
                  y="-30"
                  width="110"
                  height="100"
                >
                  <rect x="-26" y="-30" width="110" height="100" fill={`url(#${introHandFadeGradId})`} />
                </mask>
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

              {/* Luminous 5-lobe fluffy cloud character + relaxed Image-1 cartoon hands */}
              <g transform="scale(0.96)">
                {/* Soft ambient depth shadow beneath cloud */}
                <g transform="translate(5, 11) scale(1.01)">
                  <path d={BREATHE_CLOUD_PATH} fill={sky.cloudShadowColor} opacity="0.34" />
                </g>

                {/* Pearlescent soft outer glow layers (GPU crisp, zero filter flicker) */}
                <g transform="translate(5, 2)">
                  <path
                    d={BREATHE_CLOUD_PATH}
                    fill="none"
                    stroke={sky.cloudGlowOuter}
                    strokeWidth="16"
                    strokeLinejoin="round"
                    opacity="0.28"
                  />
                  <path
                    d={BREATHE_CLOUD_PATH}
                    fill="none"
                    stroke={sky.cloudGlowOuter}
                    strokeWidth="7"
                    strokeLinejoin="round"
                    opacity="0.46"
                  />
                  {/* Fluffy cloud body */}
                  <path d={BREATHE_CLOUD_PATH} fill={`url(#${introOrbGradId})`} />
                  <path d={BREATHE_CLOUD_PATH} fill={`url(#${introOrbHighlightId})`} />
                  <path
                    d={BREATHE_CLOUD_PATH}
                    fill="none"
                    stroke={sky.orbRimStroke}
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                </g>

                {/* Left cartoon arm & open hand with smooth transparent shoulder fade */}
                <g transform="translate(-74, 16) rotate(-4)">
                  <g transform="scale(-1, 1)">
                    <g mask={`url(#${introHandFadeMaskId})`}>
                      <path d={RIGHT_ARM_FILL_PATH} fill={sky.handFill} />
                      <path
                        d={RIGHT_ARM_STROKE_PATH}
                        fill="none"
                        stroke={sky.handHaloStroke}
                        strokeWidth="7.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d={RIGHT_ARM_STROKE_PATH}
                        fill="none"
                        stroke={sky.handStroke}
                        strokeWidth="4.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  </g>
                </g>

                {/* Right cartoon arm & open hand with smooth transparent shoulder fade */}
                <g transform="translate(74, 16) rotate(4)">
                  <g mask={`url(#${introHandFadeMaskId})`}>
                    <path d={RIGHT_ARM_FILL_PATH} fill={sky.handFill} />
                    <path
                      d={RIGHT_ARM_STROKE_PATH}
                      fill="none"
                      stroke={sky.handHaloStroke}
                      strokeWidth="7.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d={RIGHT_ARM_STROKE_PATH}
                      fill="none"
                      stroke={sky.handStroke}
                      strokeWidth="4.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                </g>

                {/* Image-2 signature tall vertical pill eyes + gentle smile mouth */}
                <g transform="translate(0, -2)">
                  <rect
                    x="-29"
                    y="-22"
                    width="18"
                    height="34"
                    rx="9"
                    fill={sky.faceInk}
                    stroke={sky.faceRimStroke}
                    strokeWidth="2.1"
                  />
                  <rect
                    x="11"
                    y="-22"
                    width="18"
                    height="34"
                    rx="9"
                    fill={sky.faceInk}
                    stroke={sky.faceRimStroke}
                    strokeWidth="2.1"
                  />
                  <path
                    d="M -9 24 C -4 30, 4 30, 9 24"
                    fill="none"
                    stroke={sky.faceInk}
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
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
  const osReducedMotion = useReducedMotion();
  const perfConfig = usePerformanceConfig();
  useDemandingMonitor(isActive && perfConfig.enableBreathingContinuousRaf, 'ruang-hati-breathing');
  const prefersReducedMotion = Boolean(osReducedMotion || perfConfig.reducedMotion || !perfConfig.enableBreathingContinuousRaf);
  const useQuietTextMotion = Boolean(prefersReducedMotion || !perfConfig.enableStaggeredEntrances);
  const activeOrbGradId = useId();
  const activeOrbHighlightId = useId();
  const activeHandFadeGradId = useId();
  const activeHandFadeMaskId = useId();

  const [breathPhase, setBreathPhase] = useState<BreathPhase>('countdown');
  const [countdownNum, setCountdownNum] = useState<number>(3);
  const [phaseSecond, setPhaseSecond] = useState<number>(4);
  const [cycleNumber, setCycleNumber] = useState<number>(1);
  const [isReady, setIsReady] = useState<boolean>(false);

  // Direct GPU-composited refs for buttery 60/120fps breathing, hands, exhale puffs & facial morphing
  const skyBreathGlowRef = useRef<HTMLDivElement | null>(null);
  const haloOuterRef = useRef<SVGCircleElement | null>(null);
  const haloInnerRef = useRef<SVGCircleElement | null>(null);
  const haloStrokeRef = useRef<SVGCircleElement | null>(null);
  const orbGroupRef = useRef<SVGGElement | null>(null);
  const leftArmRef = useRef<SVGGElement | null>(null);
  const rightArmRef = useRef<SVGGElement | null>(null);
  const waveLinesRef = useRef<SVGGElement | null>(null);
  const faceGroupRef = useRef<SVGGElement | null>(null);
  const leftEyeRectRef = useRef<SVGRectElement | null>(null);
  const rightEyeRectRef = useRef<SVGRectElement | null>(null);
  const mouthPathRef = useRef<SVGPathElement | null>(null);
  const exhaleMouthRef = useRef<SVGEllipseElement | null>(null);
  const exhalePuffGroupRef = useRef<SVGGElement | null>(null);
  const puffDash1Ref = useRef<SVGPathElement | null>(null);
  const puffDash2Ref = useRef<SVGPathElement | null>(null);
  const puffDash3Ref = useRef<SVGPathElement | null>(null);
  const puffMist1Ref = useRef<SVGCircleElement | null>(null);
  const puffMist2Ref = useRef<SVGCircleElement | null>(null);
  const puffMist3Ref = useRef<SVGCircleElement | null>(null);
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

  const setPillEyes = (height: number, width: number, centerY: number) => {
    const h = Math.max(4.5, height);
    const w = Math.max(15, width);
    const rx = Math.min(w * 0.5, h * 0.5);
    const y = centerY - h * 0.5;
    const leftX = -20 - w * 0.5;
    const rightX = 20 - w * 0.5;

    if (leftEyeRectRef.current) {
      leftEyeRectRef.current.setAttribute('x', leftX.toFixed(2));
      leftEyeRectRef.current.setAttribute('y', y.toFixed(2));
      leftEyeRectRef.current.setAttribute('width', w.toFixed(2));
      leftEyeRectRef.current.setAttribute('height', h.toFixed(2));
      leftEyeRectRef.current.setAttribute('rx', rx.toFixed(2));
    }
    if (rightEyeRectRef.current) {
      rightEyeRectRef.current.setAttribute('x', rightX.toFixed(2));
      rightEyeRectRef.current.setAttribute('y', y.toFixed(2));
      rightEyeRectRef.current.setAttribute('width', w.toFixed(2));
      rightEyeRectRef.current.setAttribute('height', h.toFixed(2));
      rightEyeRectRef.current.setAttribute('rx', rx.toFixed(2));
    }
  };

  const hideExhalePuffs = () => {
    if (exhalePuffGroupRef.current) {
      exhalePuffGroupRef.current.setAttribute('opacity', '0');
    }
  };

  const applyExpression = (
    breath: number,
    mode: BreathPhase | 'ready',
    phaseProgress = 0,
    readyBlend = 0,
    readyElapsedMs = 0
  ) => {
    if (mode === 'ready') {
      // Joyful friendly greeting ("Sudah siap?"): bright Image-2 pill eyes with gentle natural blink,
      // wide warm smile, soft rosy cheeks, and right hand raised waving side-to-side ("dada-dada menyapa")!
      const b = Math.max(0, Math.min(1, readyBlend));
      const waveOsc = Math.sin(readyElapsedMs * 0.0105);
      const faceY = -2.2 - Math.sin(b * Math.PI) * 2.2 - Math.abs(waveOsc) * 1.1 * b;

      if (faceGroupRef.current) {
        faceGroupRef.current.setAttribute('transform', `translate(0, ${faceY.toFixed(2)})`);
      }

      // Natural friendly blink every ~3.4 seconds
      const blinkMod = readyElapsedMs % 3400;
      let blinkFactor = 0;
      if (readyElapsedMs > 900 && blinkMod > 3220) {
        const blinkT = (blinkMod - 3220) / 180;
        blinkFactor = Math.sin(blinkT * Math.PI);
      }
      const eyeHeight = (33 - blinkFactor * 27.5) * b + 28 * (1 - b);
      const eyeWidth = 18 + blinkFactor * 2.2;
      setPillEyes(eyeHeight, eyeWidth, -5.5);

      // Warm cheerful smile
      if (mouthPathRef.current) {
        const lx = -9 - b * 5.5;
        const rx = 9 + b * 5.5;
        const endY = 23.5 - b * 2.5;
        const dipY = 29 + b * 10.5;
        mouthPathRef.current.setAttribute('opacity', '0.98');
        mouthPathRef.current.setAttribute(
          'd',
          `M ${lx.toFixed(1)} ${endY.toFixed(1)} C -5.5 ${dipY.toFixed(1)}, 5.5 ${dipY.toFixed(
            1
          )}, ${rx.toFixed(1)} ${endY.toFixed(1)}`
        );
      }

      if (exhaleMouthRef.current) {
        exhaleMouthRef.current.setAttribute('opacity', '0');
      }
      hideExhalePuffs();

      // Soft warm cheerful rosy cheeks
      if (cheekLeftRef.current) {
        cheekLeftRef.current.setAttribute('opacity', (b * 0.92).toFixed(3));
      }
      if (cheekRightRef.current) {
        cheekRightRef.current.setAttribute('opacity', (b * 0.92).toFixed(3));
      }

      // Friendly "dada-dada" waving right hand + gentle welcoming left hand
      const rightWaveAngle = 4 * (1 - b) + (-76 + waveOsc * 18.5) * b;
      const leftRestAngle = -4 * (1 - b) + (12 + Math.sin(readyElapsedMs * 0.0036) * 4.5) * b;

      if (rightArmRef.current) {
        rightArmRef.current.setAttribute('transform', `rotate(${rightWaveAngle.toFixed(2)})`);
      }
      if (leftArmRef.current) {
        leftArmRef.current.setAttribute('transform', `rotate(${leftRestAngle.toFixed(2)})`);
      }
      if (waveLinesRef.current) {
        const waveLineAlpha = b * (0.52 + 0.42 * (0.5 + 0.5 * Math.cos(readyElapsedMs * 0.021)));
        waveLinesRef.current.setAttribute('opacity', waveLineAlpha.toFixed(3));
      }
      return;
    }

    // Hide ready wave accents & rosy cheeks during calm breathing phases
    if (cheekLeftRef.current) cheekLeftRef.current.setAttribute('opacity', '0');
    if (cheekRightRef.current) cheekRightRef.current.setAttribute('opacity', '0');
    if (waveLinesRef.current) waveLinesRef.current.setAttribute('opacity', '0');

    const faceY = 1.5 - breath * 3.8;
    const faceX = mode === 'exhale' ? -Math.sin(Math.min(1, Math.max(0, phaseProgress)) * Math.PI) * 2.5 : 0;
    if (faceGroupRef.current) {
      faceGroupRef.current.setAttribute(
        'transform',
        `translate(${faceX.toFixed(2)}, ${faceY.toFixed(2)})`
      );
    }

    // Smooth expressive arms following the breath rhythm
    if (mode === 'inhale') {
      const rightAngle = 6 - breath * 27; // +6deg -> -21deg gently opening/lifting
      const leftAngle = -rightAngle;
      if (rightArmRef.current) rightArmRef.current.setAttribute('transform', `rotate(${rightAngle.toFixed(2)})`);
      if (leftArmRef.current) leftArmRef.current.setAttribute('transform', `rotate(${leftAngle.toFixed(2)})`);
    } else if (mode === 'pause') {
      const floatShift = Math.sin(phaseProgress * Math.PI) * 3;
      const rightAngle = -21 - floatShift;
      const leftAngle = -rightAngle;
      if (rightArmRef.current) rightArmRef.current.setAttribute('transform', `rotate(${rightAngle.toFixed(2)})`);
      if (leftArmRef.current) leftArmRef.current.setAttribute('transform', `rotate(${leftAngle.toFixed(2)})`);
    } else if (mode === 'exhale') {
      // Gently relax shoulders & arms downward as tension releases
      const rightAngle = -21 + (1 - breath) * 30; // -21deg -> +9deg
      const leftAngle = -rightAngle;
      if (rightArmRef.current) rightArmRef.current.setAttribute('transform', `rotate(${rightAngle.toFixed(2)})`);
      if (leftArmRef.current) leftArmRef.current.setAttribute('transform', `rotate(${leftAngle.toFixed(2)})`);
    } else {
      const rightAngle = 4 + (1 - breath) * 2;
      if (rightArmRef.current) rightArmRef.current.setAttribute('transform', `rotate(${rightAngle.toFixed(2)})`);
      if (leftArmRef.current) leftArmRef.current.setAttribute('transform', `rotate(${(-rightAngle).toFixed(2)})`);
    }

    // Pill eyes respond gently to each phase (open -> peaceful half-rest -> soft relaxed exhale)
    if (mode === 'inhale') {
      setPillEyes(31 + breath * 6, 18, -5.5 - breath * 1.2);
    } else if (mode === 'pause') {
      const restClose = Math.sin(Math.min(1, phaseProgress) * Math.PI * 0.5);
      setPillEyes(37 - restClose * 17, 18 + restClose * 1, -6.5 + restClose * 1.5);
    } else if (mode === 'exhale') {
      const relaxBell = Math.pow(Math.sin(Math.min(1, Math.max(0, phaseProgress)) * Math.PI), 0.5);
      const eyeH = 20 - relaxBell * 12.2; // softly closes to cozy 7.8px relaxed pill
      const eyeW = 19 + relaxBell * 1.6;
      setPillEyes(eyeH, eyeW, -4.5 + relaxBell * 1.8);
    } else {
      setPillEyes(33, 18, -5.5);
    }

    // Exhale: cute rounded "o" mouth + soft animated breath puff streaks & mist wisps
    if (mode === 'exhale') {
      const clampedP = Math.min(1, Math.max(0, phaseProgress));
      const oShape = Math.sin(clampedP * Math.PI);
      const oOpen = Math.pow(oShape, 0.52);
      const rx = 2.4 + oOpen * 4.4; // 2.4 -> 6.8
      const ry = 3.0 + oOpen * 5.2; // 3.0 -> 8.2

      const smileOpacity = Math.max(0, 1 - oOpen * 2.4);
      const oOpacity = Math.min(0.98, oOpen * 1.7);

      if (mouthPathRef.current) {
        mouthPathRef.current.setAttribute('opacity', smileOpacity.toFixed(3));
        mouthPathRef.current.setAttribute('d', 'M -8 24 C -3.5 28, 3.5 28, 8 24');
      }
      if (exhaleMouthRef.current) {
        exhaleMouthRef.current.setAttribute('cx', (-2.5 * oOpen).toFixed(2));
        exhaleMouthRef.current.setAttribute('cy', (24.5 + oOpen * 1.2).toFixed(2));
        exhaleMouthRef.current.setAttribute('rx', rx.toFixed(2));
        exhaleMouthRef.current.setAttribute('ry', ry.toFixed(2));
        exhaleMouthRef.current.setAttribute('opacity', oOpacity.toFixed(3));
      }

      // Soft exhale breath puff waves ("efek hembusan halus"): 2 gentle continuous waves over 6s exhale
      if (exhalePuffGroupRef.current) {
        exhalePuffGroupRef.current.setAttribute('opacity', Math.min(1, oOpen * 1.35).toFixed(3));
      }
      const waveA = (clampedP * 2.2) % 1;
      const waveB = (clampedP * 2.2 + 0.5) % 1;
      const puffFlow = Math.sin(waveA * Math.PI);

      // 3 soft fanned breath-puff strokes (inspired by Image 1) gently pulsing outward
      const dashShift = 2 + waveA * 18;
      const dashAlpha = Math.sin(waveA * Math.PI) * oOpen * 0.92;
      if (puffDash1Ref.current) {
        puffDash1Ref.current.setAttribute(
          'transform',
          `translate(${(-dashShift * 0.85).toFixed(2)}, ${(-dashShift * 0.36).toFixed(2)})`
        );
        puffDash1Ref.current.setAttribute('opacity', dashAlpha.toFixed(3));
      }
      if (puffDash2Ref.current) {
        puffDash2Ref.current.setAttribute(
          'transform',
          `translate(${(-dashShift * 1.15).toFixed(2)}, 0)`
        );
        puffDash2Ref.current.setAttribute('opacity', (dashAlpha * 1.05).toFixed(3));
      }
      if (puffDash3Ref.current) {
        puffDash3Ref.current.setAttribute(
          'transform',
          `translate(${(-dashShift * 0.85).toFixed(2)}, ${(dashShift * 0.36).toFixed(2)})`
        );
        puffDash3Ref.current.setAttribute('opacity', dashAlpha.toFixed(3));
      }

      // 3 whisper-soft translucent mist puffs floating outward and dissolving gently
      const mist1X = -14 - waveA * 44;
      const mist1Y = -6 - waveA * 16;
      const mist1R = 3.2 + waveA * 5.2;
      const mist1A = puffFlow * (1 - waveA * 0.4) * oOpen * 0.65;
      if (puffMist1Ref.current) {
        puffMist1Ref.current.setAttribute('cx', mist1X.toFixed(2));
        puffMist1Ref.current.setAttribute('cy', mist1Y.toFixed(2));
        puffMist1Ref.current.setAttribute('r', mist1R.toFixed(2));
        puffMist1Ref.current.setAttribute('opacity', mist1A.toFixed(3));
      }

      const mist2X = -18 - waveB * 52;
      const mist2Y = 1 + Math.sin(waveB * Math.PI * 1.5) * 4;
      const mist2R = 3.8 + waveB * 6.4;
      const mist2A = Math.sin(waveB * Math.PI) * (1 - waveB * 0.35) * oOpen * 0.58;
      if (puffMist2Ref.current) {
        puffMist2Ref.current.setAttribute('cx', mist2X.toFixed(2));
        puffMist2Ref.current.setAttribute('cy', mist2Y.toFixed(2));
        puffMist2Ref.current.setAttribute('r', mist2R.toFixed(2));
        puffMist2Ref.current.setAttribute('opacity', mist2A.toFixed(3));
      }

      const mist3X = -12 - waveB * 40;
      const mist3Y = 7 + waveB * 14;
      const mist3R = 2.8 + waveB * 4.5;
      const mist3A = Math.sin(waveB * Math.PI) * (1 - waveB * 0.45) * oOpen * 0.52;
      if (puffMist3Ref.current) {
        puffMist3Ref.current.setAttribute('cx', mist3X.toFixed(2));
        puffMist3Ref.current.setAttribute('cy', mist3Y.toFixed(2));
        puffMist3Ref.current.setAttribute('r', mist3R.toFixed(2));
        puffMist3Ref.current.setAttribute('opacity', mist3A.toFixed(3));
      }
    } else {
      if (exhaleMouthRef.current) {
        exhaleMouthRef.current.setAttribute('opacity', '0');
      }
      hideExhalePuffs();

      if (mouthPathRef.current) {
        mouthPathRef.current.setAttribute('opacity', '0.97');
        if (mode === 'inhale') {
          const w = -9 + breath * 1.8;
          const r = 9 - breath * 1.8;
          const dip = 30.2 - breath * 2.2;
          mouthPathRef.current.setAttribute(
            'd',
            `M ${w.toFixed(1)} 24 C -4 ${dip.toFixed(1)}, 4 ${dip.toFixed(1)}, ${r.toFixed(1)} 24`
          );
        } else if (mode === 'pause') {
          mouthPathRef.current.setAttribute('d', 'M -7.5 24 C -3.5 27.6, 3.5 27.6, 7.5 24');
        } else {
          mouthPathRef.current.setAttribute('d', 'M -9.5 23.8 C -4.2 30.2, 4.2 30.2, 9.5 23.8');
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
    readyBlend = 0,
    readyElapsedMs = 0
  ) => {
    const orbScale = 0.84 + breath * 0.25; // 0.84 -> 1.09 calm puffy expansion (leaves generous room for waving hands)
    const innerRingScale = 0.86 + breath * 0.34 + holdShimmer * 0.015;
    const outerRingScale = 0.88 + breath * 0.42 + holdShimmer * 0.02;

    const innerRingOpacity = sky.haloInnerOpacityBase * (0.86 + breath * 0.32);
    const outerRingOpacity = sky.haloOuterOpacityBase * (0.82 + breath * 0.42);
    const strokeOpacity = mode === 'pause' ? 0.9 : 0.48 + breath * 0.32;

    const bodyTilt =
      mode === 'ready'
        ? Math.sin(readyElapsedMs * 0.0052) * -3.4 * Math.min(1, readyBlend)
        : 0;
    const bodyLiftY =
      mode === 'ready'
        ? -Math.abs(Math.sin(readyElapsedMs * 0.0052)) * 3.5 * Math.min(1, readyBlend)
        : 0;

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
      orbGroupRef.current.setAttribute(
        'transform',
        `translate(0, ${bodyLiftY.toFixed(2)}) rotate(${bodyTilt.toFixed(2)}) scale(${orbScale.toFixed(4)})`
      );
    }

    applyExpression(breath, mode, phaseProgress, readyBlend, readyElapsedMs);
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
        applyBreathVisuals(settleEase * gentleBounce, 'ready', 1, 0, readyBlend, readyElapsed);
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
                  reducedMotion={useQuietTextMotion}
                />
                <motion.p
                  initial={{ opacity: 0, y: useQuietTextMotion ? 0 : 7 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: useQuietTextMotion ? 0.14 : 0.5,
                    delay: useQuietTextMotion ? 0 : 0.36,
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
                exit={{ opacity: 0, y: useQuietTextMotion ? 0 : -6 }}
                transition={{ duration: useQuietTextMotion ? 0.1 : 0.36, ease: CALM_EASE }}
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
                  reducedMotion={useQuietTextMotion}
                />
                <motion.div
                  initial={{ opacity: 0, y: useQuietTextMotion ? 0 : 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: useQuietTextMotion ? 0.12 : 0.42,
                    delay: useQuietTextMotion ? 0 : 0.28,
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
                    reducedMotion={useQuietTextMotion}
                  />
                </motion.div>
              </motion.div>
            ) : (
              <motion.div
                key={breathPhase}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: useQuietTextMotion ? 0 : -6 }}
                transition={{ duration: useQuietTextMotion ? 0.12 : 0.34, ease: CALM_EASE }}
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
                  reducedMotion={useQuietTextMotion}
                />
                <motion.div
                  initial={{ opacity: 0, y: useQuietTextMotion ? 0 : 7 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: useQuietTextMotion ? 0.12 : 0.42,
                    delay: useQuietTextMotion ? 0 : 0.34,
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
                    reducedMotion={useQuietTextMotion}
                  />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 2. Center Focal Stage — Luminous Fluffy Cloud Character with Hands, Soft Exhale Puff & Friendly Wave */}
        <div className="flex-1 flex flex-col items-center justify-center w-full min-h-[268px] py-2">
          <div
            className="relative flex items-center justify-center w-[288px] h-[288px] sm:w-[330px] sm:h-[330px] pointer-events-none select-none"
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
                <linearGradient id={activeOrbGradId} x1="20%" y1="8%" x2="72%" y2="96%">
                  <stop offset="0%" stopColor={sky.orbGradTop} />
                  <stop offset="56%" stopColor={sky.orbGradMid} />
                  <stop offset="100%" stopColor={sky.orbGradBottom} />
                </linearGradient>
                <radialGradient id={activeOrbHighlightId} cx="36%" cy="26%" r="58%">
                  <stop offset="0%" stopColor={sky.orbHighlightColor} stopOpacity="1" />
                  <stop offset="100%" stopColor={sky.orbHighlightColor} stopOpacity="0" />
                </radialGradient>
                <linearGradient
                  id={activeHandFadeGradId}
                  gradientUnits="userSpaceOnUse"
                  x1="-10"
                  y1="0"
                  x2="32"
                  y2="20"
                >
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                  <stop offset="18%" stopColor="#FFFFFF" stopOpacity="0.08" />
                  <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.62" />
                  <stop offset="78%" stopColor="#FFFFFF" stopOpacity="0.94" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
                </linearGradient>
                <mask
                  id={activeHandFadeMaskId}
                  maskUnits="userSpaceOnUse"
                  x="-26"
                  y="-30"
                  width="110"
                  height="100"
                >
                  <rect x="-26" y="-30" width="110" height="100" fill={`url(#${activeHandFadeGradId})`} />
                </mask>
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

              {/* Luminous 5-lobe fluffy cloud character + Image-1 cartoon hands + Image-2 pill eyes + mouth + exhale puffs */}
              <g ref={orbGroupRef} transform="scale(0.84)">
                {/* Soft ambient depth shadow beneath cloud */}
                <g transform="translate(5, 11) scale(1.01)">
                  <path d={BREATHE_CLOUD_PATH} fill={sky.cloudShadowColor} opacity="0.34" />
                </g>

                {/* Pearlescent fluffy cloud body */}
                <g transform="translate(5, 2)">
                  <path
                    d={BREATHE_CLOUD_PATH}
                    fill="none"
                    stroke={sky.cloudGlowOuter}
                    strokeWidth="16"
                    strokeLinejoin="round"
                    opacity="0.28"
                  />
                  <path
                    d={BREATHE_CLOUD_PATH}
                    fill="none"
                    stroke={sky.cloudGlowOuter}
                    strokeWidth="7"
                    strokeLinejoin="round"
                    opacity="0.46"
                  />
                  <path d={BREATHE_CLOUD_PATH} fill={`url(#${activeOrbGradId})`} />
                  <path d={BREATHE_CLOUD_PATH} fill={`url(#${activeOrbHighlightId})`} />
                  <path
                    d={BREATHE_CLOUD_PATH}
                    fill="none"
                    stroke={sky.orbRimStroke}
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                </g>

                {/* Left cartoon arm & 4-fingered open hand with smooth transparent shoulder fade */}
                <g transform="translate(-74, 16)">
                  <g ref={leftArmRef} transform="rotate(-4)">
                    <g transform="scale(-1, 1)">
                      <g mask={`url(#${activeHandFadeMaskId})`}>
                        <path d={RIGHT_ARM_FILL_PATH} fill={sky.handFill} />
                        <path
                          d={RIGHT_ARM_STROKE_PATH}
                          fill="none"
                          stroke={sky.handHaloStroke}
                          strokeWidth="7.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d={RIGHT_ARM_STROKE_PATH}
                          fill="none"
                          stroke={sky.handStroke}
                          strokeWidth="4.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </g>
                    </g>
                  </g>
                </g>

                {/* Right cartoon arm & 4-fingered open hand with smooth transparent shoulder fade + waving greeting accents */}
                <g transform="translate(74, 16)">
                  <g ref={rightArmRef} transform="rotate(4)">
                    <g mask={`url(#${activeHandFadeMaskId})`}>
                      <path d={RIGHT_ARM_FILL_PATH} fill={sky.handFill} />
                      <path
                        d={RIGHT_ARM_STROKE_PATH}
                        fill="none"
                        stroke={sky.handHaloStroke}
                        strokeWidth="7.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d={RIGHT_ARM_STROKE_PATH}
                        fill="none"
                        stroke={sky.handStroke}
                        strokeWidth="4.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                    {/* Delicate curved wave lines beside the hand during "Sudah siap?" greeting */}
                    <g
                      ref={waveLinesRef}
                      transform="translate(56, 22)"
                      fill="none"
                      stroke={sky.waveAccentColor}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      opacity="0"
                    >
                      <path d="M 5 -13 Q 14 0 8 14" />
                      <path d="M 14 -19 Q 25 0 17 20" opacity="0.72" />
                    </g>
                  </g>
                </g>

                {/* Expressive Image-2 Face: tall vertical pill eyes + cute mouth + rosy cheeks + soft exhale puffs */}
                <g ref={faceGroupRef}>
                  {/* Soft rosy cheeks visible only during cheerful "Sudah siap?" greeting */}
                  <ellipse
                    ref={cheekLeftRef}
                    cx="-44"
                    cy="14"
                    rx="11.5"
                    ry="6.8"
                    fill={sky.cheekColor}
                    opacity="0"
                  />
                  <ellipse
                    ref={cheekRightRef}
                    cx="44"
                    cy="14"
                    rx="11.5"
                    ry="6.8"
                    fill={sky.cheekColor}
                    opacity="0"
                  />

                  {/* Tall capsule pill eyes (Image 2 signature) */}
                  <rect
                    ref={leftEyeRectRef}
                    x="-29"
                    y="-22"
                    width="18"
                    height="33"
                    rx="9"
                    fill={sky.faceInk}
                    stroke={sky.faceRimStroke}
                    strokeWidth="2.1"
                  />
                  <rect
                    ref={rightEyeRectRef}
                    x="11"
                    y="-22"
                    width="18"
                    height="33"
                    rx="9"
                    fill={sky.faceInk}
                    stroke={sky.faceRimStroke}
                    strokeWidth="2.1"
                  />

                  {/* Cute expressive mouth (gentle smile -> wide joyful smile) */}
                  <path
                    ref={mouthPathRef}
                    d="M -9.5 23.8 C -4.2 30.2, 4.2 30.2, 9.5 23.8"
                    stroke={sky.faceInk}
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                    opacity="0.97"
                  />

                  {/* Rounded "o" exhale blowing mouth */}
                  <ellipse
                    ref={exhaleMouthRef}
                    cx="-2.5"
                    cy="25.5"
                    rx="5.5"
                    ry="6.8"
                    fill={sky.faceInkSoft}
                    stroke={sky.faceInk}
                    strokeWidth="4.0"
                    opacity="0"
                  />

                  {/* Soft exhale breath puff effect ("efek hembusan halus"): 3 fanned breath lines + 3 translucent mist wisps */}
                  <g ref={exhalePuffGroupRef} transform="translate(-16, 25)" opacity="0">
                    {/* Whisper-soft floating translucent breath mist puffs */}
                    <circle ref={puffMist1Ref} cx="-16" cy="-6" r="4" fill={sky.exhaleMistColor} opacity="0" />
                    <circle ref={puffMist2Ref} cx="-22" cy="1" r="5" fill={sky.exhaleMistColor} opacity="0" />
                    <circle ref={puffMist3Ref} cx="-14" cy="8" r="3.5" fill={sky.exhaleMistColor} opacity="0" />

                    {/* 3 delicate fanned breath-puff dashes inspired by Image 1 */}
                    <g
                      fill="none"
                      stroke={sky.exhaleDashColor}
                      strokeWidth="3.6"
                      strokeLinecap="round"
                    >
                      <path ref={puffDash1Ref} d="M 0 -5 L -11 -10" opacity="0" />
                      <path ref={puffDash2Ref} d="M -2 0 L -15 0" opacity="0" />
                      <path ref={puffDash3Ref} d="M 0 5 L -11 10" opacity="0" />
                    </g>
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
