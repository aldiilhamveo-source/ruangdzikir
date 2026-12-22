import React, { useEffect, useMemo, useRef, useState } from 'react';
import { EmotionId } from '../../data/ruangHatiContextEngine';
import { getCompletionAtmosphereForMood } from '../../data/ruangHatiCompletionEngine';
import {
  boostSaturation,
  getMoodCloudPalette,
  lerpRgb,
  MoodCloudPalette,
  RGB,
} from './RuangHatiMoodBlob';
import { useDemandingMonitor, usePerformanceConfig } from '../../performance';

export type AuroraPhase = 'ambient' | 'generating' | 'breathing' | 'calm' | 'complete';

interface RuangHatiAuroraProps {
  phase: AuroraPhase;
  isDarkMode: boolean;
  themeColor: 'blue' | 'pink';
  mood?: EmotionId | null;
  /** Optional 0..1 intensity hint during 'generating' (bloom transitions smoothly on GPU) */
  processingIntensity?: number;
}

interface AuroraThemeGradients {
  orb1: string;
  orb2: string;
  orb3: string;
  orb4: string;
  orb5: string;
  orb6: string;
}

/**
 * Generates a mathematically Gaussian 6-stop radial-gradient light cloud whose alpha
 * decays smoothly to 0% well before the element edge (74%).
 * This produces genuine ultra-soft atmospheric clouds with ZERO CSS filter: blur()
 * passes and ZERO mix-blend-mode framebuffer readbacks — preventing Android GPU
 * tile-eviction flicker and iOS first-frame blur allocation stutters.
 */
function buildGaussianCloud(
  r: number,
  g: number,
  b: number,
  peakAlpha: number,
  midR: number,
  midG: number,
  midB: number,
  rx = 50,
  ry = 50,
  cx = 50,
  cy = 50
): string {
  const a0 = Number(peakAlpha.toFixed(3));
  const a1 = Number((peakAlpha * 0.78).toFixed(3));
  const a2 = Number((peakAlpha * 0.48).toFixed(3));
  const a3 = Number((peakAlpha * 0.22).toFixed(3));
  const a4 = Number((peakAlpha * 0.07).toFixed(3));

  return `radial-gradient(ellipse ${rx}% ${ry}% at ${cx}% ${cy}%, rgba(${r}, ${g}, ${b}, ${a0}) 0%, rgba(${r}, ${g}, ${b}, ${a1}) 18%, rgba(${midR}, ${midG}, ${midB}, ${a2}) 36%, rgba(${midR}, ${midG}, ${midB}, ${a3}) 52%, rgba(${midR}, ${midG}, ${midB}, ${a4}) 64%, rgba(${midR}, ${midG}, ${midB}, 0) 74%)`;
}

function getFallbackPalette(isDarkMode: boolean, themeColor: 'blue' | 'pink'): MoodCloudPalette {
  const isPink = themeColor === 'pink';
  if (isDarkMode) {
    return isPink
      ? {
          crown: [246, 108, 156],
          mid: [176, 98, 250],
          lower: [132, 72, 204],
        }
      : {
          crown: [82, 156, 255],
          mid: [132, 106, 255],
          lower: [64, 118, 242],
        };
  }
  return isPink
    ? {
        crown: [242, 112, 168],
        mid: [192, 138, 252],
        lower: [255, 198, 228],
      }
    : {
        crown: [74, 150, 255],
        mid: [146, 128, 255],
        lower: [174, 222, 255],
      };
}

function getTargetPalette(
  mood: EmotionId | null,
  isDarkMode: boolean,
  themeColor: 'blue' | 'pink'
): MoodCloudPalette {
  if (!mood) {
    return getFallbackPalette(isDarkMode, themeColor);
  }
  return getMoodCloudPalette(mood, isDarkMode);
}

/**
 * Builds 6 harmonized Gaussian aurora light clouds directly from the active cloud mood palette
 * with clean pastel chroma enhancement so the background aurora always glows clearly and
 * harmoniously with the cloud across every question and screen (never dull or gray).
 */
function buildAuroraGradientsFromPalette(
  palette: MoodCloudPalette,
  isDarkMode: boolean
): AuroraThemeGradients {
  const crown = boostSaturation(palette.crown, isDarkMode ? 1.16 : 1.24);
  const mid = boostSaturation(palette.mid, isDarkMode ? 1.14 : 1.22);
  const lower = boostSaturation(palette.lower, isDarkMode ? 1.12 : 1.18);

  if (isDarkMode) {
    const luminousMist: RGB = lerpRgb(crown, [242, 242, 246], 0.2);
    const pearlCore: RGB = lerpRgb(crown, [250, 250, 252], 0.32);
    const crownMid: RGB = lerpRgb(crown, mid, 0.42);
    const canopyTone: RGB = lerpRgb(crown, mid, 0.28);

    return {
      // Broad primary mood cloud drifting across lower-left & center
      orb1: buildGaussianCloud(
        crown[0],
        crown[1],
        crown[2],
        0.48,
        mid[0],
        mid[1],
        mid[2],
        52,
        48,
        48,
        50
      ),
      // Velvety counter-drifting harmony cloud from right
      orb2: buildGaussianCloud(
        crownMid[0],
        crownMid[1],
        crownMid[2],
        0.42,
        lower[0],
        lower[1],
        lower[2],
        50,
        52,
        52,
        48
      ),
      // Luminous accent cloud gliding organically through lower-mid center
      orb3: buildGaussianCloud(
        luminousMist[0],
        luminousMist[1],
        luminousMist[2],
        0.36,
        mid[0],
        mid[1],
        mid[2],
        48,
        48,
        50,
        50
      ),
      // Deep wide atmospheric wash
      orb4: buildGaussianCloud(
        mid[0],
        mid[1],
        mid[2],
        0.32,
        lower[0],
        lower[1],
        lower[2],
        54,
        48,
        48,
        50
      ),
      // Soft luminous inner pocket
      orb5: buildGaussianCloud(
        pearlCore[0],
        pearlCore[1],
        pearlCore[2],
        0.26,
        crown[0],
        crown[1],
        crown[2],
        46,
        46,
        50,
        50
      ),
      // Ethereal upper canopy halo
      orb6: buildGaussianCloud(
        canopyTone[0],
        canopyTone[1],
        canopyTone[2],
        0.3,
        lower[0],
        lower[1],
        lower[2],
        52,
        48,
        50,
        50
      ),
    };
  }

  // Light Mode — Luminous, pure, airy overlapping watercolor clouds matched cleanly to the cloud mood
  const crownMid: RGB = lerpRgb(crown, mid, 0.35);
  const softMist: RGB = lerpRgb(mid, lower, 0.36);
  const airyGlow: RGB = lerpRgb(mid, lower, 0.55);
  const canopyGlow: RGB = lerpRgb(crown, mid, 0.42);

  return {
    orb1: buildGaussianCloud(
      crown[0],
      crown[1],
      crown[2],
      0.44,
      mid[0],
      mid[1],
      mid[2],
      52,
      48,
      48,
      50
    ),
    orb2: buildGaussianCloud(
      crownMid[0],
      crownMid[1],
      crownMid[2],
      0.4,
      mid[0],
      mid[1],
      mid[2],
      50,
      52,
      52,
      48
    ),
    orb3: buildGaussianCloud(
      mid[0],
      mid[1],
      mid[2],
      0.4,
      lower[0],
      lower[1],
      lower[2],
      48,
      48,
      50,
      50
    ),
    orb4: buildGaussianCloud(
      softMist[0],
      softMist[1],
      softMist[2],
      0.32,
      lower[0],
      lower[1],
      lower[2],
      54,
      48,
      48,
      50
    ),
    orb5: buildGaussianCloud(
      airyGlow[0],
      airyGlow[1],
      airyGlow[2],
      0.42,
      mid[0],
      mid[1],
      mid[2],
      46,
      46,
      50,
      50
    ),
    orb6: buildGaussianCloud(
      canopyGlow[0],
      canopyGlow[1],
      canopyGlow[2],
      0.32,
      lower[0],
      lower[1],
      lower[2],
      52,
      48,
      50,
      50
    ),
  };
}

function palettesEqual(a: MoodCloudPalette, b: MoodCloudPalette): boolean {
  return (
    a.crown[0] === b.crown[0] &&
    a.crown[1] === b.crown[1] &&
    a.crown[2] === b.crown[2] &&
    a.mid[0] === b.mid[0] &&
    a.mid[1] === b.mid[1] &&
    a.mid[2] === b.mid[2] &&
    a.lower[0] === b.lower[0] &&
    a.lower[1] === b.lower[1] &&
    a.lower[2] === b.lower[2]
  );
}

/**
 * Fluid AI-style ambient aurora built from 6 independent overlapping Gaussian
 * radial-gradient light clouds animated strictly on GPU compositor properties
 * (transform: translate3d/scale/rotate + opacity).
 * Dynamically harmonizes its color palette with the active cloud mood with smooth
 * self-settling RGB interpolation when the mood changes.
 * Zero CSS blur filters, zero border-radius/background-position repaints,
 * zero mix-blend-mode readbacks — silky 60/120fps and flicker-free on both iOS & Android.
 */
export const RuangHatiAurora: React.FC<RuangHatiAuroraProps> = React.memo(
  ({ phase, isDarkMode, themeColor, mood = null }) => {
    const perfConfig = usePerformanceConfig();
    useDemandingMonitor(perfConfig.enableAuroraMotion, 'ruang-hati-aurora');

    const targetPalette = useMemo(
      () => getTargetPalette(mood, isDarkMode, themeColor),
      [mood, isDarkMode, themeColor]
    );

    const [renderedPalette, setRenderedPalette] = useState<MoodCloudPalette>(targetPalette);
    const currentPaletteRef = useRef<MoodCloudPalette>(targetPalette);
    const enableRgbGlideRef = useRef<boolean>(perfConfig.enableAuroraRgbGlide);
    enableRgbGlideRef.current = perfConfig.enableAuroraRgbGlide;

    // Smooth ~520ms cubic-out RGB glide on HIGH/MEDIUM; instant zero-RAF update on LOW/MINIMAL/reduced-motion
    useEffect(() => {
      const from = currentPaletteRef.current;
      const to = targetPalette;
      if (palettesEqual(from, to)) return;

      if (!enableRgbGlideRef.current) {
        currentPaletteRef.current = to;
        setRenderedPalette(to);
        return;
      }

      let rafId = 0;
      const startedAt = performance.now();
      const durationMs = 520;

      const step = (now: number) => {
        const raw = Math.min(1, (now - startedAt) / durationMs);
        const eased = 1 - Math.pow(1 - raw, 3);
        const next: MoodCloudPalette =
          raw >= 1
            ? to
            : {
                crown: lerpRgb(from.crown, to.crown, eased),
                mid: lerpRgb(from.mid, to.mid, eased),
                lower: lerpRgb(from.lower, to.lower, eased),
              };

        currentPaletteRef.current = next;
        setRenderedPalette(next);

        if (raw < 1) {
          rafId = window.requestAnimationFrame(step);
        }
      };

      rafId = window.requestAnimationFrame(step);
      return () => window.cancelAnimationFrame(rafId);
    }, [targetPalette]);

    const gradients = useMemo(
      () => buildAuroraGradientsFromPalette(renderedPalette, isDarkMode),
      [renderedPalette, isDarkMode]
    );

    // Phase & mood atmospheric framing (single smooth GPU compositor transition —
    // zero per-frame React re-renders during generating!)
    const stageStyle = useMemo<React.CSSProperties>(() => {
      if (phase === 'generating') {
        return {
          opacity: 1,
          transform: 'translate3d(0, -14%, 0) scale(1.24)',
          transition:
            'transform 2350ms cubic-bezier(0.32, 0, 0.24, 1), opacity 1400ms ease-out',
        };
      }

      if (phase === 'breathing') {
        return {
          opacity: isDarkMode ? 0.84 : 0.88,
          transform: 'translate3d(0, -4%, 0) scale(1.06)',
          transition:
            'transform 1600ms cubic-bezier(0.22, 1, 0.36, 1), opacity 1200ms ease-out',
        };
      }

      if (phase === 'calm') {
        return {
          opacity: isDarkMode ? 0.72 : 0.76,
          transform: 'translate3d(0, 6%, 0) scale(0.96)',
          transition:
            'transform 1200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 950ms ease-out',
        };
      }

      if (phase === 'complete') {
        const atmo = getCompletionAtmosphereForMood(mood);
        const clampedOpacity = Math.max(0.58, Math.min(1, atmo.brightness * 0.88));
        const shiftYPercent = Math.round(-atmo.rise * 24);
        const scaleVal = Number((0.96 + (atmo.spread - 1) * 0.55).toFixed(3));
        return {
          opacity: clampedOpacity,
          transform: `translate3d(0, ${shiftYPercent}%, 0) scale(${scaleVal})`,
          transition:
            'transform 1300ms cubic-bezier(0.22, 1, 0.36, 1), opacity 1000ms ease-out',
        };
      }

      // Default 'ambient' (Questions stage): rich, living, clearly visible behind chips
      return {
        opacity: isDarkMode ? 0.94 : 0.96,
        transform: 'translate3d(0, 0, 0) scale(1)',
        transition:
          'transform 1200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 900ms ease-out',
      };
    }, [phase, isDarkMode, mood]);

    // Upper ethereal canopy blooms gently during generating, breathing & luminous completion moods
    const upperCanopyStyle = useMemo<React.CSSProperties>(() => {
      let targetOpacity = 0.52;
      let durationMs = 1100;

      if (phase === 'generating') {
        targetOpacity = 1;
        durationMs = 2200;
      } else if (phase === 'breathing') {
        targetOpacity = 0.72;
        durationMs = 1400;
      } else if (phase === 'complete') {
        const atmo = getCompletionAtmosphereForMood(mood);
        targetOpacity = Math.max(0.32, Math.min(0.88, 0.44 + atmo.coreGlow * 2.1));
      } else if (phase === 'calm') {
        targetOpacity = 0.34;
      }

      return {
        position: 'absolute',
        inset: 0,
        opacity: targetOpacity,
        transition: `opacity ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
        pointerEvents: 'none',
      };
    }, [phase, mood]);

    const cloudCount = perfConfig.auroraCloudCount;
    const motionClass = (orbClass: string) =>
      perfConfig.enableAuroraMotion ? `rh-aurora-cloud ${orbClass}` : 'rh-aurora-cloud';

    return (
      <div aria-hidden="true" className="rh-aurora-viewport">
        <div className="rh-aurora-field" style={stageStyle}>
          {/* Cloud 1 — Primary color mass (rendered across ALL tiers including MINIMAL) */}
          <div
            className={motionClass('rh-aurora-orb-1')}
            style={{
              left: '-22%',
              bottom: '-22%',
              width: '104%',
              height: '76%',
              backgroundImage: gradients.orb1,
            }}
          />

          {/* Cloud 2 — Secondary harmonized mass (LOW, MEDIUM, HIGH) */}
          {cloudCount >= 2 && (
            <div
              className={motionClass('rh-aurora-orb-2')}
              style={{
                right: '-24%',
                bottom: '-18%',
                width: '102%',
                height: '78%',
                backgroundImage: gradients.orb2,
              }}
            />
          )}

          {/* Cloud 3 — Luminous accent cloud (MEDIUM, HIGH) */}
          {cloudCount >= 4 && (
            <div
              className={motionClass('rh-aurora-orb-3')}
              style={{
                left: '-2%',
                bottom: '-6%',
                width: '94%',
                height: '70%',
                backgroundImage: gradients.orb3,
              }}
            />
          )}

          {/* Cloud 4 — Wide atmospheric mist (HIGH only) */}
          {cloudCount >= 6 && (
            <div
              className={motionClass('rh-aurora-orb-4')}
              style={{
                left: '-16%',
                top: '14%',
                width: '126%',
                height: '78%',
                backgroundImage: gradients.orb4,
              }}
            />
          )}

          {/* Cloud 5 — Agile warm/pearl core pocket (HIGH only) */}
          {cloudCount >= 6 && (
            <div
              className={motionClass('rh-aurora-orb-5')}
              style={{
                left: '10%',
                bottom: '-14%',
                width: '82%',
                height: '62%',
                backgroundImage: gradients.orb5,
              }}
            />
          )}

          {/* Cloud 6 — Ethereal upper canopy halo (MEDIUM, HIGH) */}
          {cloudCount >= 4 && (
            <div style={upperCanopyStyle}>
              <div
                className={motionClass('rh-aurora-orb-6')}
                style={{
                  left: '-6%',
                  top: '-14%',
                  width: '112%',
                  height: '72%',
                  backgroundImage: gradients.orb6,
                }}
              />
            </div>
          )}
        </div>
      </div>
    );
  }
);

RuangHatiAurora.displayName = 'RuangHatiAurora';
