import React, { useId, useLayoutEffect, useRef } from 'react';
import { EmotionId } from '../../data/ruangHatiContextEngine';
import {
  boostSaturation,
  getMoodCloudPalette,
  lerpRgb,
  RGB,
  scaleRgb,
} from './RuangHatiMoodBlob';
import { useDemandingMonitor, usePerformanceConfig } from '../../performance';

interface RuangHatiLiquidTransitionProps {
  /** Whether the nested multi-shape portal transition is currently active */
  active: boolean;
  /** Monotonic trigger ID so repeated or chained transitions always start cleanly */
  runId?: number;
  /** 'forward' expands portal to reveal destination; 'reverse' collapses live screen back into center portal */
  direction?: 'forward' | 'reverse';
  themeColor: 'blue' | 'pink';
  isDarkMode: boolean;
  /** Optional active cloud mood (exiting mood when reverse, or fallback mood) */
  mood?: EmotionId | null;
  /** Optional entry mood for Ruang Hati so forward final shape mixes from theme color into this mood color */
  targetMood?: EmotionId | null;
  /** Positioning/stacking classes for the persistent 3-shape backdrop overlay */
  positionClass?: string;
  /**
   * Ref to the LIVE pre-rendered destination screen element positioned directly above this overlay.
   * Shape 4 (rotating plush squircle) directly opens this real destination UI via CSS clip-path
   * like a physical portal — completely eliminating solid dark veils, pauses, and blank frames.
   */
  portalTargetRef?: React.RefObject<HTMLDivElement | null>;
  /** Fired right as the live destination portal surges wide across the viewport (audio resolution cue) */
  onExpansionClimax?: () => void;
  /** Fired the moment the portal covers 100% of the viewport and the transition finishes cleanly */
  onComplete?: () => void;
}

interface PortalShapePalette {
  /** Shape 1 (Expanding Circle) — luminous soft theme glow */
  circleStart: string;
  circleEnd: string;
  /** Shape 2 (Rotating Rounded Diamond) — deep rich contrast theme layer */
  diamondStart: string;
  diamondEnd: string;
  /** Shape 3 (Rotating 12-Scallop Wavy Seal) — radiant theme accent framing the live portal */
  scallopStart: string;
  scallopEnd: string;
}

function rgbToCss(rgb: RGB): string {
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

interface ThemeRgbPair {
  circleStart: RGB;
  circleEnd: RGB;
  diamondStart: RGB;
  diamondEnd: RGB;
  scallopStart: RGB;
  scallopEnd: RGB;
}

function getAppThemeRgbPair(isDarkMode: boolean, themeColor: 'blue' | 'pink'): ThemeRgbPair {
  const isPink = themeColor === 'pink';
  if (isDarkMode) {
    if (isPink) {
      return {
        circleStart: [249, 138, 177],
        circleEnd: [232, 74, 127],
        diamondStart: [35, 13, 46],
        diamondEnd: [20, 8, 27],
        scallopStart: [250, 115, 160],
        scallopEnd: [200, 55, 112],
      };
    }
    return {
      circleStart: [123, 181, 255],
      circleEnd: [59, 132, 242],
      diamondStart: [14, 31, 71],
      diamondEnd: [6, 14, 35],
      scallopStart: [98, 166, 255],
      scallopEnd: [43, 108, 230],
    };
  }
  if (isPink) {
    return {
      circleStart: [251, 207, 232],
      circleEnd: [244, 114, 182],
      diamondStart: [123, 30, 78],
      diamondEnd: [74, 16, 48],
      scallopStart: [249, 168, 212],
      scallopEnd: [236, 72, 153],
    };
  }
  return {
    circleStart: [191, 219, 254],
    circleEnd: [96, 165, 250],
    diamondStart: [27, 63, 138],
    diamondEnd: [15, 36, 84],
    scallopStart: [147, 197, 253],
    scallopEnd: [59, 130, 246],
  };
}

function getMoodRgbPair(isDarkMode: boolean, mood: EmotionId): ThemeRgbPair {
  const raw = getMoodCloudPalette(mood, isDarkMode);
  const crown = boostSaturation(raw.crown, isDarkMode ? 1.1 : 1.14);
  const mid = boostSaturation(raw.mid, isDarkMode ? 1.08 : 1.12);
  const lower = boostSaturation(raw.lower, isDarkMode ? 1.06 : 1.1);

  if (isDarkMode) {
    return {
      circleStart: lerpRgb(crown, [246, 246, 248], 0.22),
      circleEnd: crown,
      diamondStart: lerpRgb(scaleRgb(lower, 0.56), [12, 13, 18], 0.46),
      diamondEnd: lerpRgb(scaleRgb(lower, 0.38), [8, 9, 13], 0.64),
      scallopStart: lerpRgb(crown, [248, 248, 250], 0.14),
      scallopEnd: mid,
    };
  }

  return {
    circleStart: lower,
    circleEnd: mid,
    diamondStart: scaleRgb(crown, 0.52),
    diamondEnd: scaleRgb(crown, 0.36),
    scallopStart: mid,
    scallopEnd: crown,
  };
}

/**
 * Derives 3-shape portal colors where the final inner shape smoothly mixes into the destination:
 * - Forward (Beranda -> Ruang Hati): starts in app theme (blue/pink), final shape mixes into targetMood color (e.g. green)
 * - Reverse (Ruang Hati -> Beranda): starts in exiting mood color, final shape mixes back into app theme (blue/pink)
 */
function getPortalShapePalette(
  isDarkMode: boolean,
  themeColor: 'blue' | 'pink',
  direction: 'forward' | 'reverse',
  mood?: EmotionId | null,
  targetMood?: EmotionId | null
): PortalShapePalette {
  const appPair = getAppThemeRgbPair(isDarkMode, themeColor);

  if (direction === 'forward' && targetMood) {
    const destPair = getMoodRgbPair(isDarkMode, targetMood);
    return {
      // Shape 1: pure app theme (blue / pink)
      circleStart: rgbToCss(appPair.circleStart),
      circleEnd: rgbToCss(appPair.circleEnd),
      // Shape 2: app theme with subtle 24% kiss of destination mood
      diamondStart: rgbToCss(lerpRgb(appPair.diamondStart, destPair.diamondStart, 0.24)),
      diamondEnd: rgbToCss(lerpRgb(appPair.diamondEnd, destPair.diamondEnd, 0.28)),
      // Shape 3 (final shape framing Ruang Hati): rich blend from app theme -> Ruang Hati mood color
      scallopStart: rgbToCss(lerpRgb(appPair.scallopStart, destPair.scallopStart, 0.42)),
      scallopEnd: rgbToCss(lerpRgb(appPair.scallopEnd, destPair.scallopEnd, 0.88)),
    };
  }

  if (direction === 'reverse' && mood) {
    const srcPair = getMoodRgbPair(isDarkMode, mood);
    return {
      // Shape 1 (last shape closing back into Beranda): pure app theme color (blue / pink)
      circleStart: rgbToCss(appPair.circleStart),
      circleEnd: rgbToCss(appPair.circleEnd),
      // Shape 2 (middle transition): smooth 55% mix from exiting mood -> app theme (blue / pink)
      diamondStart: rgbToCss(lerpRgb(srcPair.diamondStart, appPair.diamondStart, 0.55)),
      diamondEnd: rgbToCss(lerpRgb(srcPair.diamondEnd, appPair.diamondEnd, 0.6)),
      // Shape 3 (first shape framing collapsing Ruang Hati): exiting mood color kissing app theme
      scallopStart: rgbToCss(lerpRgb(srcPair.scallopStart, appPair.scallopStart, 0.22)),
      scallopEnd: rgbToCss(lerpRgb(srcPair.scallopEnd, appPair.scallopEnd, 0.14)),
    };
  }

  const base = mood ? getMoodRgbPair(isDarkMode, mood) : appPair;
  return {
    circleStart: rgbToCss(base.circleStart),
    circleEnd: rgbToCss(base.circleEnd),
    diamondStart: rgbToCss(base.diamondStart),
    diamondEnd: rgbToCss(base.diamondEnd),
    scallopStart: rgbToCss(base.scallopStart),
    scallopEnd: rgbToCss(base.scallopEnd),
  };
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(x: number): number {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(x: number): number {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeInOutQuart(x: number): number {
  const t = clamp01(x);
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

/**
 * Generates a C1-smooth closed cubic Bezier SVG path through N points via Catmull-Rom.
 */
function buildClosedSmoothPath(points: Array<{ x: number; y: number }>): string {
  const n = points.length;
  if (n < 3) return '';
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  const f = 1 / 6;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const c1x = p1.x + (p2.x - p0.x) * f;
    const c1y = p1.y + (p2.y - p0.y) * f;
    const c2x = p2.x - (p3.x - p1.x) * f;
    const c2y = p2.y - (p3.y - p1.y) * f;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return `${d} Z`;
}

/**
 * Pre-computed unit-100 12-scallop wavy cookie/flower circle matching frames 3-6 of reference video.
 */
const SCALLOP_12_PATH = (() => {
  const count = 48;
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < count; i++) {
    const theta = (i / count) * Math.PI * 2;
    const r = 100 * (1 + 0.056 * Math.cos(12 * theta));
    pts.push({ x: Math.cos(theta) * r, y: Math.sin(theta) * r });
  }
  return buildClosedSmoothPath(pts);
})();

/**
 * Pre-computed 44-point unit-100 plush superellipse squircle cushion for the live UI portal clip-path.
 * High vertex density renders a silky organic cushion curve across iOS Safari, Android Chrome,
 * and desktop browsers without SVG <clipPath> repaint glitches.
 */
function createSquircleUnitPoints(count: number): Array<{ x: number; y: number }> {
  const exp = 2 / 2.7;
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < count; i++) {
    const theta = (i / count) * Math.PI * 2;
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    pts.push({
      x: 100 * Math.sign(c) * Math.pow(Math.abs(c), exp),
      y: 100 * Math.sign(s) * Math.pow(Math.abs(s), exp),
    });
  }
  return pts;
}

const SQUIRCLE_UNIT_POINTS_HIGH = createSquircleUnitPoints(44);
const SQUIRCLE_UNIT_POINTS_MED = createSquircleUnitPoints(24);

function buildPortalSquircleClipPath(
  cx: number,
  cy: number,
  scale: number,
  rotDeg: number,
  unitPoints: ReadonlyArray<{ x: number; y: number }> = SQUIRCLE_UNIT_POINTS_HIGH
): string {
  if (scale <= 0.002) {
    return `circle(0px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
  }
  const rad = (rotDeg * Math.PI) / 180;
  const cosR = Math.cos(rad);
  const sinR = Math.sin(rad);
  const coords = new Array<string>(unitPoints.length);
  for (let i = 0; i < unitPoints.length; i++) {
    const pt = unitPoints[i];
    const rx = (pt.x * cosR - pt.y * sinR) * scale + cx;
    const ry = (pt.x * sinR + pt.y * cosR) * scale + cy;
    coords[i] = `${rx.toFixed(1)}px ${ry.toFixed(1)}px`;
  }
  return `polygon(${coords.join(',')})`;
}

function applyElementClipPath(el: HTMLDivElement | null, clipValue: string): void {
  if (!el) return;
  el.style.clipPath = clipValue;
  (el.style as CSSStyleDeclaration & { webkitClipPath?: string }).webkitClipPath = clipValue;
}

/**
 * Persistent Live-Portal 4-Layer Telescoping Shape Transition for Ruang Hati:
 * 1. Soft expanding Circle (accent glow)
 * 2. Rotating Rounded Diamond / Squircle-Square (deep theme contrast)
 * 3. Rotating 12-Scallop Wavy Cookie/Flower Seal (radiant theme accent)
 * 4. LIVE DESTINATION UI PORTAL — Rotating Plush Squircle clip-path directly revealing
 *    the pre-rendered destination screen inside the shape as it expands across the viewport!
 *
 * Zero solid dark screen, zero dissolving veil pause, zero blank frames.
 */
export const RuangHatiLiquidTransition: React.FC<RuangHatiLiquidTransitionProps> = ({
  active,
  runId = 0,
  direction = 'forward',
  themeColor,
  isDarkMode,
  mood = null,
  targetMood = null,
  positionClass = 'absolute inset-0 z-30',
  portalTargetRef,
  onExpansionClimax,
  onComplete,
}) => {
  const uid = useId().replace(/:/g, '');
  const grad1Id = `${uid}-rhShape1Grad`;
  const grad2Id = `${uid}-rhShape2Grad`;
  const grad3Id = `${uid}-rhShape3Grad`;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const layer1Ref = useRef<SVGGElement | null>(null);
  const layer2Ref = useRef<SVGGElement | null>(null);
  const layer3Ref = useRef<SVGGElement | null>(null);

  const perfConfig = usePerformanceConfig();
  const perfConfigRef = useRef(perfConfig);
  perfConfigRef.current = perfConfig;
  useDemandingMonitor(active, 'ruang-hati-shape-transition');

  const climaxCbRef = useRef(onExpansionClimax);
  const completeCbRef = useRef(onComplete);
  climaxCbRef.current = onExpansionClimax;
  completeCbRef.current = onComplete;

  const palette = getPortalShapePalette(
    isDarkMode,
    themeColor,
    direction === 'reverse' ? 'reverse' : 'forward',
    mood,
    targetMood
  );

  useLayoutEffect(() => {
    const containerEl = containerRef.current;
    const svgEl = svgRef.current;
    const g1 = layer1Ref.current;
    const g2 = layer2Ref.current;
    const g3 = layer3Ref.current;

    if (!containerEl || !svgEl || !g1 || !g2 || !g3) return;

    const resetOverlayToIdle = () => {
      containerEl.style.visibility = 'hidden';
      containerEl.style.opacity = '0';
      containerEl.style.pointerEvents = 'none';
      svgEl.style.opacity = '0';
      g1.setAttribute('opacity', '0');
      g2.setAttribute('opacity', '0');
      g3.setAttribute('opacity', '0');
    };

    if (!active) {
      resetOverlayToIdle();
      return;
    }

    const portalEl = portalTargetRef?.current ?? null;
    // Snapshot transition mode ONCE at start so a mid-flight tier adjustment never restarts or flashes
    const lockedConfig = perfConfigRef.current;
    const mode = lockedConfig.reducedMotion ? 'minimal' : lockedConfig.shapeTransitionMode;

    let rafId: number | null = null;
    let climaxFired = false;
    let completed = false;

    const vw = Math.max(320, window.innerWidth || 390);
    const vh = Math.max(480, window.innerHeight || 844);
    const cx = vw * 0.5;
    const cy = vh * 0.5;
    // Scale needed for a radius-100 unit shape to clear all 4 viewport corners with generous margin
    const coverScale = (Math.hypot(vw, vh) * 0.56) / 100;

    const isReverse = direction === 'reverse';

    // LOW ('lightweight') & MINIMAL ('minimal' / reduced-motion): GPU-only opacity/scale transition, zero clip-path
    if (mode === 'minimal' || mode === 'lightweight') {
      resetOverlayToIdle();
      const useSubtleScale = mode === 'lightweight';
      if (portalEl) {
        applyElementClipPath(portalEl, '');
        portalEl.style.opacity = isReverse ? '1' : '0';
        portalEl.style.transform = useSubtleScale
          ? isReverse
            ? 'scale(1)'
            : 'scale(0.965)'
          : '';
      }

      const startedAt = performance.now();
      const durationMs =
        mode === 'minimal'
          ? isReverse
            ? 150
            : 180
          : isReverse
          ? 240
          : 290;

      const tickLightweight = (now: number) => {
        const p = clamp01((now - startedAt) / durationMs);
        const eased = easeOutCubic(p);
        if (portalEl) {
          const op = isReverse ? 1 - eased : eased;
          portalEl.style.opacity = op.toFixed(3);
          if (useSubtleScale) {
            const sc = isReverse ? 1 - eased * 0.035 : 0.965 + eased * 0.035;
            portalEl.style.transform = `scale(${sc.toFixed(4)})`;
          }
        }
        if (p >= 0.5 && !climaxFired) {
          climaxFired = true;
          climaxCbRef.current?.();
        }
        if (p < 1) {
          rafId = window.requestAnimationFrame(tickLightweight);
        } else if (!completed) {
          completed = true;
          if (portalEl) {
            portalEl.style.transform = '';
            if (isReverse) {
              portalEl.style.opacity = '0';
              applyElementClipPath(portalEl, `circle(0px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`);
            } else {
              portalEl.style.opacity = '1';
              applyElementClipPath(portalEl, '');
            }
          }
          completeCbRef.current?.();
        }
      };

      rafId = window.requestAnimationFrame(tickLightweight);
      return () => {
        if (rafId !== null) window.cancelAnimationFrame(rafId);
        if (portalEl && !isReverse) {
          portalEl.style.opacity = '';
          portalEl.style.transform = '';
          applyElementClipPath(portalEl, '');
        }
        resetOverlayToIdle();
      };
    }

    // Synchronously prepare visible 3-shape tunnel + portal state BEFORE browser paints
    svgEl.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    containerEl.style.visibility = 'visible';
    containerEl.style.opacity = '1';
    containerEl.style.pointerEvents = 'auto';
    svgEl.style.opacity = '1';

    if (portalEl) {
      portalEl.style.opacity = '1';
      applyElementClipPath(
        portalEl,
        isReverse ? '' : `circle(0px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`
      );
    }

    const setGroupTransform = (
      g: SVGGElement,
      scale: number,
      rotDeg: number,
      opacity: number
    ) => {
      if (scale <= 0.001 || opacity <= 0.001) {
        g.setAttribute('opacity', '0');
        g.setAttribute('transform', `translate(${cx} ${cy}) scale(0.001)`);
        return;
      }
      g.setAttribute('opacity', opacity.toFixed(3));
      g.setAttribute(
        'transform',
        `translate(${cx} ${cy}) rotate(${rotDeg.toFixed(2)}) scale(${scale.toFixed(4)})`
      );
    };

    const isSimplified = mode === 'simplified';
    const squirclePoints = isSimplified ? SQUIRCLE_UNIT_POINTS_MED : SQUIRCLE_UNIT_POINTS_HIGH;
    // Seamless portal choreography (slightly brisker on MEDIUM simplified mode)
    const totalDurationMs = isSimplified
      ? isReverse
        ? 1050
        : 1220
      : isReverse
      ? 1300
      : 1520;

    const renderFrameAt = (u: number) => {
      // -----------------------------------------------------------------
      // SHAPE 1: Soft Circle expanding/collapsing from center (u: 0.00 -> 0.42)
      // -----------------------------------------------------------------
      const p1 = clamp01(u / 0.42);
      const s1 = easeInOutCubic(p1) * coverScale * 1.12;
      const o1 = clamp01(p1 / 0.14);
      setGroupTransform(g1, s1, 0, o1);

      // -----------------------------------------------------------------
      // SHAPE 2: Rotating Rounded Diamond (HIGH only; skipped on MEDIUM simplified)
      // -----------------------------------------------------------------
      if (isSimplified) {
        g2.setAttribute('opacity', '0');
      } else {
        const p2 = clamp01((u - 0.11) / 0.47);
        const s2 = p2 > 0 ? easeInOutQuart(p2) * coverScale * 1.38 : 0;
        const r2 = 38 - easeInOutCubic(p2) * 27;
        const o2 = clamp01(p2 / 0.12);
        setGroupTransform(g2, s2, r2, o2);
      }

      // -----------------------------------------------------------------
      // SHAPE 3: Rotating 12-Scallop Wavy Cookie/Flower (u: 0.20/0.24 -> 0.78)
      // -----------------------------------------------------------------
      const p3Start = isSimplified ? 0.18 : 0.24;
      const p3 = clamp01((u - p3Start) / (0.78 - p3Start));
      const s3 = p3 > 0 ? easeInOutQuart(p3) * coverScale * 1.26 : 0;
      const r3 = -10 + easeInOutCubic(p3) * 34;
      const o3 = clamp01(p3 / 0.10);
      setGroupTransform(g3, s3, r3, o3);

      // -----------------------------------------------------------------
      // SHAPE 4: LIVE DESTINATION UI PORTAL (Rotating Plush Squircle, u: 0.43 -> 1.00)
      // -----------------------------------------------------------------
      const currentPortalEl = portalTargetRef?.current ?? portalEl;
      if (currentPortalEl) {
        const p4 = clamp01((u - 0.43) / 0.57);
        if (p4 <= 0) {
          applyElementClipPath(
            currentPortalEl,
            `circle(0px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`
          );
        } else if (p4 >= 0.995) {
          applyElementClipPath(currentPortalEl, '');
        } else {
          const s4 = easeInOutQuart(p4) * coverScale * 1.42;
          const r4 = 24 - easeInOutCubic(p4) * 30;
          applyElementClipPath(
            currentPortalEl,
            buildPortalSquircleClipPath(cx, cy, s4, r4, squirclePoints)
          );
        }
      }
    };

    // Paint initial frame IMMEDIATELY inside useLayoutEffect (zero frame-0 delay or flicker)
    renderFrameAt(isReverse ? 0.99 : 0.015);

    const startedAt = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startedAt;
      const t = clamp01(elapsed / totalDurationMs);
      const u = isReverse ? 1 - t : t;

      renderFrameAt(u);

      // Trigger climax callback (audio resolution cue)
      if (t >= 0.72 && !climaxFired) {
        climaxFired = true;
        climaxCbRef.current?.();
      }

      // Release backdrop pointer capture once the portal has nearly settled
      if (t >= 0.9) {
        containerEl.style.pointerEvents = 'none';
      }

      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else if (!completed) {
        completed = true;
        const currentPortalEl = portalTargetRef?.current ?? portalEl;
        if (currentPortalEl) {
          if (isReverse) {
            // Keep collapsed cleanly so unmounting Ruang Hati produces ZERO 1-frame flash
            currentPortalEl.style.opacity = '0';
            applyElementClipPath(
              currentPortalEl,
              `circle(0px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`
            );
          } else {
            applyElementClipPath(currentPortalEl, '');
          }
        }
        resetOverlayToIdle();
        completeCbRef.current?.();
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      const currentPortalEl = portalTargetRef?.current ?? portalEl;
      if (currentPortalEl && !isReverse) {
        applyElementClipPath(currentPortalEl, '');
      }
      resetOverlayToIdle();
    };
  }, [active, runId, direction, portalTargetRef]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`${positionClass} overflow-hidden`}
      style={{
        visibility: 'hidden',
        opacity: 0,
        pointerEvents: 'none',
        WebkitBackfaceVisibility: 'hidden',
        backfaceVisibility: 'hidden',
        transform: 'translate3d(0, 0, 0)',
      }}
    >
      {/* 3-Layer Nested Telescoping Vector Tunnel (Circle -> Rounded Diamond -> 12-Scallop Seal) */}
      <svg
        ref={svgRef}
        className="absolute inset-0 w-full h-full block"
        preserveAspectRatio="none"
        style={{
          opacity: 0,
          willChange: 'opacity',
          WebkitBackfaceVisibility: 'hidden',
          backfaceVisibility: 'hidden',
        }}
      >
        <defs>
          <linearGradient id={grad1Id} x1="20%" y1="10%" x2="80%" y2="90%">
            <stop offset="0%" stopColor={palette.circleStart} />
            <stop offset="100%" stopColor={palette.circleEnd} />
          </linearGradient>

          <linearGradient id={grad2Id} x1="15%" y1="15%" x2="85%" y2="85%">
            <stop offset="0%" stopColor={palette.diamondStart} />
            <stop offset="100%" stopColor={palette.diamondEnd} />
          </linearGradient>

          <linearGradient id={grad3Id} x1="25%" y1="10%" x2="75%" y2="90%">
            <stop offset="0%" stopColor={palette.scallopStart} />
            <stop offset="100%" stopColor={palette.scallopEnd} />
          </linearGradient>
        </defs>

        {/* Layer 1: Expanding Soft Circle */}
        <g ref={layer1Ref} opacity="0">
          <circle cx="0" cy="0" r="100" fill={`url(#${grad1Id})`} />
        </g>

        {/* Layer 2: Rotating Plush Rounded Diamond / Squircle-Square */}
        <g ref={layer2Ref} opacity="0">
          <rect
            x="-100"
            y="-100"
            width="200"
            height="200"
            rx="30"
            ry="30"
            fill={`url(#${grad2Id})`}
          />
        </g>

        {/* Layer 3: Rotating 12-Scallop Wavy Cookie/Flower Seal framing the Live UI Portal */}
        <g ref={layer3Ref} opacity="0">
          <path d={SCALLOP_12_PATH} fill={`url(#${grad3Id})`} />
        </g>
      </svg>
    </div>
  );
};
