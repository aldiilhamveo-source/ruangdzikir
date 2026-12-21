import React, { useMemo } from 'react';
import { EmotionId } from '../../data/ruangHatiContextEngine';
import { getCompletionAtmosphereForMood } from '../../data/ruangHatiCompletionEngine';

export type AuroraPhase = 'ambient' | 'generating' | 'calm' | 'complete';

interface RuangHatiAuroraProps {
  phase: AuroraPhase;
  isDarkMode: boolean;
  themeColor: 'blue' | 'pink';
  mood?: EmotionId | null;
}

interface AuroraThemeGradients {
  orb1: string;
  orb2: string;
  orb3: string;
  orb4: string;
  orb5: string;
  orb6: string;
  blendMode: React.CSSProperties['mixBlendMode'];
}

/**
 * Multi-stop soft radial-gradient light clouds strictly aligned with Ruang Dzikir's
 * 4 native states (Blue Light, Blue Dark, Pink Light, Pink Dark).
 * Soft alpha falloffs fade cleanly to 0% before the layer bounds so no edges ever appear.
 */
function getAuroraGradients(
  isDarkMode: boolean,
  themeColor: 'blue' | 'pink'
): AuroraThemeGradients {
  const isPink = themeColor === 'pink';

  if (isDarkMode) {
    if (isPink) {
      return {
        // Luminous rose
        orb1: 'radial-gradient(ellipse 68% 64% at 45% 48%, rgba(244, 101, 149, 0.58) 0%, rgba(232, 74, 127, 0.32) 38%, rgba(190, 56, 134, 0.12) 64%, rgba(190, 56, 134, 0) 78%)',
        // Velvety orchid-violet
        orb2: 'radial-gradient(ellipse 66% 70% at 54% 46%, rgba(168, 85, 247, 0.52) 0%, rgba(139, 92, 246, 0.28) 40%, rgba(107, 56, 188, 0.1) 66%, rgba(107, 56, 188, 0) 80%)',
        // Warm luminous blush
        orb3: 'radial-gradient(ellipse 64% 62% at 50% 52%, rgba(251, 138, 188, 0.48) 0%, rgba(244, 101, 149, 0.24) 42%, rgba(244, 101, 149, 0) 76%)',
        // Deep plum atmospheric wash
        orb4: 'radial-gradient(ellipse 72% 66% at 48% 50%, rgba(147, 51, 234, 0.40) 0%, rgba(192, 68, 148, 0.20) 44%, rgba(192, 68, 148, 0) 78%)',
        // Soft pearl-rose inner pocket
        orb5: 'radial-gradient(ellipse 60% 58% at 50% 50%, rgba(255, 198, 226, 0.42) 0%, rgba(247, 116, 160, 0.20) 44%, rgba(247, 116, 160, 0) 76%)',
        // Ethereal upper canopy halo
        orb6: 'radial-gradient(ellipse 70% 64% at 50% 50%, rgba(236, 85, 136, 0.36) 0%, rgba(164, 92, 238, 0.18) 46%, rgba(164, 92, 238, 0) 78%)',
        blendMode: 'screen',
      };
    }

    // Blue Dark — Luminous cobalt, velvety indigo, ethereal sky cyan
    return {
      orb1: 'radial-gradient(ellipse 68% 64% at 46% 48%, rgba(78, 149, 255, 0.58) 0%, rgba(47, 124, 246, 0.32) 38%, rgba(36, 88, 204, 0.12) 64%, rgba(36, 88, 204, 0) 78%)',
      orb2: 'radial-gradient(ellipse 66% 70% at 54% 46%, rgba(124, 96, 250, 0.52) 0%, rgba(92, 108, 242, 0.28) 40%, rgba(62, 76, 196, 0.10) 66%, rgba(62, 76, 196, 0) 80%)',
      orb3: 'radial-gradient(ellipse 64% 62% at 50% 52%, rgba(72, 192, 255, 0.46) 0%, rgba(78, 149, 255, 0.22) 42%, rgba(78, 149, 255, 0) 76%)',
      orb4: 'radial-gradient(ellipse 72% 66% at 48% 50%, rgba(56, 108, 238, 0.42) 0%, rgba(98, 92, 228, 0.20) 44%, rgba(98, 92, 228, 0) 78%)',
      orb5: 'radial-gradient(ellipse 60% 58% at 50% 50%, rgba(186, 230, 255, 0.40) 0%, rgba(92, 162, 255, 0.20) 44%, rgba(92, 162, 255, 0) 76%)',
      orb6: 'radial-gradient(ellipse 70% 64% at 50% 50%, rgba(78, 149, 255, 0.36) 0%, rgba(128, 104, 248, 0.18) 46%, rgba(128, 104, 248, 0) 78%)',
      blendMode: 'screen',
    };
  }

  // Light Mode — Airy, clearly visible, silky overlapping clouds of colored light
  if (isPink) {
    return {
      orb1: 'radial-gradient(ellipse 68% 64% at 46% 48%, rgba(242, 108, 164, 0.52) 0%, rgba(238, 134, 184, 0.30) 38%, rgba(244, 174, 212, 0.12) 64%, rgba(244, 174, 212, 0) 78%)',
      orb2: 'radial-gradient(ellipse 66% 70% at 54% 46%, rgba(188, 132, 252, 0.48) 0%, rgba(206, 156, 252, 0.26) 40%, rgba(218, 182, 255, 0.10) 66%, rgba(218, 182, 255, 0) 80%)',
      orb3: 'radial-gradient(ellipse 64% 62% at 50% 52%, rgba(255, 148, 198, 0.48) 0%, rgba(248, 172, 212, 0.24) 42%, rgba(248, 172, 212, 0) 76%)',
      orb4: 'radial-gradient(ellipse 72% 66% at 48% 50%, rgba(224, 136, 224, 0.36) 0%, rgba(196, 152, 248, 0.18) 44%, rgba(196, 152, 248, 0) 78%)',
      orb5: 'radial-gradient(ellipse 60% 58% at 50% 50%, rgba(255, 196, 226, 0.50) 0%, rgba(244, 132, 186, 0.22) 44%, rgba(244, 132, 186, 0) 76%)',
      orb6: 'radial-gradient(ellipse 70% 64% at 50% 50%, rgba(240, 126, 182, 0.38) 0%, rgba(192, 142, 250, 0.18) 46%, rgba(192, 142, 250, 0) 78%)',
      blendMode: 'normal',
    };
  }

  // Blue Light — Pure sky azure, dreamy lavender-indigo, airy aqua-sky
  return {
    orb1: 'radial-gradient(ellipse 68% 64% at 46% 48%, rgba(72, 148, 255, 0.50) 0%, rgba(102, 168, 255, 0.28) 38%, rgba(146, 194, 255, 0.12) 64%, rgba(146, 194, 255, 0) 78%)',
    orb2: 'radial-gradient(ellipse 66% 70% at 54% 46%, rgba(142, 124, 255, 0.46) 0%, rgba(164, 148, 255, 0.25) 40%, rgba(188, 176, 255, 0.10) 66%, rgba(188, 176, 255, 0) 80%)',
    orb3: 'radial-gradient(ellipse 64% 62% at 50% 52%, rgba(92, 198, 255, 0.46) 0%, rgba(124, 206, 255, 0.22) 42%, rgba(124, 206, 255, 0) 76%)',
    orb4: 'radial-gradient(ellipse 72% 66% at 48% 50%, rgba(114, 150, 255, 0.36) 0%, rgba(148, 138, 252, 0.18) 44%, rgba(148, 138, 252, 0) 78%)',
    orb5: 'radial-gradient(ellipse 60% 58% at 50% 50%, rgba(168, 218, 255, 0.48) 0%, rgba(96, 164, 255, 0.22) 44%, rgba(96, 164, 255, 0) 76%)',
    orb6: 'radial-gradient(ellipse 70% 64% at 50% 50%, rgba(96, 162, 255, 0.36) 0%, rgba(150, 134, 252, 0.18) 46%, rgba(150, 134, 252, 0) 78%)',
    blendMode: 'normal',
  };
}

/**
 * Fluid AI-style ambient aurora built from 6 independent overlapping radial-gradient
 * light clouds animated continuously via GPU-friendly CSS keyframes.
 * Zero wave lines, zero SVG paths, zero static wallpaper gradients.
 */
export const RuangHatiAurora: React.FC<RuangHatiAuroraProps> = React.memo(
  ({ phase, isDarkMode, themeColor, mood = null }) => {
    const gradients = useMemo(
      () => getAuroraGradients(isDarkMode, themeColor),
      [isDarkMode, themeColor]
    );

    // Phase & mood atmospheric framing (smoothly adjusts elevation, spread, and intensity
    // without restarting or interrupting the 6 independent cloud animations)
    const stageStyle = useMemo<React.CSSProperties>(() => {
      if (phase === 'generating') {
        return {
          opacity: 1,
          transform: 'translate3d(0, -10%, 0) scale(1.16)',
        };
      }

      if (phase === 'calm') {
        return {
          opacity: isDarkMode ? 0.72 : 0.76,
          transform: 'translate3d(0, 6%, 0) scale(0.96)',
        };
      }

      if (phase === 'complete') {
        const atmo = getCompletionAtmosphereForMood(mood);
        const clampedOpacity = Math.max(0.58, Math.min(1, atmo.brightness * 0.88));
        const shiftYPercent = Math.round(-atmo.rise * 26); // positive rise lifts softly upward
        const scaleVal = Number((0.96 + (atmo.spread - 1) * 0.55).toFixed(3));
        return {
          opacity: clampedOpacity,
          transform: `translate3d(0, ${shiftYPercent}%, 0) scale(${scaleVal})`,
        };
      }

      // Default 'ambient' (Questions stage): rich, living, clearly visible behind chips
      return {
        opacity: isDarkMode ? 0.94 : 0.96,
        transform: 'translate3d(0, 0, 0) scale(1)',
      };
    }, [phase, isDarkMode, mood]);

    // Upper ethereal canopy blooms gently during generating & luminous completion moods
    const upperCanopyOpacity = useMemo(() => {
      if (phase === 'generating') return 0.95;
      if (phase === 'complete') {
        const atmo = getCompletionAtmosphereForMood(mood);
        return Math.max(0.32, Math.min(0.88, 0.44 + atmo.coreGlow * 2.1));
      }
      if (phase === 'calm') return 0.34;
      return 0.52;
    }, [phase, mood]);

    return (
      <div aria-hidden="true" className="rh-aurora-viewport">
        <div className="rh-aurora-field" style={stageStyle}>
          {/* Cloud 1 — Broad primary color mass floating across lower-left & center */}
          <div
            className="rh-aurora-cloud rh-aurora-orb-1"
            style={{
              left: '-14%',
              bottom: '-14%',
              width: '86%',
              height: '62%',
              backgroundImage: gradients.orb1,
              mixBlendMode: gradients.blendMode,
            }}
          />

          {/* Cloud 2 — Secondary lavender/orchid mass counter-drifting from right */}
          <div
            className="rh-aurora-cloud rh-aurora-orb-2"
            style={{
              right: '-16%',
              bottom: '-10%',
              width: '84%',
              height: '64%',
              backgroundImage: gradients.orb2,
              mixBlendMode: gradients.blendMode,
            }}
          />

          {/* Cloud 3 — Luminous accent cloud gliding organically through lower-mid center */}
          <div
            className="rh-aurora-cloud rh-aurora-orb-3"
            style={{
              left: '8%',
              bottom: '2%',
              width: '78%',
              height: '58%',
              backgroundImage: gradients.orb3,
              mixBlendMode: gradients.blendMode,
            }}
          />

          {/* Cloud 4 — Wide atmospheric mist slowly sweeping mid-screen */}
          <div
            className="rh-aurora-cloud rh-aurora-orb-4"
            style={{
              left: '-8%',
              top: '22%',
              width: '108%',
              height: '66%',
              backgroundImage: gradients.orb4,
              mixBlendMode: gradients.blendMode,
            }}
          />

          {/* Cloud 5 — Agile warm/pearl core pocket weaving between primary & secondary */}
          <div
            className="rh-aurora-cloud rh-aurora-orb-5"
            style={{
              left: '18%',
              bottom: '-6%',
              width: '66%',
              height: '48%',
              backgroundImage: gradients.orb5,
              mixBlendMode: gradients.blendMode,
            }}
          />

          {/* Cloud 6 — Ethereal upper canopy halo (blooms seamlessly when generating / completing) */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: upperCanopyOpacity,
              transition: 'opacity 1200ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <div
              className="rh-aurora-cloud rh-aurora-orb-6"
              style={{
                left: '4%',
                top: '-6%',
                width: '92%',
                height: '58%',
                backgroundImage: gradients.orb6,
                mixBlendMode: gradients.blendMode,
              }}
            />
          </div>
        </div>
      </div>
    );
  }
);

RuangHatiAurora.displayName = 'RuangHatiAurora';
