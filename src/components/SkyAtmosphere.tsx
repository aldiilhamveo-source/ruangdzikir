import React from 'react';
import { HeroMosqueSkySvg } from './ui/IslamicAtmosphereArtwork';

interface SkyAtmosphereProps {
  themeColor?: 'blue' | 'pink';
  hideArtwork?: boolean;
}

export const SkyAtmosphere: React.FC<SkyAtmosphereProps> = React.memo(({
  themeColor = 'blue',
  hideArtwork = false,
}) => {
  const isPink = themeColor === 'pink';

  return (
    <div
      className="atmospheric-sky-container"
      aria-hidden="true"
    >
      {/* Top-Right Atmospheric Radial Bloom */}
      <div
        className="absolute -top-24 -right-20 w-[360px] h-[360px] rounded-full pointer-events-none"
        style={{
          background: isPink
            ? 'radial-gradient(circle at 58% 42%, rgba(244, 114, 182, 0.30) 0%, rgba(241, 67, 121, 0.10) 48%, transparent 74%)'
            : 'radial-gradient(circle at 58% 42%, rgba(74, 158, 255, 0.34) 0%, rgba(52, 132, 247, 0.12) 48%, transparent 74%)',
          filter: 'blur(36px)',
        }}
      />

      {/* Ambient Top-Left Mist Glow */}
      <div
        className="absolute -top-16 -left-20 w-[260px] h-[220px] rounded-full pointer-events-none opacity-55 dark:opacity-30"
        style={{
          background: isPink
            ? 'radial-gradient(circle, rgba(251, 207, 232, 0.42) 0%, transparent 70%)'
            : 'radial-gradient(circle, rgba(186, 222, 255, 0.48) 0%, transparent 70%)',
          filter: 'blur(36px)',
        }}
      />

      {/* Smooth Architectural Mosque, Masked Crescent & Horizon Mist SVG */}
      {!hideArtwork && (
        <div className="absolute top-0 right-0 w-[356px] sm:w-[416px] h-[256px] pointer-events-none">
          <HeroMosqueSkySvg isPink={isPink} />
        </div>
      )}
    </div>
  );
});

SkyAtmosphere.displayName = 'SkyAtmosphere';
