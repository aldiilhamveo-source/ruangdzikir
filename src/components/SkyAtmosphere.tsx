import React, { useEffect, useState } from 'react';
import { HeroMosqueSkySvg, TimeOfDay, getTimeOfDay } from './ui/IslamicAtmosphereArtwork';
import { usePerformanceConfig } from '../performance';

interface SkyAtmosphereProps {
  themeColor?: 'blue' | 'pink';
  hideArtwork?: boolean;
  timeOfDay?: TimeOfDay;
}

export const SkyAtmosphere: React.FC<SkyAtmosphereProps> = React.memo(({
  themeColor = 'blue',
  hideArtwork = false,
  timeOfDay,
}) => {
  const perfConfig = usePerformanceConfig();
  const isPink = themeColor === 'pink';
  const [autoPeriod, setAutoPeriod] = useState<TimeOfDay>(() => getTimeOfDay());

  useEffect(() => {
    if (timeOfDay) return;
    const syncPeriod = () => setAutoPeriod(getTimeOfDay());
    const id = window.setInterval(syncPeriod, 60_000);
    return () => window.clearInterval(id);
  }, [timeOfDay]);

  const activePeriod: TimeOfDay = timeOfDay ?? autoPeriod;

  const topRightBloom = (() => {
    if (activePeriod === 'sore') {
      return isPink
        ? 'radial-gradient(circle at 58% 42%, rgba(244, 114, 182, 0.32) 0%, rgba(241, 67, 121, 0.12) 46%, transparent 74%)'
        : 'radial-gradient(circle at 58% 42%, rgba(74, 158, 255, 0.34) 0%, rgba(52, 132, 247, 0.14) 48%, transparent 74%)';
    }
    if (activePeriod === 'pagi') {
      return isPink
        ? 'radial-gradient(circle at 58% 42%, rgba(255, 174, 210, 0.32) 0%, rgba(241, 67, 121, 0.10) 48%, transparent 74%)'
        : 'radial-gradient(circle at 58% 42%, rgba(122, 192, 255, 0.36) 0%, rgba(52, 132, 247, 0.12) 48%, transparent 74%)';
    }
    return isPink
      ? 'radial-gradient(circle at 58% 42%, rgba(244, 114, 182, 0.30) 0%, rgba(241, 67, 121, 0.10) 48%, transparent 74%)'
      : 'radial-gradient(circle at 58% 42%, rgba(74, 158, 255, 0.34) 0%, rgba(52, 132, 247, 0.12) 48%, transparent 74%)';
  })();

  const topRightBlurStyle: React.CSSProperties =
    perfConfig.ambientSkyBlurPx > 0
      ? {
          filter: `blur(${perfConfig.ambientSkyBlurPx}px)`,
          ...(perfConfig.enableDecorativeAnimations ? { transition: 'background 700ms ease' } : {}),
        }
      : {};

  const topLeftBlurStyle: React.CSSProperties =
    perfConfig.ambientSkyBlurPx > 0
      ? { filter: `blur(${Math.max(16, perfConfig.ambientSkyBlurPx - 2)}px)` }
      : {};

  return (
    <div
      className="atmospheric-sky-container"
      aria-hidden="true"
    >
      {/* Top-Right Atmospheric Radial Bloom */}
      <div
        className="absolute -top-12 -right-20 w-[360px] h-[340px] md:w-[540px] md:h-[420px] rounded-full pointer-events-none"
        style={{
          background: topRightBloom,
          ...topRightBlurStyle,
        }}
      />

      {/* Ambient Top-Left Mist Glow (omitted on minimal tier to minimize overdraw) */}
      {perfConfig.tier !== 'minimal' && (
        <div
          className="absolute -top-4 -left-20 w-[260px] h-[220px] md:w-[420px] md:h-[300px] rounded-full pointer-events-none opacity-50 dark:opacity-28"
          style={{
            background: isPink
              ? 'radial-gradient(circle, rgba(251, 207, 232, 0.42) 0%, transparent 70%)'
              : 'radial-gradient(circle, rgba(186, 222, 255, 0.48) 0%, transparent 70%)',
            ...topLeftBlurStyle,
          }}
        />
      )}

      {/* Dynamic Time-of-Day Mosque Sky Artwork */}
      {!hideArtwork && (
        <div className="absolute top-3 right-0 w-[356px] sm:w-[416px] md:w-[480px] lg:w-[540px] h-[264px] md:h-[296px] pointer-events-none">
          <HeroMosqueSkySvg isPink={isPink} timeOfDay={activePeriod} />
        </div>
      )}
    </div>
  );
});

SkyAtmosphere.displayName = 'SkyAtmosphere';
