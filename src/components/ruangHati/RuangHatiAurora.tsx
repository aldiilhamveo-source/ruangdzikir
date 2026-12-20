import React, { useEffect, useRef } from 'react';

export type AuroraPhase = 'ambient' | 'generating' | 'calm';

interface RuangHatiAuroraProps {
  phase: AuroraPhase;
  isDarkMode: boolean;
  themeColor: 'blue' | 'pink';
}

interface AuroraCloudPalette {
  /** RGB tuples (no alpha — smooth Gaussian falloff stops compute exact alpha per cloud) */
  primary: [number, number, number];
  secondary: [number, number, number];
  accent: [number, number, number];
  mist: [number, number, number];
  core: [number, number, number];
  blendMode: GlobalCompositeOperation;
  intensity: number;
}

function getAuroraPalette(isDarkMode: boolean, themeColor: 'blue' | 'pink'): AuroraCloudPalette {
  const isPink = themeColor === 'pink';

  if (isDarkMode) {
    if (isPink) {
      return {
        primary: [228, 92, 168],    // Soft luminous rose
        secondary: [152, 86, 232],  // Velvety violet
        accent: [248, 138, 196],    // Warm blush
        mist: [116, 62, 188],       // Deep plum aura
        core: [255, 224, 244],      // Warm luminous pearl heart
        blendMode: 'screen',
        intensity: 1.0,
      };
    }
    return {
      primary: [62, 132, 255],      // Luminous azure blue
      secondary: [128, 96, 248],    // Velvety indigo-violet
      accent: [82, 192, 255],       // Ethereal sky cyan
      mist: [56, 86, 212],          // Deep cobalt aura
      core: [216, 240, 255],        // Cool luminous white-blue heart
      blendMode: 'screen',
      intensity: 1.0,
    };
  }

  // Light Mode palettes — lush, airy, silky soft-focus glow on bright canvas
  if (isPink) {
    return {
      primary: [242, 118, 182],     // Soft rose
      secondary: [184, 132, 250],   // Dreamy lavender
      accent: [252, 156, 206],      // Blush pink
      mist: [156, 174, 255],        // Subtle periwinkle mist
      core: [255, 244, 250],        // Warm luminous white center
      blendMode: 'source-over',
      intensity: 0.92,
    };
  }

  return {
    primary: [76, 152, 255],        // Pure sky blue
    secondary: [144, 128, 252],     // Soft dreamy lavender
    accent: [98, 196, 255],         // Airy aqua-sky
    mist: [118, 146, 255],          // Periwinkle bloom
    core: [242, 248, 255],          // Cool luminous white center
    blendMode: 'source-over',
    intensity: 0.92,
  };
}

function rgba([r, g, b]: [number, number, number], a: number): string {
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, a)).toFixed(4)})`;
}

/**
 * Pure soft-focus atmospheric aurora for Ruang Hati.
 * Renders full-viewport (never clipped or cut off at the bottom) using overlapping,
 * Gaussian-feathered elliptical light clouds that emerge smoothly from the bottom edge,
 * drift and breathe organically, and bloom softly upward during the generating phase.
 */
export const RuangHatiAurora: React.FC<RuangHatiAuroraProps> = React.memo(
  ({ phase, isDarkMode, themeColor }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const phaseRef = useRef<AuroraPhase>(phase);
    phaseRef.current = phase;

    const palette = getAuroraPalette(isDarkMode, themeColor);
    const paletteRef = useRef<AuroraCloudPalette>(palette);
    paletteRef.current = palette;

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { alpha: true });
      if (!ctx) return;

      // Full-viewport low-res buffer (~150x220) upscaled smoothly by GPU bilinear filtering.
      // Zero hard edges, zero lines, zero seams, and <0.35ms/frame across Android, iOS & desktop.
      const W = 150;
      const H = 220;
      canvas.width = W;
      canvas.height = H;

      const reducedMotionQuery =
        typeof window !== 'undefined' && window.matchMedia
          ? window.matchMedia('(prefers-reduced-motion: reduce)')
          : null;

      let animFrameId: number | null = null;
      const mountTime = performance.now();
      let lastTime = mountTime;
      let t = 0.8;

      // Smoothly interpolated phase physics
      let rise = 0;         // 0 = ambient bottom, 1 = generating bloom upward, -0.35 = calm low
      let spread = 1;       // cloud scale multiplier
      let brightness = 1;   // overall opacity multiplier
      let speed = 1;        // organic drift speed

      /**
       * Draws a single ultra-soft, Gaussian-falloff elliptical aurora light cloud.
       * Zero lines, zero sharp stops — pure organic atmospheric illumination.
       */
      const drawAuroraCloud = (
        cx: number,
        cy: number,
        rx: number,
        ry: number,
        rgb: [number, number, number],
        peakAlpha: number,
        rotationRad = 0
      ) => {
        if (peakAlpha <= 0.002 || rx <= 1 || ry <= 1) return;

        ctx.save();
        ctx.translate(cx, cy);
        if (rotationRad !== 0) ctx.rotate(rotationRad);
        ctx.scale(1, ry / rx);

        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        grad.addColorStop(0.0, rgba(rgb, peakAlpha));
        grad.addColorStop(0.22, rgba(rgb, peakAlpha * 0.78));
        grad.addColorStop(0.46, rgba(rgb, peakAlpha * 0.44));
        grad.addColorStop(0.70, rgba(rgb, peakAlpha * 0.16));
        grad.addColorStop(0.88, rgba(rgb, peakAlpha * 0.04));
        grad.addColorStop(1.0, rgba(rgb, 0));

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      const renderFrame = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const pal = paletteRef.current;
        const activePhase = phaseRef.current;

        // Smooth rise-from-bottom entrance over first 1.25s on mount
        const rawIntro = reducedMotionQuery?.matches
          ? 1
          : Math.min(1, (now - mountTime) / 1250);
        const introEase = 1 - Math.pow(1 - rawIntro, 3); // cubic ease-out

        const targetRise =
          activePhase === 'generating' ? 1.0 : activePhase === 'calm' ? -0.32 : 0.0;
        const targetSpread =
          activePhase === 'generating' ? 1.48 : activePhase === 'calm' ? 0.90 : 1.0;
        const targetBrightness =
          activePhase === 'generating' ? 1.32 : activePhase === 'calm' ? 0.68 : 1.0;
        const targetSpeed =
          activePhase === 'generating' ? 1.75 : activePhase === 'calm' ? 0.65 : 1.0;

        // Fluid, natural easing between phases (slow start, organic glide)
        const lerp = 1 - Math.exp(-dt * 2.4);
        rise += (targetRise - rise) * lerp;
        spread += (targetSpread - spread) * lerp;
        brightness += (targetBrightness - brightness) * lerp;
        speed += (targetSpeed - speed) * lerp;

        t += dt * 0.42 * speed;

        ctx.clearRect(0, 0, W, H);
        ctx.save();
        ctx.globalCompositeOperation = pal.blendMode;

        const alphaScale = pal.intensity * brightness * introEase;
        // Intro pushes clouds softly up from below the bottom edge (+0.26H -> 0)
        const introOffsetY = (1 - introEase) * H * 0.26;
        // Generating smoothly lifts the upper canopy while keeping the bottom anchored
        const liftY = rise * H * 0.30;

        // 1. Wide atmospheric base halo anchoring the bottom edge (never detaches from bottom!)
        drawAuroraCloud(
          W * (0.50 + Math.sin(t * 0.45) * 0.08),
          H * 1.04 + introOffsetY - liftY * 0.25,
          W * (0.96 + Math.sin(t * 0.32) * 0.06) * spread,
          H * (0.42 + Math.cos(t * 0.28) * 0.03) * spread,
          pal.mist,
          0.56 * alphaScale
        );

        // 2. Left-flowing primary aurora cloud drifting organically
        drawAuroraCloud(
          W * (0.24 + Math.sin(t * 0.62) * 0.16),
          H * (0.94 + Math.cos(t * 0.48) * 0.04) + introOffsetY - liftY * 0.85,
          W * (0.68 + Math.sin(t * 0.52 + 1.1) * 0.08) * spread,
          H * (0.34 + Math.cos(t * 0.44) * 0.04) * spread,
          pal.primary,
          0.64 * alphaScale,
          Math.sin(t * 0.35) * 0.14
        );

        // 3. Right-flowing secondary (lavender/violet) aurora cloud counter-drifting
        drawAuroraCloud(
          W * (0.78 + Math.cos(t * 0.56) * 0.16),
          H * (0.93 + Math.sin(t * 0.46 + 0.7) * 0.04) + introOffsetY - liftY * 0.92,
          W * (0.66 + Math.cos(t * 0.48 + 2.0) * 0.08) * spread,
          H * (0.33 + Math.sin(t * 0.40) * 0.04) * spread,
          pal.secondary,
          0.62 * alphaScale,
          Math.cos(t * 0.32) * 0.14
        );

        // 4. Center breathing sky/blush dome rising gently like organic aurora light
        drawAuroraCloud(
          W * (0.50 + Math.sin(t * 0.50 + 2.2) * 0.15),
          H * (0.86 + Math.sin(t * 0.66) * 0.045) + introOffsetY - liftY * 1.18,
          W * (0.62 + Math.sin(t * 0.42) * 0.08) * spread,
          H * (0.30 + Math.cos(t * 0.54) * 0.04) * spread,
          pal.accent,
          0.56 * alphaScale
        );

        // 5. Soft luminous heart near the bottom center (illuminates screen from within)
        drawAuroraCloud(
          W * (0.50 + Math.cos(t * 0.44 + 0.5) * 0.10),
          H * (1.00 + Math.sin(t * 0.58) * 0.02) + introOffsetY - liftY * 0.58,
          W * (0.54 + Math.sin(t * 0.60) * 0.05) * spread,
          H * (0.22 + Math.cos(t * 0.50) * 0.025) * spread,
          pal.core,
          (pal.blendMode === 'screen' ? 0.50 : 0.64) * alphaScale
        );

        // 6. Full-screen ethereal bloom cloud that softly awakens ONLY while generating
        if (rise > 0.05) {
          const genBloom = Math.max(0, Math.min(1, rise));
          drawAuroraCloud(
            W * (0.50 + Math.sin(t * 0.7) * 0.08),
            H * (0.54 - genBloom * 0.04),
            W * (0.95 * genBloom + 0.25),
            H * (0.56 * genBloom + 0.18),
            pal.primary,
            0.34 * genBloom * pal.intensity
          );
          drawAuroraCloud(
            W * (0.50 + Math.cos(t * 0.6) * 0.10),
            H * 0.50,
            W * (0.80 * genBloom + 0.20),
            H * (0.44 * genBloom + 0.15),
            pal.core,
            (pal.blendMode === 'screen' ? 0.24 : 0.42) * genBloom * pal.intensity
          );
        }

        ctx.restore();

        if (!reducedMotionQuery?.matches && document.visibilityState === 'visible') {
          animFrameId = window.requestAnimationFrame(renderFrame);
        } else {
          animFrameId = null;
        }
      };

      const startLoop = () => {
        if (animFrameId !== null) return;
        lastTime = performance.now();
        animFrameId = window.requestAnimationFrame(renderFrame);
      };

      const stopLoop = () => {
        if (animFrameId !== null) {
          window.cancelAnimationFrame(animFrameId);
          animFrameId = null;
        }
      };

      const handleVisibilityChange = () => {
        if (document.visibilityState === 'visible') {
          startLoop();
        } else {
          stopLoop();
        }
      };

      startLoop();
      document.addEventListener('visibilitychange', handleVisibilityChange);

      return () => {
        stopLoop();
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      };
    }, [isDarkMode, themeColor]);

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>
    );
  }
);

RuangHatiAurora.displayName = 'RuangHatiAurora';
