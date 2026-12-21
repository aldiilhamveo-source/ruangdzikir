import React, { useEffect, useRef } from 'react';

interface RuangHatiLiquidTransitionProps {
  /** Whether the nested multi-shape morph transition is currently active */
  active: boolean;
  themeColor: 'blue' | 'pink';
  isDarkMode: boolean;
  /** Fired right as the final shape surges across the viewport (audio resolution cue) */
  onExpansionClimax?: () => void;
  /** Fired the moment the final overlay achieves 100% viewport coverage so the result mounts underneath */
  onScreenCovered?: () => void;
  /** Fired after the full-screen overlay has smoothly dissolved away revealing the worship guide */
  onComplete?: () => void;
}

interface ShapeTransitionPalette {
  /** Shape 1 (Expanding Circle) — luminous soft theme glow */
  circleStart: string;
  circleEnd: string;
  /** Shape 2 (Rotating Rounded Diamond) — deep rich contrast theme layer */
  diamondStart: string;
  diamondEnd: string;
  /** Shape 3 (Rotating 12-Scallop Wavy Seal) — radiant theme accent */
  scallopStart: string;
  scallopEnd: string;
  /** Shape 4 (Rotating Soft Squircle -> Full-Screen Reveal Overlay) — seamless theme surface */
  squircleStart: string;
  squircleEnd: string;
  /** Exact matched CSS background for the final dissolving veil */
  overlayBg: string;
}

/**
 * Strictly preserves Ruang Dzikir's 4 native theme palettes
 * (Blue Light, Blue Dark, Pink Light, Pink Dark).
 * The reference video defines the exact 4-layer telescoping shape choreography,
 * while all colors adapt harmoniously to the user's active Ruang Dzikir theme.
 */
function getShapeTransitionPalette(
  isDarkMode: boolean,
  themeColor: 'blue' | 'pink'
): ShapeTransitionPalette {
  const isPink = themeColor === 'pink';

  if (isDarkMode) {
    if (isPink) {
      return {
        circleStart: '#F98AB1',
        circleEnd: '#E84A7F',
        diamondStart: '#230D2E',
        diamondEnd: '#14081B',
        scallopStart: '#FA73A0',
        scallopEnd: '#C83770',
        squircleStart: '#210D2B',
        squircleEnd: '#15081B',
        overlayBg:
          'linear-gradient(180deg, #210D2B 0%, #190B21 55%, #15081B 100%)',
      };
    }

    // Blue Dark
    return {
      circleStart: '#7BB5FF',
      circleEnd: '#3B84F2',
      diamondStart: '#0E1F47',
      diamondEnd: '#060E23',
      scallopStart: '#62A6FF',
      scallopEnd: '#2B6CE6',
      squircleStart: '#0D1C42',
      squircleEnd: '#07112B',
      overlayBg:
        'linear-gradient(180deg, #0D1C42 0%, #091532 55%, #07112B 100%)',
    };
  }

  if (isPink) {
    // Pink Light
    return {
      circleStart: '#FBCFE8',
      circleEnd: '#F472B6',
      diamondStart: '#7B1E4E',
      diamondEnd: '#4A1030',
      scallopStart: '#F9A8D4',
      scallopEnd: '#EC4899',
      squircleStart: '#FDF6FA',
      squircleEnd: '#F7E7F3',
      overlayBg:
        'linear-gradient(180deg, #FDF6FA 0%, #F9EFF7 58%, #F7E7F3 100%)',
    };
  }

  // Blue Light
  return {
    circleStart: '#BFDBFE',
    circleEnd: '#60A5FA',
    diamondStart: '#1B3F8A',
    diamondEnd: '#0F2454',
    scallopStart: '#93C5FD',
    scallopEnd: '#3B82F6',
    squircleStart: '#F4F9FF',
    squircleEnd: '#E8F1FF',
    overlayBg:
      'linear-gradient(180deg, #F4F9FF 0%, #EEF5FF 58%, #E8F1FF 100%)',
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
 * Pre-computed unit-100 plush superellipse squircle cushion matching frames 5-8 of reference video.
 */
const SQUIRCLE_CUSHION_PATH = (() => {
  const count = 40;
  const exp = 2 / 2.7; // Plush organic rounded-pillow superellipse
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
  return buildClosedSmoothPath(pts);
})();

/**
 * Reference-Matched 4-Layer Telescoping Shape Transition for Ruang Hati:
 * 1. Soft expanding Circle (accent glow)
 * 2. Rotating Rounded Diamond / Squircle-Square (deep theme contrast)
 * 3. Rotating 12-Scallop Wavy Cookie/Flower Circle (radiant theme accent)
 * 4. Rotating Soft Squircle Cushion expanding to full-screen theme overlay -> smooth opacity dissolve
 *
 * Pure GPU vector matrix transforms on requestAnimationFrame (zero blur filters, zero React re-renders,
 * zero flicker on Android & silky 60/120fps on iOS).
 */
export const RuangHatiLiquidTransition: React.FC<RuangHatiLiquidTransitionProps> = ({
  active,
  themeColor,
  isDarkMode,
  onExpansionClimax,
  onScreenCovered,
  onComplete,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const layer1Ref = useRef<SVGGElement | null>(null);
  const layer2Ref = useRef<SVGGElement | null>(null);
  const layer3Ref = useRef<SVGGElement | null>(null);
  const layer4Ref = useRef<SVGGElement | null>(null);
  const veilRef = useRef<HTMLDivElement | null>(null);

  const climaxCbRef = useRef(onExpansionClimax);
  const coveredCbRef = useRef(onScreenCovered);
  const completeCbRef = useRef(onComplete);

  climaxCbRef.current = onExpansionClimax;
  coveredCbRef.current = onScreenCovered;
  completeCbRef.current = onComplete;

  const palette = getShapeTransitionPalette(isDarkMode, themeColor);

  useEffect(() => {
    if (!active) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId: number | null = null;
    let climaxFired = false;
    let coveredFired = false;
    let completed = false;

    const svgEl = svgRef.current;
    const g1 = layer1Ref.current;
    const g2 = layer2Ref.current;
    const g3 = layer3Ref.current;
    const g4 = layer4Ref.current;
    const veilEl = veilRef.current;

    if (!svgEl || !g1 || !g2 || !g3 || !g4 || !veilEl) return;

    const vw = Math.max(320, window.innerWidth || 390);
    const vh = Math.max(480, window.innerHeight || 844);
    const cx = vw * 0.5;
    const cy = vh * 0.5;
    // Scale needed for a radius-100 unit shape to clear all 4 viewport corners with margin
    const coverScale = (Math.hypot(vw, vh) * 0.56) / 100;

    svgEl.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    svgEl.style.opacity = '1';
    veilEl.style.opacity = '0';

    if (prefersReducedMotion) {
      const startedAt = performance.now();
      const totalMs = 520;
      svgEl.style.opacity = '0';

      const tickReduced = (now: number) => {
        const elapsed = now - startedAt;
        if (elapsed < 220) {
          const p = clamp01(elapsed / 220);
          veilEl.style.opacity = String(p);
          if (p >= 0.65 && !climaxFired) {
            climaxFired = true;
            climaxCbRef.current?.();
          }
        } else {
          if (!coveredFired) {
            coveredFired = true;
            coveredCbRef.current?.();
          }
          const dissolve = clamp01((elapsed - 220) / (totalMs - 220));
          veilEl.style.opacity = String(1 - easeOutCubic(dissolve));
        }

        if (elapsed < totalMs) {
          rafId = window.requestAnimationFrame(tickReduced);
        } else if (!completed) {
          completed = true;
          completeCbRef.current?.();
        }
      };

      rafId = window.requestAnimationFrame(tickReduced);
      return () => {
        if (rafId !== null) window.cancelAnimationFrame(rafId);
      };
    }

    // Reference-video-matched 1.68s telescoping 4-shape cascade + 0.08s hold + 0.62s smooth dissolve
    const cascadeDurationMs = 1680;
    const holdCoverMs = 80;
    const dissolveDurationMs = 620;
    const totalDurationMs = cascadeDurationMs + holdCoverMs + dissolveDurationMs;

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

    const startedAt = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startedAt;

      if (elapsed <= cascadeDurationMs) {
        const t = clamp01(elapsed / cascadeDurationMs);

        // -----------------------------------------------------------------
        // SHAPE 1: Soft Circle expanding smoothly from center (t: 0.00 -> 0.42)
        // -----------------------------------------------------------------
        const p1 = clamp01(t / 0.42);
        const s1 = easeInOutCubic(p1) * coverScale * 1.12;
        const o1 = clamp01(p1 / 0.14);
        setGroupTransform(g1, s1, 0, o1);

        // -----------------------------------------------------------------
        // SHAPE 2: Rotating Rounded Diamond / Squircle-Square (t: 0.11 -> 0.58)
        // -----------------------------------------------------------------
        const p2 = clamp01((t - 0.11) / 0.47);
        const s2 = p2 > 0 ? easeInOutQuart(p2) * coverScale * 1.38 : 0;
        // Rotates smoothly counter-clockwise as seen in frames 2 -> 4 (38deg -> 11deg)
        const r2 = 38 - easeInOutCubic(p2) * 27;
        const o2 = clamp01(p2 / 0.12);
        setGroupTransform(g2, s2, r2, o2);

        // -----------------------------------------------------------------
        // SHAPE 3: Rotating 12-Scallop Wavy Cookie/Flower (t: 0.25 -> 0.78)
        // -----------------------------------------------------------------
        const p3 = clamp01((t - 0.25) / 0.53);
        const s3 = p3 > 0 ? easeInOutQuart(p3) * coverScale * 1.26 : 0;
        // Smooth graceful clockwise spin while scalloped waves surge past viewport edges
        const r3 = -10 + easeInOutCubic(p3) * 34;
        const o3 = clamp01(p3 / 0.10);
        setGroupTransform(g3, s3, r3, o3);

        // -----------------------------------------------------------------
        // SHAPE 4: Rotating Plush Squircle Cushion -> Full-Screen Cover (t: 0.46 -> 0.98)
        // -----------------------------------------------------------------
        const p4 = clamp01((t - 0.46) / 0.52);
        const s4 = p4 > 0 ? easeInOutQuart(p4) * coverScale * 1.36 : 0;
        // Plush tilted organic rotation sweeping gently toward full cover
        const r4 = 24 - easeInOutCubic(p4) * 30;
        const o4 = clamp01(p4 / 0.10);
        setGroupTransform(g4, s4, r4, o4);

        // Trigger warm audio bass resolution right as final shape surges across the viewport
        if (t >= 0.76 && !climaxFired) {
          climaxFired = true;
          climaxCbRef.current?.();
        }

        // Seamless lock-in to the full-screen theme veil as Shape 4 clears all 4 corners
        const veilAlpha = clamp01((t - 0.88) / 0.11);
        veilEl.style.opacity = veilAlpha.toFixed(3);
      } else if (elapsed <= cascadeDurationMs + holdCoverMs) {
        veilEl.style.opacity = '1';
        svgEl.style.opacity = '0';

        if (!climaxFired) {
          climaxFired = true;
          climaxCbRef.current?.();
        }
        if (!coveredFired) {
          coveredFired = true;
          coveredCbRef.current?.();
        }
      } else {
        if (!coveredFired) {
          coveredFired = true;
          coveredCbRef.current?.();
        }
        svgEl.style.opacity = '0';
        const dissolveP = clamp01(
          (elapsed - cascadeDurationMs - holdCoverMs) / dissolveDurationMs
        );
        veilEl.style.opacity = (1 - easeOutCubic(dissolveP)).toFixed(3);
      }

      if (elapsed < totalDurationMs) {
        rafId = window.requestAnimationFrame(tick);
      } else if (!completed) {
        completed = true;
        veilEl.style.opacity = '0';
        svgEl.style.opacity = '0';
        completeCbRef.current?.();
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 z-40 pointer-events-none overflow-hidden"
      style={{
        WebkitBackfaceVisibility: 'hidden',
        backfaceVisibility: 'hidden',
        transform: 'translate3d(0, 0, 0)',
      }}
    >
      {/* Seamless full-screen theme overlay (locks coverage at peak, dissolves smoothly to reveal guide) */}
      <div
        ref={veilRef}
        className="absolute inset-0"
        style={{
          background: palette.overlayBg,
          opacity: 0,
          willChange: 'opacity',
          WebkitBackfaceVisibility: 'hidden',
          backfaceVisibility: 'hidden',
        }}
      />

      {/* 4-Layer Nested Telescoping Vector Shapes (Circle -> Rounded Diamond -> 12-Scallop Seal -> Soft Squircle) */}
      <svg
        ref={svgRef}
        className="absolute inset-0 w-full h-full block"
        preserveAspectRatio="none"
        style={{
          opacity: 1,
          willChange: 'opacity',
          WebkitBackfaceVisibility: 'hidden',
          backfaceVisibility: 'hidden',
        }}
      >
        <defs>
          <linearGradient id="rhShape1Grad" x1="20%" y1="10%" x2="80%" y2="90%">
            <stop offset="0%" stopColor={palette.circleStart} />
            <stop offset="100%" stopColor={palette.circleEnd} />
          </linearGradient>

          <linearGradient id="rhShape2Grad" x1="15%" y1="15%" x2="85%" y2="85%">
            <stop offset="0%" stopColor={palette.diamondStart} />
            <stop offset="100%" stopColor={palette.diamondEnd} />
          </linearGradient>

          <linearGradient id="rhShape3Grad" x1="25%" y1="10%" x2="75%" y2="90%">
            <stop offset="0%" stopColor={palette.scallopStart} />
            <stop offset="100%" stopColor={palette.scallopEnd} />
          </linearGradient>

          <linearGradient id="rhShape4Grad" x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor={palette.squircleStart} />
            <stop offset="100%" stopColor={palette.squircleEnd} />
          </linearGradient>
        </defs>

        {/* Layer 1: Expanding Soft Circle */}
        <g ref={layer1Ref} opacity="0">
          <circle cx="0" cy="0" r="100" fill="url(#rhShape1Grad)" />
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
            fill="url(#rhShape2Grad)"
          />
        </g>

        {/* Layer 3: Rotating 12-Scallop Wavy Cookie/Flower Seal */}
        <g ref={layer3Ref} opacity="0">
          <path d={SCALLOP_12_PATH} fill="url(#rhShape3Grad)" />
        </g>

        {/* Layer 4: Rotating Soft Squircle Cushion expanding to full-screen cover */}
        <g ref={layer4Ref} opacity="0">
          <path d={SQUIRCLE_CUSHION_PATH} fill="url(#rhShape4Grad)" />
        </g>
      </svg>
    </div>
  );
};
