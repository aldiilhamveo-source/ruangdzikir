import React, { useMemo } from 'react';
import { EmotionId } from '../../data/ruangHatiContextEngine';
import { getCompletionAtmosphereForMood } from '../../data/ruangHatiCompletionEngine';

export type AuroraPhase = 'ambient' | 'generating' | 'calm' | 'complete';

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

/**
 * Theme-calibrated Gaussian light clouds strictly aligned with Ruang Dzikir's
 * 4 native states (Blue Light, Blue Dark, Pink Light, Pink Dark).
 */
function getAuroraGradients(
  isDarkMode: boolean,
  themeColor: 'blue' | 'pink'
): AuroraThemeGradients {
  const isPink = themeColor === 'pink';

  if (isDarkMode) {
    if (isPink) {
      return {
        // Luminous rose primary cloud
        orb1: buildGaussianCloud(246, 108, 156, 0.44, 212, 64, 134, 52, 48, 48, 50),
        // Velvety orchid-violet counter cloud
        orb2: buildGaussianCloud(176, 98, 250, 0.38, 132, 72, 224, 50, 52, 52, 48),
        // Warm luminous blush accent
        orb3: buildGaussianCloud(255, 148, 198, 0.34, 236, 96, 152, 48, 48, 50, 50),
        // Deep plum atmospheric wash
        orb4: buildGaussianCloud(158, 72, 238, 0.28, 196, 76, 154, 54, 48, 48, 50),
        // Soft pearl-rose inner luminous pocket
        orb5: buildGaussianCloud(255, 206, 232, 0.26, 246, 120, 168, 46, 46, 50, 50),
        // Ethereal upper canopy halo
        orb6: buildGaussianCloud(238, 96, 148, 0.26, 168, 96, 240, 52, 48, 50, 50),
      };
    }

    // Blue Dark — Luminous cobalt, velvety indigo, ethereal sky cyan
    return {
      orb1: buildGaussianCloud(82, 156, 255, 0.44, 46, 114, 236, 52, 48, 48, 50),
      orb2: buildGaussianCloud(132, 106, 255, 0.38, 86, 100, 232, 50, 52, 52, 48),
      orb3: buildGaussianCloud(78, 202, 255, 0.34, 68, 146, 250, 48, 48, 50, 50),
      orb4: buildGaussianCloud(64, 118, 242, 0.28, 104, 98, 230, 54, 48, 48, 50),
      orb5: buildGaussianCloud(194, 234, 255, 0.24, 96, 168, 255, 46, 46, 50, 50),
      orb6: buildGaussianCloud(84, 154, 255, 0.26, 132, 110, 248, 52, 48, 50, 50),
    };
  }

  // Light Mode — Airy, clearly visible, silky overlapping clouds of colored light
  if (isPink) {
    return {
      orb1: buildGaussianCloud(242, 112, 168, 0.42, 240, 148, 196, 52, 48, 48, 50),
      orb2: buildGaussianCloud(192, 138, 252, 0.38, 210, 166, 254, 50, 52, 52, 48),
      orb3: buildGaussianCloud(255, 152, 202, 0.36, 248, 178, 216, 48, 48, 50, 50),
      orb4: buildGaussianCloud(226, 144, 228, 0.28, 202, 160, 248, 54, 48, 48, 50),
      orb5: buildGaussianCloud(255, 198, 228, 0.38, 246, 142, 192, 46, 46, 50, 50),
      orb6: buildGaussianCloud(242, 134, 188, 0.28, 198, 152, 250, 52, 48, 50, 50),
    };
  }

  // Blue Light — Pure sky azure, dreamy lavender-indigo, airy aqua-sky
  return {
    orb1: buildGaussianCloud(74, 150, 255, 0.40, 112, 176, 255, 52, 48, 48, 50),
    orb2: buildGaussianCloud(146, 128, 255, 0.36, 172, 158, 255, 50, 52, 52, 48),
    orb3: buildGaussianCloud(96, 202, 255, 0.36, 132, 212, 255, 48, 48, 50, 50),
    orb4: buildGaussianCloud(118, 154, 255, 0.28, 154, 146, 252, 54, 48, 48, 50),
    orb5: buildGaussianCloud(174, 222, 255, 0.38, 108, 172, 255, 46, 46, 50, 50),
    orb6: buildGaussianCloud(102, 166, 255, 0.28, 156, 142, 252, 52, 48, 50, 50),
  };
}

/**
 * Fluid AI-style ambient aurora built from 6 independent overlapping Gaussian
 * radial-gradient light clouds animated strictly on GPU compositor properties
 * (transform: translate3d/scale/rotate + opacity).
 * Zero CSS blur filters, zero border-radius/background-position repaints,
 * zero mix-blend-mode readbacks — silky 60/120fps and flicker-free on both iOS & Android.
 */
export const RuangHatiAurora: React.FC<RuangHatiAuroraProps> = React.memo(
  ({ phase, isDarkMode, themeColor, mood = null }) => {
    const gradients = useMemo(
      () => getAuroraGradients(isDarkMode, themeColor),
      [isDarkMode, themeColor]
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

    // Upper ethereal canopy blooms gently during generating & luminous completion moods
    const upperCanopyStyle = useMemo<React.CSSProperties>(() => {
      let targetOpacity = 0.52;
      let durationMs = 1100;

      if (phase === 'generating') {
        targetOpacity = 1;
        durationMs = 2200;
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

    return (
      <div aria-hidden="true" className="rh-aurora-viewport">
        <div className="rh-aurora-field" style={stageStyle}>
          {/* Cloud 1 — Broad primary color mass floating across lower-left & center */}
          <div
            className="rh-aurora-cloud rh-aurora-orb-1"
            style={{
              left: '-22%',
              bottom: '-22%',
              width: '104%',
              height: '76%',
              backgroundImage: gradients.orb1,
            }}
          />

          {/* Cloud 2 — Secondary lavender/orchid mass counter-drifting from right */}
          <div
            className="rh-aurora-cloud rh-aurora-orb-2"
            style={{
              right: '-24%',
              bottom: '-18%',
              width: '102%',
              height: '78%',
              backgroundImage: gradients.orb2,
            }}
          />

          {/* Cloud 3 — Luminous accent cloud gliding organically through lower-mid center */}
          <div
            className="rh-aurora-cloud rh-aurora-orb-3"
            style={{
              left: '-2%',
              bottom: '-6%',
              width: '94%',
              height: '70%',
              backgroundImage: gradients.orb3,
            }}
          />

          {/* Cloud 4 — Wide atmospheric mist slowly sweeping mid-screen */}
          <div
            className="rh-aurora-cloud rh-aurora-orb-4"
            style={{
              left: '-16%',
              top: '14%',
              width: '126%',
              height: '78%',
              backgroundImage: gradients.orb4,
            }}
          />

          {/* Cloud 5 — Agile warm/pearl core pocket weaving between primary & secondary */}
          <div
            className="rh-aurora-cloud rh-aurora-orb-5"
            style={{
              left: '10%',
              bottom: '-14%',
              width: '82%',
              height: '62%',
              backgroundImage: gradients.orb5,
            }}
          />

          {/* Cloud 6 — Ethereal upper canopy halo (blooms seamlessly when generating / completing) */}
          <div style={upperCanopyStyle}>
            <div
              className="rh-aurora-cloud rh-aurora-orb-6"
              style={{
                left: '-6%',
                top: '-14%',
                width: '112%',
                height: '72%',
                backgroundImage: gradients.orb6,
              }}
            />
          </div>
        </div>
      </div>
    );
  }
);

RuangHatiAurora.displayName = 'RuangHatiAurora';
