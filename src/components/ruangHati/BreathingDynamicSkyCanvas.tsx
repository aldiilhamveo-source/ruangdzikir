import React, { useEffect, useMemo, useRef } from 'react';
import { EmotionId } from '../../data/ruangHatiContextEngine';
import {
  boostSaturation,
  getMoodCloudPalette,
  lerpRgb,
  RGB,
} from './RuangHatiMoodBlob';
import { usePerformanceConfig } from '../../performance';

export interface BreathingDynamicSkyCanvasProps {
  mood: EmotionId | null;
  isDarkMode: boolean;
  /** Mutable ref carrying normalized session progress 0..1 without triggering React re-renders */
  sessionProgressRef: React.MutableRefObject<number>;
  /** Mutable ref carrying normalized breath expansion 0..1 for subtle ambient sky pulse */
  breathLevelRef: React.MutableRefObject<number>;
  /** True while the Breathe screen is active and visible */
  isActive?: boolean;
  /** Optional throttled callback receiving live top & bottom sky hex colors for status bar + html/body sync */
  onSkyColorsChange?: (topHex: string, bottomHex: string) => void;
}

interface SkyColorKeyframe {
  p: number;
  top: RGB;
  mid: RGB;
  bottom: RGB;
  cloudTop: RGB;
  cloudBottom: RGB;
  cloudAlpha: number;
  breathGlow: RGB;
  breathGlowAlpha: number;
  birdRgb: RGB;
  birdAlpha: number;
  rainRgb: RGB;
  rainAlpha: number;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  vx: number;
  alpha: number;
  width: number;
  active: boolean;
}

interface CloudPuff {
  ox: number; // normalized offset x relative to cloud width
  oy: number; // normalized offset y relative to cloud height
  r: number;  // normalized radius relative to cloud height
}

interface SkyCloud {
  x: number;
  yFrac: number;
  width: number;
  height: number;
  speed: number;
  depth: number; // 0 = far, 1 = near
  puffs: CloudPuff[];
  entered: boolean;
  /** Progress at which this cloud starts drifting in from the left edge */
  enterAtProgress: number;
  /** Subtle bobbing phase */
  bobPhase: number;
}

interface SkyBird {
  x: number;
  y: number;
  vx: number;
  vy: number;
  scale: number;
  wingPhase: number;
  wingSpeed: number;
  glideOffset: number;
  depth: number; // 0 = distant, 1 = closer
  active: boolean;
}

interface SkyStar {
  xFrac: number;
  yFrac: number;
  coreRadius: number;
  haloRadius: number;
  revealAt: number; // staggered progress threshold (0.68 .. 0.95)
  twinklePhase: number;
  twinkleSpeed: number;
  hasMicroGlint: boolean;
  brightness: number;
}

const RAIN_ANGLE_RAD = (11.5 * Math.PI) / 180; // gentle diagonal drizzle
const RAIN_SLOPE_X = -Math.sin(RAIN_ANGLE_RAD);
const RAIN_SLOPE_Y = Math.cos(RAIN_ANGLE_RAD);

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function rgbStr(rgb: RGB, alpha: number): string {
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha.toFixed(3)})`;
}

function rgbToHex(rgb: RGB): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(rgb[0])}${toHex(rgb[1])}${toHex(rgb[2])}`;
}

/** Deterministic pseudo-random generator so sky composition feels curated and balanced */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Builds the 6-keyframe atmospheric palette timeline strictly anchored to the user's
 * selected mood color (never gray/desaturated):
 * - Phase 1 (0.00 - 0.35): Rich misty mood sky with gentle drizzle
 * - Phase 2 (0.35 - 0.70): Airy post-rain lifted mood sky -> subtle warm-horizon pastel mood glow
 * - Phase 3 (0.70 - 1.00): Exact calm mood sky with continuous drifting clouds & staggered glowing stars
 */
function buildSkyKeyframes(mood: EmotionId | null, isDarkMode: boolean): SkyColorKeyframe[] {
  const moodPalette = getMoodCloudPalette(mood, isDarkMode);
  const crown = boostSaturation(moodPalette.crown, isDarkMode ? 1.12 : 1.2);
  const mid = boostSaturation(moodPalette.mid, isDarkMode ? 1.1 : 1.16);
  const lower = boostSaturation(moodPalette.lower, isDarkMode ? 1.06 : 1.1);
  const white: RGB = [255, 255, 255];
  const deepNight: RGB = [12, 14, 26];

  // Exact base mood sky (matches useBreathingSkyTheme 1:1)
  const moodTop = isDarkMode
    ? lerpRgb(deepNight, mid, 0.36)
    : lerpRgb(white, crown, 0.48);
  const moodMid = isDarkMode
    ? lerpRgb(deepNight, crown, 0.28)
    : lerpRgb(white, mid, 0.38);
  const moodBottom = isDarkMode
    ? lerpRgb(deepNight, lower, 0.4)
    : lerpRgb(white, lower, 0.24);

  const moodCloudTop = isDarkMode
    ? lerpRgb(mid, white, 0.2)
    : lerpRgb(white, lower, 0.12);
  const moodCloudBottom = isDarkMode
    ? lerpRgb(deepNight, mid, 0.22)
    : lerpRgb(white, crown, 0.16);

  if (isDarkMode) {
    // Subtle warm-glow accent blended softly into the mood horizon during Phase 2 senja
    const duskWarmAccent: RGB = [198, 134, 158];
    const birdSilhouette = lerpRgb(deepNight, mid, 0.24);
    const rainTint = lerpRgb(white, crown, 0.24);

    return [
      {
        // 0.00 — Phase 1: Rich rainy mood sky (slightly deeper misty mood hue, zero gray)
        p: 0.0,
        top: lerpRgb(deepNight, mid, 0.44),
        mid: lerpRgb(deepNight, crown, 0.38),
        bottom: lerpRgb(deepNight, lower, 0.46),
        cloudTop: lerpRgb(crown, white, 0.22),
        cloudBottom: lerpRgb(deepNight, mid, 0.26),
        cloudAlpha: 0.24,
        breathGlow: lerpRgb(crown, white, 0.18),
        breathGlowAlpha: 0.22,
        birdRgb: birdSilhouette,
        birdAlpha: 0.46,
        rainRgb: rainTint,
        rainAlpha: 0.42,
      },
      {
        // 0.28 — Rain easing; mood sky gently brightening
        p: 0.28,
        top: lerpRgb(deepNight, mid, 0.48),
        mid: lerpRgb(deepNight, crown, 0.42),
        bottom: lerpRgb(deepNight, lower, 0.5),
        cloudTop: lerpRgb(crown, white, 0.28),
        cloudBottom: lerpRgb(deepNight, mid, 0.28),
        cloudAlpha: 0.27,
        breathGlow: lerpRgb(crown, white, 0.22),
        breathGlowAlpha: 0.25,
        birdRgb: birdSilhouette,
        birdAlpha: 0.48,
        rainRgb: rainTint,
        rainAlpha: 0.36,
      },
      {
        // 0.42 — Phase 2 early: Fresh lifted post-rain mood sky
        p: 0.42,
        top: lerpRgb(deepNight, crown, 0.46),
        mid: lerpRgb(deepNight, mid, 0.44),
        bottom: lerpRgb(deepNight, lower, 0.54),
        cloudTop: lerpRgb(lower, white, 0.36),
        cloudBottom: lerpRgb(deepNight, crown, 0.3),
        cloudAlpha: 0.3,
        breathGlow: lerpRgb(lower, white, 0.24),
        breathGlowAlpha: 0.27,
        birdRgb: birdSilhouette,
        birdAlpha: 0.5,
        rainRgb: rainTint,
        rainAlpha: 0.28,
      },
      {
        // 0.58 — Phase 2 peak: Soft pastel senja glow infused into the active mood sky
        p: 0.58,
        top: lerpRgb(deepNight, mid, 0.44),
        mid: lerpRgb(lerpRgb(deepNight, crown, 0.4), duskWarmAccent, 0.2),
        bottom: lerpRgb(lerpRgb(deepNight, lower, 0.46), duskWarmAccent, 0.28),
        cloudTop: lerpRgb(lerpRgb(lower, white, 0.32), duskWarmAccent, 0.24),
        cloudBottom: lerpRgb(lerpRgb(deepNight, mid, 0.28), duskWarmAccent, 0.16),
        cloudAlpha: 0.28,
        breathGlow: lerpRgb(lerpRgb(crown, white, 0.2), duskWarmAccent, 0.22),
        breathGlowAlpha: 0.27,
        birdRgb: birdSilhouette,
        birdAlpha: 0.48,
        rainRgb: rainTint,
        rainAlpha: 0.0,
      },
      {
        // 0.74 — Entering Phase 3: Settling smoothly into calm starry mood night
        p: 0.74,
        top: lerpRgb(lerpRgb(deepNight, mid, 0.4), moodTop, 0.6),
        mid: lerpRgb(lerpRgb(deepNight, crown, 0.34), moodMid, 0.6),
        bottom: lerpRgb(lerpRgb(deepNight, lower, 0.44), moodBottom, 0.6),
        cloudTop: lerpRgb(lerpRgb(crown, white, 0.22), moodCloudTop, 0.6),
        cloudBottom: lerpRgb(lerpRgb(deepNight, mid, 0.24), moodCloudBottom, 0.6),
        cloudAlpha: 0.25,
        breathGlow: lerpRgb(crown, white, 0.16),
        breathGlowAlpha: 0.27,
        birdRgb: birdSilhouette,
        birdAlpha: 0.42,
        rainRgb: rainTint,
        rainAlpha: 0.0,
      },
      {
        // 0.92..1.00 — Full Phase 3: Exact serene mood night sky + drifting clouds + glowing stars
        p: 0.92,
        top: moodTop,
        mid: moodMid,
        bottom: moodBottom,
        cloudTop: moodCloudTop,
        cloudBottom: moodCloudBottom,
        cloudAlpha: 0.23,
        breathGlow: lerpRgb(crown, white, 0.16),
        breathGlowAlpha: 0.28,
        birdRgb: birdSilhouette,
        birdAlpha: 0.38,
        rainRgb: rainTint,
        rainAlpha: 0.0,
      },
    ];
  }

  // Light Mode: Luminous, 100% mood-colored atmospheric progression (zero gray)
  const warmSenjaTint: RGB = [255, 214, 198];
  const birdSilhouetteLight = lerpRgb(deepNight, crown, 0.56);
  const rainTintLight = lerpRgb(crown, mid, 0.35);

  return [
    {
      // 0.00 — Phase 1: Deeper, serene misty mood sky (pure mood hue, never gray)
      p: 0.0,
      top: lerpRgb(white, crown, 0.56),
      mid: lerpRgb(white, mid, 0.45),
      bottom: lerpRgb(white, lower, 0.32),
      cloudTop: lerpRgb(white, lower, 0.1),
      cloudBottom: lerpRgb(white, crown, 0.24),
      cloudAlpha: 0.64,
      breathGlow: lerpRgb(white, crown, 0.26),
      breathGlowAlpha: 0.34,
      birdRgb: birdSilhouetteLight,
      birdAlpha: 0.44,
      rainRgb: rainTintLight,
      rainAlpha: 0.42,
    },
    {
      // 0.28 — Rain easing; mood sky softly lifting brighter
      p: 0.28,
      top: lerpRgb(white, crown, 0.5),
      mid: lerpRgb(white, mid, 0.4),
      bottom: lerpRgb(white, lower, 0.26),
      cloudTop: lerpRgb(white, lower, 0.06),
      cloudBottom: lerpRgb(white, crown, 0.18),
      cloudAlpha: 0.68,
      breathGlow: lerpRgb(white, crown, 0.2),
      breathGlowAlpha: 0.36,
      birdRgb: birdSilhouetteLight,
      birdAlpha: 0.46,
      rainRgb: rainTintLight,
      rainAlpha: 0.36,
    },
    {
      // 0.42 — Phase 2 early: Fresh airy post-rain mood sky
      p: 0.42,
      top: lerpRgb(white, crown, 0.43),
      mid: lerpRgb(white, mid, 0.33),
      bottom: lerpRgb(white, lower, 0.19),
      cloudTop: white,
      cloudBottom: lerpRgb(white, crown, 0.14),
      cloudAlpha: 0.72,
      breathGlow: white,
      breathGlowAlpha: 0.38,
      birdRgb: birdSilhouetteLight,
      birdAlpha: 0.48,
      rainRgb: rainTintLight,
      rainAlpha: 0.26,
    },
    {
      // 0.58 — Phase 2 peak: Soft pastel senja warmth blended gently into the active mood sky
      p: 0.58,
      top: lerpRgb(white, crown, 0.46),
      mid: lerpRgb(lerpRgb(white, mid, 0.36), warmSenjaTint, 0.22),
      bottom: lerpRgb(lerpRgb(white, lower, 0.22), warmSenjaTint, 0.34),
      cloudTop: lerpRgb(white, warmSenjaTint, 0.24),
      cloudBottom: lerpRgb(lerpRgb(white, crown, 0.18), warmSenjaTint, 0.22),
      cloudAlpha: 0.7,
      breathGlow: lerpRgb(white, warmSenjaTint, 0.24),
      breathGlowAlpha: 0.36,
      birdRgb: birdSilhouetteLight,
      birdAlpha: 0.46,
      rainRgb: rainTintLight,
      rainAlpha: 0.0,
    },
    {
      // 0.74 — Entering Phase 3: Returning seamlessly to serene twilight mood palette
      p: 0.74,
      top: lerpRgb(lerpRgb(white, crown, 0.5), moodTop, 0.6),
      mid: lerpRgb(lerpRgb(white, mid, 0.4), moodMid, 0.6),
      bottom: lerpRgb(lerpRgb(white, lower, 0.26), moodBottom, 0.6),
      cloudTop: lerpRgb(white, moodCloudTop, 0.7),
      cloudBottom: lerpRgb(lerpRgb(white, crown, 0.18), moodCloudBottom, 0.7),
      cloudAlpha: 0.65,
      breathGlow: lerpRgb(white, crown, 0.24),
      breathGlowAlpha: 0.36,
      birdRgb: birdSilhouetteLight,
      birdAlpha: 0.4,
      rainRgb: rainTintLight,
      rainAlpha: 0.0,
    },
    {
      // 0.92..1.00 — Full Phase 3: Exact existing serene mood sky + drifting clouds + glowing pinpoint stars
      p: 0.92,
      top: moodTop,
      mid: moodMid,
      bottom: moodBottom,
      cloudTop: moodCloudTop,
      cloudBottom: moodCloudBottom,
      cloudAlpha: 0.62,
      breathGlow: lerpRgb(white, crown, 0.24),
      breathGlowAlpha: 0.36,
      birdRgb: birdSilhouetteLight,
      birdAlpha: 0.36,
      rainRgb: rainTintLight,
      rainAlpha: 0.0,
    },
  ];
}

function sampleSkyPalette(keyframes: SkyColorKeyframe[], progress: number): SkyColorKeyframe {
  const p = clamp01(progress);
  if (p <= keyframes[0].p) return keyframes[0];
  const last = keyframes[keyframes.length - 1];
  if (p >= last.p) return last;

  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (p >= a.p && p <= b.p) {
      const t = smoothstep(a.p, b.p, p);
      return {
        p,
        top: lerpRgb(a.top, b.top, t),
        mid: lerpRgb(a.mid, b.mid, t),
        bottom: lerpRgb(a.bottom, b.bottom, t),
        cloudTop: lerpRgb(a.cloudTop, b.cloudTop, t),
        cloudBottom: lerpRgb(a.cloudBottom, b.cloudBottom, t),
        cloudAlpha: lerp(a.cloudAlpha, b.cloudAlpha, t),
        breathGlow: lerpRgb(a.breathGlow, b.breathGlow, t),
        breathGlowAlpha: lerp(a.breathGlowAlpha, b.breathGlowAlpha, t),
        birdRgb: lerpRgb(a.birdRgb, b.birdRgb, t),
        birdAlpha: lerp(a.birdAlpha, b.birdAlpha, t),
        rainRgb: lerpRgb(a.rainRgb, b.rainRgb, t),
        rainAlpha: lerp(a.rainAlpha, b.rainAlpha, t),
      };
    }
  }
  return last;
}

/** Curated organic puff templates for soft minimalist clouds */
const CLOUD_PUFF_TEMPLATES: ReadonlyArray<CloudPuff[]> = [
  [
    { ox: -0.34, oy: 0.16, r: 0.34 },
    { ox: -0.14, oy: -0.02, r: 0.44 },
    { ox: 0.1, oy: -0.08, r: 0.48 },
    { ox: 0.32, oy: 0.12, r: 0.36 },
  ],
  [
    { ox: -0.36, oy: 0.18, r: 0.3 },
    { ox: -0.16, oy: 0.04, r: 0.42 },
    { ox: 0.06, oy: -0.06, r: 0.46 },
    { ox: 0.28, oy: 0.06, r: 0.38 },
    { ox: 0.42, oy: 0.2, r: 0.26 },
  ],
  [
    { ox: -0.28, oy: 0.14, r: 0.36 },
    { ox: -0.02, oy: -0.06, r: 0.48 },
    { ox: 0.26, oy: 0.12, r: 0.38 },
  ],
];

function createRainPool(count: number, w: number, h: number, seed: number, preseed: boolean): RainDrop[] {
  const rand = mulberry32(seed);
  const drops: RainDrop[] = [];
  for (let i = 0; i < count; i++) {
    const depth = rand(); // 0 = far/fine, 1 = near/slightly longer
    const len = lerp(13, 28, depth);
    const speed = lerp(240, 410, depth);
    const vx = RAIN_SLOPE_X * speed;
    const alpha = lerp(0.22, 0.56, depth);
    const width = lerp(0.85, 1.35, depth);
    drops.push({
      x: rand() * (w + 140) - 40,
      y: preseed ? rand() * (h + 80) - 60 : -len - rand() * h * 0.4,
      len,
      speed,
      vx,
      alpha,
      width,
      active: preseed,
    });
  }
  return drops;
}

function createCloudPool(count: number, w: number, seed: number): SkyCloud[] {
  const rand = mulberry32(seed);
  // Intentional open-sky altitude bands avoiding dead-center (0.35..0.66) where the Breathe character lives
  const yBands = [0.16, 0.24, 0.78, 0.86, 0.12, 0.73, 0.31];
  const enterSchedule = [0.31, 0.35, 0.39, 0.44, 0.49, 0.55, 0.62];
  const clouds: SkyCloud[] = [];

  for (let i = 0; i < count; i++) {
    const depth = (i % 3) / 2; // 0, 0.5, 1
    const baseW = Math.max(130, Math.min(260, w * lerp(0.32, 0.54, depth)));
    const baseH = baseW * lerp(0.3, 0.37, rand());
    const speed = lerp(10.5, 22.5, depth) * lerp(0.88, 1.12, rand());
    const yFrac = yBands[i % yBands.length] + (rand() - 0.5) * 0.03;

    clouds.push({
      x: -baseW * 0.68 - rand() * 35,
      yFrac,
      width: baseW,
      height: baseH,
      speed,
      depth,
      puffs: CLOUD_PUFF_TEMPLATES[i % CLOUD_PUFF_TEMPLATES.length],
      entered: false,
      enterAtProgress: enterSchedule[i % enterSchedule.length],
      bobPhase: rand() * Math.PI * 2,
    });
  }
  return clouds;
}

function createStarPool(count: number, seed: number): SkyStar[] {
  const rand = mulberry32(seed);
  const stars: SkyStar[] = [];

  // Organic scattered sky coordinates avoiding the central Breathe cloud anchor
  let attempts = 0;
  while (stars.length < count && attempts < count * 14) {
    attempts++;
    const xFrac = 0.06 + rand() * 0.88;
    const yFrac = 0.06 + rand() * 0.84;

    // Keep central breathing character zone uncluttered
    const dxCenter = (xFrac - 0.5) * 1.15;
    const dyCenter = (yFrac - 0.49) * 1.55;
    if (dxCenter * dxCenter + dyCenter * dyCenter < 0.115) {
      continue;
    }

    // Keep slight spacing between stars so none clump awkwardly
    const tooClose = stars.some(
      (s) => Math.hypot(s.xFrac - xFrac, s.yFrac - yFrac) < 0.085
    );
    if (tooClose) continue;

    const idx = stars.length;
    const tOrder = count > 1 ? idx / (count - 1) : 0;
    // Stagger individual star ignition across 0.68 -> 0.94 so stars light up one by one organically!
    const revealAt = 0.68 + tOrder * 0.25 + (rand() - 0.5) * 0.02;
    const isHeroStar = idx % 6 === 0;

    stars.push({
      xFrac,
      yFrac,
      coreRadius: isHeroStar ? 1.7 + rand() * 0.5 : 0.95 + rand() * 0.65,
      haloRadius: isHeroStar ? 7.5 + rand() * 3.0 : 4.2 + rand() * 2.8,
      revealAt: Math.max(0.67, Math.min(0.95, revealAt)),
      twinklePhase: rand() * Math.PI * 2,
      twinkleSpeed: 0.75 + rand() * 1.05,
      hasMicroGlint: isHeroStar,
      brightness: isHeroStar ? 0.96 : 0.65 + rand() * 0.28,
    });
  }

  return stars;
}

function spawnBird(w: number, h: number, rand: () => number, flockBiasY?: number): SkyBird {
  const depth = rand(); // 0 = far small bird, 1 = nearer graceful silhouette
  const scale = lerp(0.62, 1.14, depth);
  const baseY = flockBiasY !== undefined
    ? Math.max(h * 0.16, Math.min(h * 0.64, flockBiasY + (rand() - 0.5) * 46))
    : h * lerp(0.2, 0.62, rand());
  const speed = lerp(42, 78, depth) * lerp(0.9, 1.12, rand());
  // Gentle upward glide trajectory from left/lower-left toward right/upper-right
  const vy = -lerp(6, 20, rand()) * lerp(0.7, 1.15, depth);

  return {
    x: -24 - rand() * 36,
    y: baseY,
    vx: speed,
    vy,
    scale,
    wingPhase: rand() * Math.PI * 2,
    wingSpeed: lerp(3.4, 4.9, 1 - depth * 0.35), // slow, meditative wingbeat
    glideOffset: rand() * Math.PI * 2,
    depth,
    active: true,
  };
}

function drawSoftCloud(
  ctx: CanvasRenderingContext2D,
  cloud: SkyCloud,
  y: number,
  topColor: RGB,
  bottomColor: RGB,
  alpha: number
) {
  const cx = cloud.x;
  const w = cloud.width;
  const h = cloud.height;
  const baseY = y + h * 0.24;

  ctx.save();
  const grad = ctx.createLinearGradient(cx, y - h * 0.55, cx, baseY + h * 0.14);
  grad.addColorStop(0, rgbStr(topColor, alpha));
  grad.addColorStop(0.68, rgbStr(lerpRgb(topColor, bottomColor, 0.58), alpha * 0.68));
  grad.addColorStop(1, rgbStr(bottomColor, 0));

  ctx.fillStyle = grad;
  ctx.beginPath();

  // Smooth flat-bottomed fluffy cloud silhouette built from overlapping rounded domes
  for (let i = 0; i < cloud.puffs.length; i++) {
    const puff = cloud.puffs[i];
    const px = cx + puff.ox * w;
    const py = y + puff.oy * h;
    const pr = puff.r * h;
    ctx.moveTo(px + pr, py);
    ctx.arc(px, py, pr, 0, Math.PI * 2);
  }
  // Soft elongated cushion connecting the lower cloud base
  ctx.ellipse(cx + w * 0.02, baseY, w * 0.43, h * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMinimalBird(
  ctx: CanvasRenderingContext2D,
  bird: SkyBird,
  timeSec: number,
  color: RGB,
  baseAlpha: number
) {
  // Smooth organic flapping alternating with serene gliding beats
  const glideGate = 0.65 + 0.35 * Math.sin(timeSec * 0.9 + bird.glideOffset);
  const flap = Math.sin(bird.wingPhase) * glideGate;

  const span = 12.5 * bird.scale;
  const liftY = flap * 5.8 * bird.scale;
  const midLiftY = (flap * 2.8 - 2.6) * bird.scale;
  const alpha = baseAlpha * lerp(0.58, 1.0, bird.depth);

  ctx.save();
  ctx.translate(bird.x, bird.y);
  // Subtle banking tilt along velocity vector
  const tilt = Math.atan2(bird.vy, bird.vx) * 0.35;
  ctx.rotate(tilt);

  ctx.strokeStyle = rgbStr(color, alpha);
  ctx.lineWidth = Math.max(1.1, 1.65 * bird.scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  // Left wing
  ctx.moveTo(-span, liftY);
  ctx.quadraticCurveTo(-span * 0.48, midLiftY, 0, 0.8 * bird.scale);
  // Right wing
  ctx.quadraticCurveTo(span * 0.48, midLiftY, span, liftY);
  ctx.stroke();

  ctx.restore();
}

function drawGlowingStar(
  ctx: CanvasRenderingContext2D,
  star: SkyStar,
  w: number,
  h: number,
  timeSec: number,
  progress: number
) {
  if (progress < star.revealAt) return;

  // Individual organic ignition over ~0.045 progress window (~1.7s) — never a container fade-in!
  const ignition = smoothstep(star.revealAt, Math.min(1, star.revealAt + 0.055), progress);
  const twinkleWave = 0.5 + 0.5 * Math.sin(timeSec * star.twinkleSpeed + star.twinklePhase);
  const twinkleIntensity = 0.32 + 0.68 * (twinkleWave * twinkleWave);
  const alpha = ignition * star.brightness * twinkleIntensity;

  if (alpha < 0.015) return;

  const sx = star.xFrac * w;
  const sy = star.yFrac * h;
  const haloR = star.haloRadius * (0.85 + 0.25 * twinkleWave);

  // Soft pinpoint glow halo
  const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, haloR);
  halo.addColorStop(0, `rgba(255,255,255,${Math.min(1, alpha * 0.96).toFixed(3)})`);
  halo.addColorStop(0.24, `rgba(244,248,255,${(alpha * 0.58).toFixed(3)})`);
  halo.addColorStop(0.58, `rgba(220,234,255,${(alpha * 0.16).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(220,234,255,0)');

  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
  ctx.fill();

  // Crisp luminous star core
  ctx.fillStyle = `rgba(255,255,255,${Math.min(1, alpha * 1.05).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(sx, sy, star.coreRadius * (0.85 + 0.2 * twinkleWave), 0, Math.PI * 2);
  ctx.fill();

  // Subtle 4-point micro-glint only on select brightest stars near peak twinkle
  if (star.hasMicroGlint && twinkleWave > 0.62) {
    const glintFactor = (twinkleWave - 0.62) / 0.38;
    const armLen = (4.8 + glintFactor * 3.8) * ignition;
    ctx.strokeStyle = `rgba(255,255,255,${(alpha * glintFactor * 0.52).toFixed(3)})`;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(sx - armLen, sy);
    ctx.lineTo(sx + armLen, sy);
    ctx.moveTo(sx, sy - armLen);
    ctx.lineTo(sx, sy + armLen);
    ctx.stroke();
  }
}

export const BreathingDynamicSkyCanvas: React.FC<BreathingDynamicSkyCanvasProps> = ({
  mood,
  isDarkMode,
  sessionProgressRef,
  breathLevelRef,
  isActive = true,
  onSkyColorsChange,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const perfConfig = usePerformanceConfig();

  const keyframes = useMemo(
    () => buildSkyKeyframes(mood, isDarkMode),
    [mood, isDarkMode]
  );

  // Instant solid fallback background matching initial bottom sky stop so zero white/noise ever peeks through
  const initialBottomHex = useMemo(
    () => rgbToHex(keyframes[0].bottom),
    [keyframes]
  );

  // Store callback & perfConfig in refs so RAF loop never restarts or flashes mid-session
  const onSkyColorsChangeRef = useRef(onSkyColorsChange);
  onSkyColorsChangeRef.current = onSkyColorsChange;
  const perfConfigRef = useRef(perfConfig);
  perfConfigRef.current = perfConfig;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const initialPerf = perfConfigRef.current;
    const isReducedStart = initialPerf.reducedMotion || initialPerf.tier === 'minimal';
    const dprCap =
      initialPerf.tier === 'high' ? 2 : initialPerf.tier === 'medium' ? 1.5 : 1;

    // Pre-allocate pools at full capacity so live tier scaling only trims iteration count without reallocating
    const MAX_RAIN = 46;
    const MAX_CLOUDS = 6;
    const MAX_STARS = 26;

    let viewWidth = canvas.clientWidth || window.innerWidth || 390;
    let viewHeight = canvas.clientHeight || window.innerHeight || 844;

    const syncCanvasSize = () => {
      const nextW = canvas.clientWidth || (window.innerWidth || 390) + 4;
      const nextH = canvas.clientHeight || (window.innerHeight || 844) + 4;
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      // Ceil + overscan pixels eliminate any 1-2px Retina subpixel hairline gap on iPhone PWA
      const targetPixelW = Math.max(1, Math.ceil(nextW * dpr) + 2);
      const targetPixelH = Math.max(1, Math.ceil(nextH * dpr) + 4);

      if (canvas.width !== targetPixelW || canvas.height !== targetPixelH) {
        canvas.width = targetPixelW;
        canvas.height = targetPixelH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      viewWidth = nextW;
      viewHeight = nextH;
    };

    syncCanvasSize();

    const rand = mulberry32(20261222);
    const initialProgress = clamp01(sessionProgressRef.current);

    const rainDrops = createRainPool(
      MAX_RAIN,
      viewWidth,
      viewHeight,
      104729,
      initialProgress < 0.31
    );
    const clouds = createCloudPool(MAX_CLOUDS, viewWidth, 1299709);
    const stars = createStarPool(MAX_STARS, 982451653);
    const birds: SkyBird[] = [];

    // If entering mid-session (or resumed), pre-position clouds already past enterAtProgress
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      if (initialProgress > c.enterAtProgress) {
        c.entered = true;
        c.x = rand() * (viewWidth + c.width * 0.6) - c.width * 0.3;
      }
    }

    let birdSpawnCooldown = 0.15;
    let lastTimeMs = performance.now();
    let elapsedSec = 0;
    // Start at -Infinity so frame 0 ALWAYS syncs status bar + html/body bottom color immediately on mount
    let lastStatusBarSyncMs = -Infinity;
    let lastSentTopRgb: RGB | null = null;
    let lastSentBottomRgb: RGB | null = null;
    let rafId = 0;
    let isDisposed = false;

    const renderFrame = (dt: number, nowMs: number) => {
      const livePerf = perfConfigRef.current;
      const isMinimalOrReduced = livePerf.reducedMotion || livePerf.tier === 'minimal';
      const activeRainCap =
        livePerf.tier === 'high'
          ? 46
          : livePerf.tier === 'medium'
          ? 30
          : livePerf.tier === 'low'
          ? 18
          : 10;
      const activeCloudCap =
        livePerf.tier === 'high'
          ? 6
          : livePerf.tier === 'medium'
          ? 4
          : livePerf.tier === 'low'
          ? 3
          : 2;
      const activeStarCap =
        livePerf.tier === 'high'
          ? 26
          : livePerf.tier === 'medium'
          ? 16
          : livePerf.tier === 'low'
          ? 10
          : 8;
      const maxActiveBirds =
        livePerf.tier === 'high'
          ? 7
          : livePerf.tier === 'medium'
          ? 5
          : livePerf.tier === 'low'
          ? 3
          : 0;

      elapsedSec += dt;
      const progress = clamp01(sessionProgressRef.current);
      const breath = clamp01(breathLevelRef.current);

      const palette = sampleSkyPalette(keyframes, progress);

      // Sync top status bar color & html/body bottom-matched background color immediately on mount and smoothly along progress
      if (nowMs - lastStatusBarSyncMs >= 360) {
        const topDiff = lastSentTopRgb
          ? Math.abs(lastSentTopRgb[0] - palette.top[0]) +
            Math.abs(lastSentTopRgb[1] - palette.top[1]) +
            Math.abs(lastSentTopRgb[2] - palette.top[2])
          : 999;
        const bottomDiff = lastSentBottomRgb
          ? Math.abs(lastSentBottomRgb[0] - palette.bottom[0]) +
            Math.abs(lastSentBottomRgb[1] - palette.bottom[1]) +
            Math.abs(lastSentBottomRgb[2] - palette.bottom[2])
          : 999;

        if (topDiff >= 4 || bottomDiff >= 4) {
          lastSentTopRgb = palette.top;
          lastSentBottomRgb = palette.bottom;
          lastStatusBarSyncMs = nowMs;
          const topHex = rgbToHex(palette.top);
          const bottomHex = rgbToHex(palette.bottom);
          if (wrapperRef.current) {
            wrapperRef.current.style.backgroundColor = bottomHex;
          }
          onSkyColorsChangeRef.current?.(topHex, bottomHex);
        }
      }

      // 1. CONTINUOUS SKY GRADIENT (overpainted slightly beyond bounds to seal Retina subpixels)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, viewHeight);
      skyGrad.addColorStop(0, rgbStr(palette.top, 1));
      skyGrad.addColorStop(0.52, rgbStr(palette.mid, 1));
      skyGrad.addColorStop(1, rgbStr(palette.bottom, 1));
      ctx.fillStyle = skyGrad;
      ctx.fillRect(-2, -2, viewWidth + 4, viewHeight + 6);

      // 2. SOFT BREATH-RESPONSIVE CENTRAL AMBIENT LUMINANCE
      const glowRadius = Math.max(viewWidth, viewHeight) * (0.44 + breath * 0.08);
      const glowAlpha = palette.breathGlowAlpha * (0.55 + breath * 0.55);
      const breathGrad = ctx.createRadialGradient(
        viewWidth * 0.5,
        viewHeight * 0.49,
        0,
        viewWidth * 0.5,
        viewHeight * 0.49,
        glowRadius
      );
      breathGrad.addColorStop(0, rgbStr(palette.breathGlow, glowAlpha));
      breathGrad.addColorStop(0.52, rgbStr(palette.breathGlow, glowAlpha * 0.34));
      breathGrad.addColorStop(1, rgbStr(palette.breathGlow, 0));
      ctx.fillStyle = breathGrad;
      ctx.fillRect(0, 0, viewWidth, viewHeight);

      // 3. PHASE 3 STAGGERED TWINKLING STARS (drawn behind drifting clouds for true sky depth)
      // Each individual star lights up naturally once progress >= star.revealAt (0.68..0.95)
      if (progress >= 0.67) {
        const starLimit = Math.min(activeStarCap, stars.length);
        for (let i = 0; i < starLimit; i++) {
          drawGlowingStar(ctx, stars[i], viewWidth, viewHeight, elapsedSec, progress);
        }
      }

      // 4. FAR CLOUDS (Phase 2 -> Phase 3 continuous drift, zero fade-out/reset)
      const canAnimate = !isMinimalOrReduced;
      const cloudLimit = Math.min(activeCloudCap, clouds.length);
      for (let i = 0; i < cloudLimit; i++) {
        const cloud = clouds[i];
        if (cloud.depth >= 0.5) continue;

        if (!cloud.entered && progress >= cloud.enterAtProgress) {
          cloud.entered = true;
          cloud.x = -cloud.width * 0.62;
        }
        if (!cloud.entered) continue;

        if (canAnimate) {
          cloud.x += cloud.speed * dt;
          if (cloud.x - cloud.width * 0.65 > viewWidth) {
            // Re-enter organically from off-screen left so clouds persist seamlessly through Phase 3
            cloud.x = -cloud.width * 0.65;
          }
        } else if (cloud.x < 0) {
          cloud.x = viewWidth * (0.2 + i * 0.25);
        }

        const bobY = canAnimate
          ? Math.sin(elapsedSec * 0.28 + cloud.bobPhase) * 4.5
          : 0;
        drawSoftCloud(
          ctx,
          cloud,
          cloud.yFrac * viewHeight + bobY,
          palette.cloudTop,
          palette.cloudBottom,
          palette.cloudAlpha * 0.78
        );
      }

      // 5. PHASE 2 MINIMALIST BIRDS (organic entry from left/lower-left, stop spawning at ~61%, glide out naturally)
      if (canAnimate && maxActiveBirds > 0) {
        const shouldSpawnBirds = progress >= 0.35 && progress < 0.61;
        if (shouldSpawnBirds) {
          birdSpawnCooldown -= dt;
          if (birdSpawnCooldown <= 0 && birds.length < maxActiveBirds) {
            const flockSize = rand() < 0.45 && birds.length + 2 <= maxActiveBirds ? 2 : 1;
            const leadY = viewHeight * lerp(0.22, 0.58, rand());
            for (let f = 0; f < flockSize; f++) {
              const bird = spawnBird(viewWidth, viewHeight, rand, leadY);
              bird.x -= f * (26 + rand() * 24);
              birds.push(bird);
            }
            birdSpawnCooldown = lerp(1.55, 2.9, rand());
          }
        }

        for (let i = birds.length - 1; i >= 0; i--) {
          const b = birds[i];
          b.x += b.vx * dt;
          b.y += (b.vy + Math.sin(elapsedSec * 1.15 + b.glideOffset) * 5.5) * dt;
          b.wingPhase += b.wingSpeed * dt;

          // Remove ONLY after flying completely outside the viewport (no mid-air fade-out)
          if (b.x > viewWidth + 44 || b.y < -44) {
            birds.splice(i, 1);
            continue;
          }

          drawMinimalBird(ctx, b, elapsedSec, palette.birdRgb, palette.birdAlpha);
        }
      }

      // 6. NEAR CLOUDS (subtle parallax layer in front of distant birds, still well behind Breathe character)
      for (let i = 0; i < cloudLimit; i++) {
        const cloud = clouds[i];
        if (cloud.depth < 0.5) continue;

        if (!cloud.entered && progress >= cloud.enterAtProgress) {
          cloud.entered = true;
          cloud.x = -cloud.width * 0.62;
        }
        if (!cloud.entered) continue;

        if (canAnimate) {
          cloud.x += cloud.speed * dt;
          if (cloud.x - cloud.width * 0.65 > viewWidth) {
            cloud.x = -cloud.width * 0.65;
          }
        } else if (cloud.x < 0) {
          cloud.x = viewWidth * (0.28 + (i % 3) * 0.24);
        }

        const bobY = canAnimate
          ? Math.sin(elapsedSec * 0.34 + cloud.bobPhase) * 5.5
          : 0;
        drawSoftCloud(
          ctx,
          cloud,
          cloud.yFrac * viewHeight + bobY,
          palette.cloudTop,
          palette.cloudBottom,
          palette.cloudAlpha
        );
      }

      // 7. PHASE 1 GENTLE DRIZZLE (0%..30% active spawn -> stop spawning at ~31%, existing drops fall naturally off-screen!)
      const allowNewRainSpawn = progress < 0.31;
      const rainSpawnProbability = progress < 0.25 ? 1 : 1 - smoothstep(0.25, 0.31, progress);
      const rainLimit = Math.min(activeRainCap, rainDrops.length);

      ctx.lineCap = 'round';
      for (let i = 0; i < rainLimit; i++) {
        const drop = rainDrops[i];
        if (!drop.active) {
          if (allowNewRainSpawn && rand() < rainSpawnProbability * 0.12) {
            drop.active = true;
            drop.x = rand() * (viewWidth + 140) - 20;
            drop.y = -drop.len - rand() * 50;
          }
          continue;
        }

        if (canAnimate) {
          drop.x += drop.vx * dt;
          drop.y += drop.speed * dt;
        }

        // Check natural exit past bottom/left edge
        if (drop.y - drop.len > viewHeight + 12 || drop.x < -40) {
          if (allowNewRainSpawn && rand() < rainSpawnProbability) {
            drop.x = rand() * (viewWidth + 160);
            drop.y = -drop.len - rand() * 70;
          } else {
            // Stop respawning cleanly once the drop has naturally exited the bottom of the screen!
            drop.active = false;
            continue;
          }
        }

        // Gently soften rain opacity near the central breathing orb so the face stays serene & uncluttered
        const dxOrb = (drop.x - viewWidth * 0.5) / Math.max(120, viewWidth * 0.34);
        const dyOrb = (drop.y - viewHeight * 0.49) / Math.max(120, viewHeight * 0.22);
        const orbDist = Math.hypot(dxOrb, dyOrb);
        const centerSoften = lerp(0.32, 1.0, smoothstep(0.45, 1.15, orbDist));

        const finalAlpha = Math.max(0.08, drop.alpha * Math.max(0.26, palette.rainAlpha) * 2.15 * centerSoften);
        const x2 = drop.x + RAIN_SLOPE_X * drop.len;
        const y2 = drop.y + RAIN_SLOPE_Y * drop.len;

        ctx.strokeStyle = rgbStr(palette.rainRgb, Math.min(0.62, finalAlpha));
        ctx.lineWidth = drop.width;
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    };

    const handleResize = () => {
      syncCanvasSize();
      if (!isActive || isReducedStart) {
        renderFrame(0, performance.now());
      }
    };

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(canvas);
    } else {
      window.addEventListener('resize', handleResize);
    }

    // Draw first frame immediately so there is zero blank flash
    renderFrame(0, performance.now());

    if (!isActive) {
      return () => {
        isDisposed = true;
        resizeObserver?.disconnect();
        window.removeEventListener('resize', handleResize);
      };
    }

    if (isReducedStart) {
      // Calm, low-overhead periodic sky update for reduced-motion / minimal tier (no rapid animation)
      const intervalId = window.setInterval(() => {
        if (isDisposed || document.hidden) return;
        renderFrame(0, performance.now());
      }, 280);

      return () => {
        isDisposed = true;
        window.clearInterval(intervalId);
        resizeObserver?.disconnect();
        window.removeEventListener('resize', handleResize);
      };
    }

    const loop = (now: number) => {
      if (isDisposed) return;

      if (document.hidden) {
        lastTimeMs = now;
        rafId = window.requestAnimationFrame(loop);
        return;
      }

      const rawDt = (now - lastTimeMs) / 1000;
      lastTimeMs = now;
      // Clamp delta so background tab resumes never jump particles
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      renderFrame(dt, now);
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [
    keyframes,
    isActive,
    sessionProgressRef,
    breathLevelRef,
  ]);

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className="fixed pointer-events-none select-none overflow-hidden z-[1]"
      style={{
        inset: '-2px',
        width: 'calc(100% + 4px)',
        height: 'calc(100% + 4px)',
        backgroundColor: initialBottomHex,
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="block w-full h-full pointer-events-none select-none"
      />
    </div>
  );
};
