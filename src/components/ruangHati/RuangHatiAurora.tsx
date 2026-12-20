import React from 'react';
import { isAndroid } from '../../utils/platform';

export type AuroraPhase = 'ambient' | 'generating' | 'calm';

interface RuangHatiAuroraProps {
  phase: AuroraPhase;
  isDarkMode: boolean;
  themeColor: 'blue' | 'pink';
}

/**
 * Lightweight, organic CSS atmospheric aurora background for Ruang Hati.
 * Adapts gracefully to Light/Dark themes and Blue/Pink palettes, while keeping
 * GPU-lightweight rendering on Android and respecting prefers-reduced-motion.
 */
export const RuangHatiAurora: React.FC<RuangHatiAuroraProps> = React.memo(
  ({ phase, isDarkMode, themeColor }) => {
    const isPink = themeColor === 'pink';

    // Palette tuned for serene AI-assistant atmospheric light (no aggressive neon)
    const palette = isDarkMode
      ? isPink
        ? {
            orb1: 'rgba(124, 68, 168, 0.56)',
            orb2: 'rgba(182, 82, 138, 0.44)',
            orb3: 'rgba(62, 78, 170, 0.46)',
            veil: 'radial-gradient(ellipse 90% 70% at 50% 65%, rgba(168, 92, 174, 0.34) 0%, rgba(52, 42, 118, 0.22) 48%, transparent 80%)',
          }
        : {
            orb1: 'rgba(56, 108, 224, 0.54)',
            orb2: 'rgba(92, 74, 178, 0.48)',
            orb3: 'rgba(42, 62, 148, 0.52)',
            veil: 'radial-gradient(ellipse 90% 70% at 50% 65%, rgba(78, 134, 248, 0.34) 0%, rgba(74, 62, 164, 0.24) 48%, transparent 80%)',
          }
      : isPink
      ? {
          orb1: 'rgba(176, 198, 255, 0.72)',
          orb2: 'rgba(232, 186, 238, 0.68)',
          orb3: 'rgba(248, 206, 228, 0.66)',
          veil: 'radial-gradient(ellipse 92% 72% at 50% 60%, rgba(255, 255, 255, 0.88) 0%, rgba(226, 204, 255, 0.54) 44%, transparent 80%)',
        }
      : {
          orb1: 'rgba(148, 196, 255, 0.72)',
          orb2: 'rgba(196, 184, 255, 0.66)',
          orb3: 'rgba(224, 206, 255, 0.62)',
          veil: 'radial-gradient(ellipse 92% 72% at 50% 60%, rgba(255, 255, 255, 0.88) 0%, rgba(196, 212, 255, 0.56) 44%, transparent 80%)',
        };

    const isGenerating = phase === 'generating';
    const isCalm = phase === 'calm';

    return (
      <div
        aria-hidden="true"
        className={`rh-aurora-root pointer-events-none fixed inset-0 overflow-hidden z-0 ${
          isGenerating ? 'rh-aurora-generating' : isCalm ? 'rh-aurora-calm' : 'rh-aurora-ambient'
        }`}
      >
        {/* Main bottom aurora canopy that smoothly glides upward & blooms during generating */}
        <div className="rh-aurora-stage absolute inset-x-0 bottom-0 h-[62vh] flex items-end justify-center">
          {/* Primary soft blue / indigo lobe */}
          <div
            className={`rh-aurora-lobe rh-aurora-lobe-1 absolute -bottom-[14vh] -left-[10vw] w-[78vw] max-w-[680px] h-[44vh] rounded-full ${
              isAndroid ? '' : 'blur-[58px]'
            }`}
            style={{
              background: isAndroid
                ? `radial-gradient(circle, ${palette.orb1} 0%, transparent 72%)`
                : palette.orb1,
            }}
          />

          {/* Center lavender / muted violet lobe */}
          <div
            className={`rh-aurora-lobe rh-aurora-lobe-2 absolute -bottom-[16vh] left-1/2 -translate-x-1/2 w-[84vw] max-w-[740px] h-[46vh] rounded-full ${
              isAndroid ? '' : 'blur-[66px]'
            }`}
            style={{
              background: isAndroid
                ? `radial-gradient(circle, ${palette.orb2} 0%, transparent 72%)`
                : palette.orb2,
            }}
          />

          {/* Right pale violet / soft blue lobe */}
          <div
            className={`rh-aurora-lobe rh-aurora-lobe-3 absolute -bottom-[12vh] -right-[10vw] w-[72vw] max-w-[640px] h-[42vh] rounded-full ${
              isAndroid ? '' : 'blur-[62px]'
            }`}
            style={{
              background: isAndroid
                ? `radial-gradient(circle, ${palette.orb3} 0%, transparent 72%)`
                : palette.orb3,
            }}
          />

          {/* Soft atmospheric white / luminous center glow */}
          <div
            className="rh-aurora-veil absolute inset-0"
            style={{
              background: palette.veil,
            }}
          />
        </div>

        {/* Full-screen expanding light bloom used briefly during the Generating transition */}
        <div
          className="rh-aurora-bloom absolute inset-0"
          style={{
            background: isDarkMode
              ? isPink
                ? 'radial-gradient(circle at 50% 58%, rgba(186, 118, 212, 0.42) 0%, rgba(78, 56, 152, 0.32) 45%, rgba(22, 9, 26, 0.14) 85%)'
                : 'radial-gradient(circle at 50% 58%, rgba(102, 156, 255, 0.42) 0%, rgba(84, 72, 178, 0.34) 45%, rgba(7, 18, 43, 0.14) 85%)'
              : isPink
              ? 'radial-gradient(circle at 50% 58%, rgba(255, 255, 255, 0.92) 0%, rgba(232, 206, 255, 0.62) 48%, rgba(252, 228, 239, 0.25) 85%)'
              : 'radial-gradient(circle at 50% 58%, rgba(255, 255, 255, 0.92) 0%, rgba(196, 216, 255, 0.62) 48%, rgba(224, 214, 255, 0.28) 85%)',
          }}
        />
      </div>
    );
  }
);

RuangHatiAurora.displayName = 'RuangHatiAurora';
