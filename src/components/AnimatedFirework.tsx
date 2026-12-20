import React from 'react';

export interface AnimatedFireworkProps {
  className?: string;
  themeColor?: 'blue' | 'pink' | string;
  isDark?: boolean;
  size?: 'sm' | 'md' | 'lg' | number;
}

export const AnimatedFirework: React.FC<AnimatedFireworkProps> = ({
  className = '',
  themeColor = 'blue',
  isDark = false,
  size = 'md',
}) => {
  const isPink = themeColor === 'pink';

  // Palette tuned for subtle glow, high contrast in both light & dark modes
  const colors = isPink
    ? {
        primary: isDark ? '#F46595' : '#E84A7F',
        light: isDark ? '#FA73A0' : '#F05E8F',
        spark: isDark ? '#FFFFFF' : '#F48EB1',
        glow: isDark ? 'rgba(244, 101, 149, 0.24)' : 'rgba(232, 74, 127, 0.16)',
        core: '#FFFFFF',
      }
    : {
        primary: isDark ? '#4E95FF' : '#2F7CF6',
        light: isDark ? '#5AA0FF' : '#3D88FA',
        spark: isDark ? '#FFFFFF' : '#7EB0FF',
        glow: isDark ? 'rgba(78, 149, 255, 0.24)' : 'rgba(47, 124, 246, 0.16)',
        core: '#FFFFFF',
      };

  // Dimensions mapping
  let containerWidth = '110px';
  let containerHeight = '100%';
  if (typeof size === 'number') {
    containerWidth = `${size}px`;
    containerHeight = `${size}px`;
  } else if (size === 'sm') {
    containerWidth = '80px';
  } else if (size === 'lg') {
    containerWidth = '130px';
  }

  // Unique ID prefix to avoid SVG mask/gradient collisions
  const idPrefix = `afw-${isPink ? 'p' : 'b'}-${isDark ? 'd' : 'l'}`;

  return (
    <div
      className={`relative shrink-0 flex items-center justify-center select-none overflow-hidden pointer-events-none ${className}`}
      style={{ width: containerWidth, height: containerHeight }}
      aria-hidden="true"
    >
      <style>{`
        @keyframes fireworkBurst1 {
          0% {
            transform: scale(0.1) rotate(0deg);
            opacity: 0;
          }
          6% {
            opacity: 0.4;
          }
          20% {
            transform: scale(0.95) rotate(12deg);
            opacity: 1;
          }
          48% {
            transform: scale(1.04) rotate(20deg);
            opacity: 0.85;
          }
          65% {
            transform: scale(1.1) rotate(26deg);
            opacity: 0;
          }
          100% {
            transform: scale(1.1) rotate(26deg);
            opacity: 0;
          }
        }

        @keyframes fireworkBurst2 {
          0% {
            transform: scale(0.1) rotate(0deg);
            opacity: 0;
          }
          6% {
            opacity: 0.35;
          }
          20% {
            transform: scale(0.92) rotate(-15deg);
            opacity: 0.95;
          }
          48% {
            transform: scale(1.02) rotate(-22deg);
            opacity: 0.75;
          }
          65% {
            transform: scale(1.08) rotate(-28deg);
            opacity: 0;
          }
          100% {
            transform: scale(1.08) rotate(-28deg);
            opacity: 0;
          }
        }

        @keyframes fireworkBurst3 {
          0% {
            transform: scale(0.1) rotate(0deg);
            opacity: 0;
          }
          6% {
            opacity: 0.3;
          }
          20% {
            transform: scale(0.9) rotate(18deg);
            opacity: 0.9;
          }
          48% {
            transform: scale(1.02) rotate(25deg);
            opacity: 0.7;
          }
          65% {
            transform: scale(1.06) rotate(30deg);
            opacity: 0;
          }
          100% {
            transform: scale(1.06) rotate(30deg);
            opacity: 0;
          }
        }

        .afw-burst-1 {
          animation: fireworkBurst1 3.6s infinite ease-out;
          transform-origin: 50% 50%;
          will-change: transform, opacity;
        }

        .afw-burst-2 {
          animation: fireworkBurst2 3.6s infinite ease-out 1.2s;
          transform-origin: 50% 50%;
          will-change: transform, opacity;
        }

        .afw-burst-3 {
          animation: fireworkBurst3 3.6s infinite ease-out 2.4s;
          transform-origin: 50% 50%;
          will-change: transform, opacity;
        }

        @media (prefers-reduced-motion: reduce) {
          .afw-burst-1,
          .afw-burst-2,
          .afw-burst-3 {
            animation: none !important;
            opacity: 0.65 !important;
            transform: scale(0.9) !important;
          }
          .afw-burst-3 {
            opacity: 0.4 !important;
          }
        }
      `}</style>

      {/* SVG Container holding 3 coordinated fireworks bursts */}
      <svg
        className="w-full h-full"
        viewBox="0 0 110 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id={`${idPrefix}-glow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={colors.primary} stopOpacity={isDark ? "0.3" : "0.2"} />
            <stop offset="100%" stopColor={colors.primary} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${idPrefix}-core-glow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={colors.core} stopOpacity="0.9" />
            <stop offset="60%" stopColor={colors.light} stopOpacity="0.4" />
            <stop offset="100%" stopColor={colors.primary} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ambient soft glow backdrop */}
        <circle cx="70" cy="38" r="32" fill={`url(#${idPrefix}-glow)`} />
        <circle cx="34" cy="48" r="22" fill={`url(#${idPrefix}-glow)`} />

        {/* ===================================================================
            BURST 1: Primary Main Firework (Center-Right, 10 rays + particles)
           =================================================================== */}
        <g className="afw-burst-1" style={{ transformOrigin: '72px 34px' }}>
          {/* Central core glow */}
          <circle cx="72" cy="34" r="5" fill={`url(#${idPrefix}-core-glow)`} />
          <circle cx="72" cy="34" r="2.2" fill={colors.core} />
          <circle cx="72" cy="34" r="1.2" fill={colors.primary} />

          {/* Radial Light Rays */}
          {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg, i) => {
            const rad = (deg * Math.PI) / 180;
            const x1 = 72 + Math.cos(rad) * 4;
            const y1 = 34 + Math.sin(rad) * 4;
            const x2 = 72 + Math.cos(rad) * 26;
            const y2 = 34 + Math.sin(rad) * 26;
            return (
              <line
                key={`b1-ray-${i}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={i % 2 === 0 ? colors.primary : colors.light}
                strokeWidth={i % 2 === 0 ? "1.6" : "1.2"}
                strokeLinecap="round"
                strokeOpacity={i % 2 === 0 ? "0.9" : "0.75"}
              />
            );
          })}

          {/* Light particles floating at perimeter */}
          {[18, 54, 90, 126, 162, 198, 234, 270, 306, 342].map((deg, i) => {
            const rad = (deg * Math.PI) / 180;
            const dist = 21 + (i % 3) * 3;
            const cx = 72 + Math.cos(rad) * dist;
            const cy = 34 + Math.sin(rad) * dist;
            return (
              <circle
                key={`b1-dot-${i}`}
                cx={cx}
                cy={cy}
                r={i % 2 === 0 ? "1.3" : "1.0"}
                fill={i % 2 === 0 ? colors.spark : colors.core}
                fillOpacity="0.95"
              />
            );
          })}
        </g>

        {/* ===================================================================
            BURST 2: Secondary Delicate Firework (Upper Left Offset, 8 rays)
           =================================================================== */}
        <g className="afw-burst-2" style={{ transformOrigin: '32px 28px' }}>
          {/* Core */}
          <circle cx="32" cy="28" r="3.5" fill={`url(#${idPrefix}-core-glow)`} />
          <circle cx="32" cy="28" r="1.8" fill={colors.core} />
          <circle cx="32" cy="28" r="0.9" fill={colors.light} />

          {/* Radial Rays */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => {
            const rad = (deg * Math.PI) / 180;
            const x1 = 32 + Math.cos(rad) * 3;
            const y1 = 28 + Math.sin(rad) * 3;
            const x2 = 32 + Math.cos(rad) * 19;
            const y2 = 28 + Math.sin(rad) * 19;
            return (
              <line
                key={`b2-ray-${i}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={colors.light}
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeOpacity="0.85"
              />
            );
          })}

          {/* Particles */}
          {[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((deg, i) => {
            const rad = (deg * Math.PI) / 180;
            const dist = 16 + (i % 2) * 2.5;
            const cx = 32 + Math.cos(rad) * dist;
            const cy = 28 + Math.sin(rad) * dist;
            return (
              <circle
                key={`b2-dot-${i}`}
                cx={cx}
                cy={cy}
                r="1.1"
                fill={colors.spark}
                fillOpacity="0.9"
              />
            );
          })}
        </g>

        {/* ===================================================================
            BURST 3: Micro Ambient Sparkle Burst (Lower Middle-Right, 6 rays)
           =================================================================== */}
        <g className="afw-burst-3" style={{ transformOrigin: '52px 56px' }}>
          {/* Core */}
          <circle cx="52" cy="56" r="1.4" fill={colors.core} />

          {/* Radial Rays */}
          {[30, 90, 150, 210, 270, 330].map((deg, i) => {
            const rad = (deg * Math.PI) / 180;
            const x1 = 52 + Math.cos(rad) * 2.5;
            const y1 = 56 + Math.sin(rad) * 2.5;
            const x2 = 52 + Math.cos(rad) * 14;
            const y2 = 56 + Math.sin(rad) * 14;
            return (
              <line
                key={`b3-ray-${i}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={colors.primary}
                strokeWidth="1.1"
                strokeLinecap="round"
                strokeOpacity="0.75"
              />
            );
          })}

          {/* Micro dots */}
          {[0, 60, 120, 180, 240, 300].map((deg, i) => {
            const rad = (deg * Math.PI) / 180;
            const cx = 52 + Math.cos(rad) * 12;
            const cy = 56 + Math.sin(rad) * 12;
            return (
              <circle
                key={`b3-dot-${i}`}
                cx={cx}
                cy={cy}
                r="0.9"
                fill={colors.core}
                fillOpacity="0.85"
              />
            );
          })}
        </g>
      </svg>
    </div>
  );
};

export default AnimatedFirework;
