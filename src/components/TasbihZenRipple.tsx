import React, { useMemo, useEffect, useRef } from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useAnimation,
} from 'motion/react';
import { Check } from 'lucide-react';
import { usePerformanceConfig } from '../performance';

export interface RippleEvent {
  id: number;
  createdAt: number;
  isMilestone?: boolean;
}

interface TasbihZenRippleProps {
  currentCount: number;
  target?: number | null;
  stageCounts: [number, number, number];
  displayStageIndex: 0 | 1 | 2;
  isAllComplete: boolean;
  isDarkMode: boolean;
  isPink: boolean;
  ripples: RippleEvent[];
  isFreeMode?: boolean;
  completionLabel?: string;
}

const STAGE_LABELS = ['Subhanallah', 'Alhamdulillah', 'Allahu Akbar'] as const;

const RING_SIZE = 280;
const RING_CENTER = RING_SIZE / 2;
const RING_RADIUS = 104;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const RING_SPRING = {
  stiffness: 95,
  damping: 24,
  mass: 0.72,
  restDelta: 0.0005,
  restSpeed: 0.0005,
};

/**
 * Serene "Riak Air & Cahaya" (Zen Ripple) Tasbih centerpiece.
 * Single spring-driven progress value locks the luminous circular arc and
 * leading specular orb along the exact same perimeter path at 60/120fps.
 */
export const TasbihZenRipple: React.FC<TasbihZenRippleProps> = React.memo(({
  currentCount,
  target = 33,
  stageCounts,
  displayStageIndex,
  isAllComplete,
  isDarkMode,
  isPink,
  ripples,
  isFreeMode = false,
  completionLabel,
}) => {
  const perfConfig = usePerformanceConfig();
  const isLightweight = perfConfig.useLightweightEffects;
  const enableGlass = perfConfig.enableGlassEffects;
  const animateHalo = perfConfig.enableDecorativeAnimations && !isLightweight;

  const isUnlimited = target === null || target <= 0;
  const safeCount = isUnlimited
    ? Math.max(0, currentCount)
    : Math.min(target, Math.max(0, currentCount));

  // Unlimited mode uses a serene 33-count cyclical progress arc so every 33 taps completes a full halo loop
  const progress = isAllComplete
    ? 1
    : isUnlimited
    ? safeCount === 0
      ? 0
      : safeCount % 33 === 0
      ? 1
      : (safeCount % 33) / 33
    : safeCount / target;

  const countFontClass =
    safeCount >= 10000
      ? 'text-[38px] sm:text-[42px] [@media(orientation:landscape)_and_(max-height:500px)]:text-[30px]'
      : safeCount >= 1000
      ? 'text-[46px] sm:text-[52px] [@media(orientation:landscape)_and_(max-height:500px)]:text-[36px]'
      : safeCount >= 100
      ? 'text-[54px] sm:text-[62px] [@media(orientation:landscape)_and_(max-height:500px)]:text-[42px]'
      : 'text-[64px] sm:text-[72px] [@media(orientation:landscape)_and_(max-height:500px)]:text-[48px]';

  // Single spring drives arc strokeDashoffset, soft glow stroke, orb rotation, and orb opacity together.
  const targetProgress = useMotionValue(progress);
  const smoothProgress = useSpring(targetProgress, RING_SPRING);
  const dashOffset = useTransform(smoothProgress, (p) => {
    const clamped = Math.min(1, Math.max(0, p));
    return RING_CIRCUMFERENCE * (1 - clamped);
  });
  const orbRotation = useTransform(smoothProgress, (p) => {
    const clamped = Math.min(1, Math.max(0, p));
    return clamped * 360;
  });
  const orbOpacity = useTransform(smoothProgress, [0, 0.015, 0.992, 1], [0, 1, 1, 0]);

  useEffect(() => {
    if (isLightweight) return;
    targetProgress.set(progress);
  }, [progress, targetProgress, isLightweight]);

  // Keep center frosted glass disc mounted permanently (never remount backdrop-filter on tap).
  const discControls = useAnimation();
  const latestRippleId = ripples.length > 0 ? ripples[ripples.length - 1].id : 0;
  const lastHandledRippleRef = useRef(0);

  useEffect(() => {
    if (perfConfig.reducedMotion || perfConfig.tier === 'minimal') return;
    if (latestRippleId > 0 && latestRippleId !== lastHandledRippleRef.current) {
      lastHandledRippleRef.current = latestRippleId;
      discControls.start({
        scale: [1, 0.968, 1],
        transition: { duration: 0.28, times: [0, 0.35, 1], ease: [0.22, 1, 0.36, 1] },
      });
    }
  }, [latestRippleId, discControls, perfConfig.reducedMotion, perfConfig.tier]);

  const gradId = isPink ? 'zen-ripple-grad-pink' : 'zen-ripple-grad-blue';

  const colors = useMemo(() => {
    if (isPink) {
      return isDarkMode
        ? {
            gradStart: '#FA73A0',
            gradMid: '#F46595',
            gradEnd: '#EC5588',
            arcGlow: 'rgba(244, 101, 149, 0.32)',
            waveBorder: 'rgba(244, 101, 149, 0.44)',
            waveBandSoft: 'rgba(244, 101, 149, 0.16)',
            waveGlow: 'rgba(244, 101, 149, 0.24)',
            ambient: 'rgba(244, 101, 149, 0.18)',
            track: 'rgba(244, 101, 149, 0.16)',
            outerRing: 'rgba(244, 101, 149, 0.18)',
            discBg: !enableGlass ? '#26112E' : 'rgba(42, 18, 52, 0.56)',
            discBorder: 'rgba(244, 101, 149, 0.22)',
          }
        : {
            gradStart: '#F05E8F',
            gradMid: '#E84A7F',
            gradEnd: '#E24177',
            arcGlow: 'rgba(232, 74, 127, 0.22)',
            waveBorder: 'rgba(232, 74, 127, 0.28)',
            waveBandSoft: 'rgba(232, 74, 127, 0.14)',
            waveGlow: 'rgba(232, 74, 127, 0.15)',
            ambient: 'rgba(232, 74, 127, 0.12)',
            track: 'rgba(232, 74, 127, 0.12)',
            outerRing: 'rgba(255, 255, 255, 0.78)',
            discBg: !enableGlass ? '#FFFFFF' : 'rgba(255, 255, 255, 0.68)',
            discBorder: 'rgba(255, 255, 255, 0.92)',
          };
    }
    return isDarkMode
      ? {
          gradStart: '#5AA0FF',
          gradMid: '#4E95FF',
          gradEnd: '#3F88F7',
          arcGlow: 'rgba(78, 149, 255, 0.32)',
          waveBorder: 'rgba(78, 149, 255, 0.44)',
          waveBandSoft: 'rgba(78, 149, 255, 0.16)',
          waveGlow: 'rgba(78, 149, 255, 0.24)',
          ambient: 'rgba(78, 149, 255, 0.18)',
          track: 'rgba(78, 149, 255, 0.16)',
          outerRing: 'rgba(78, 149, 255, 0.18)',
          discBg: !enableGlass ? '#102144' : 'rgba(12, 28, 64, 0.56)',
          discBorder: 'rgba(78, 149, 255, 0.22)',
        }
      : {
          gradStart: '#3D88FA',
          gradMid: '#2F7CF6',
          gradEnd: '#2B74EE',
          arcGlow: 'rgba(47, 124, 246, 0.22)',
          waveBorder: 'rgba(47, 124, 246, 0.28)',
          waveBandSoft: 'rgba(47, 124, 246, 0.14)',
          waveGlow: 'rgba(47, 124, 246, 0.15)',
          ambient: 'rgba(47, 124, 246, 0.12)',
          track: 'rgba(47, 124, 246, 0.12)',
          outerRing: 'rgba(255, 255, 255, 0.78)',
          discBg: !enableGlass ? '#FFFFFF' : 'rgba(255, 255, 255, 0.68)',
          discBorder: 'rgba(255, 255, 255, 0.92)',
        };
  }, [isPink, isDarkMode, enableGlass]);

  const staticDashOffset = RING_CIRCUMFERENCE * (1 - Math.min(1, Math.max(0, progress)));
  const staticOrbRotation = Math.min(1, Math.max(0, progress)) * 360;

  return (
    <div className="w-full [@media(orientation:landscape)]:w-auto md:w-auto flex-1 [@media(orientation:landscape)]:flex-none md:flex-none min-h-0 flex flex-col items-center justify-center gap-7 px-4 select-none pointer-events-none">
      {/* Main Concentric Glass Ripple Stage */}
      <div className="relative flex items-center justify-center w-[280px] h-[280px] sm:w-[308px] sm:h-[308px] [@media(orientation:landscape)_and_(max-height:500px)]:w-[216px] [@media(orientation:landscape)_and_(max-height:500px)]:h-[216px]">
        {/* Ambient radial halo (adaptive: breathing glow on high/medium, calm static halo on low/minimal) */}
        {!animateHalo ? (
          <div
            aria-hidden="true"
            className="absolute inset-4 rounded-full pointer-events-none"
            style={{
              background: `radial-gradient(circle, ${colors.ambient} 0%, transparent 72%)`,
            }}
          />
        ) : (
          <motion.div
            aria-hidden="true"
            animate={{
              scale: isAllComplete ? [1, 1.12, 1] : [1, 1.05, 1],
              opacity: isAllComplete ? [0.75, 1, 0.75] : [0.55, 0.8, 0.55],
            }}
            transition={{
              duration: isAllComplete ? 2.6 : 4.2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              background: `radial-gradient(circle, ${colors.ambient} 0%, ${colors.ambient} 32%, transparent 72%)`,
            }}
          />
        )}

        {/* Static architectural glass guide rings */}
        <div
          aria-hidden="true"
          className="absolute w-[258px] h-[258px] sm:w-[282px] sm:h-[282px] [@media(orientation:landscape)_and_(max-height:500px)]:w-[198px] [@media(orientation:landscape)_and_(max-height:500px)]:h-[198px] rounded-full border"
          style={{
            borderColor: colors.outerRing,
            opacity: 0.45,
          }}
        />
        <div
          aria-hidden="true"
          className="absolute w-[232px] h-[232px] sm:w-[254px] sm:h-[254px] [@media(orientation:landscape)_and_(max-height:500px)]:w-[178px] [@media(orientation:landscape)_and_(max-height:500px)]:h-[178px] rounded-full border"
          style={{
            borderColor: colors.outerRing,
            opacity: 0.65,
            boxShadow: isLightweight ? undefined : `inset 0 0 24px ${colors.waveGlow}`,
          }}
        />

        {/* Expanding ripple per tap: disabled on minimal, lightweight border ring on low, full radial wave on high/medium */}
        {perfConfig.maxConcurrentRipples > 0 && (
          isLightweight ? (
            ripples.map((r) => (
              <div
                key={r.id}
                aria-hidden="true"
                className={`pointer-events-none absolute w-[108vmin] h-[108vmin] max-w-[680px] max-h-[680px] rounded-full border-2 ${
                  r.isMilestone ? 'tasbih-ripple-android-milestone' : 'tasbih-ripple-android'
                }`}
                style={{
                  borderColor: colors.waveBorder,
                }}
              />
            ))
          ) : (
            <AnimatePresence>
              {ripples.map((r) => (
                <motion.div
                  key={r.id}
                  aria-hidden="true"
                  initial={{ scale: 0.11, opacity: r.isMilestone ? 0.92 : 0.76 }}
                  animate={{ scale: r.isMilestone ? 1.15 : 1.0, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{
                    duration: r.isMilestone ? 2.5 : 2.05,
                    ease: [0.16, 0.88, 0.32, 1],
                  }}
                  className="pointer-events-none absolute w-[155vmax] h-[155vmax] rounded-full will-change-transform"
                  style={{
                    background: `radial-gradient(circle, transparent 58%, ${colors.waveBandSoft} 64%, ${colors.waveBorder} 68.5%, ${colors.waveBandSoft} 71%, transparent 74%)`,
                  }}
                />
              ))}
            </AnimatePresence>
          )
        )}

        {/* Precision Smooth Luminous SVG Progress Ring (No heavy SVG blur filter for silky 60/120fps) */}
        <svg
          viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
          className="absolute inset-0 w-full h-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colors.gradStart} />
              <stop offset="55%" stopColor={colors.gradMid} />
              <stop offset="100%" stopColor={colors.gradEnd} />
            </linearGradient>
          </defs>

          {/* Subtle frosted circular track */}
          <circle
            cx={RING_CENTER}
            cy={RING_CENTER}
            r={RING_RADIUS}
            fill="none"
            stroke={colors.track}
            strokeWidth="8.5"
          />

          {/* Lightweight outer halo stroke (hidden on low/minimal tiers) */}
          {!isLightweight && (
            <motion.circle
              cx={RING_CENTER}
              cy={RING_CENTER}
              r={RING_RADIUS}
              fill="none"
              stroke={colors.arcGlow}
              strokeWidth="16"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              transform={`rotate(-90 ${RING_CENTER} ${RING_CENTER})`}
              style={{ strokeDashoffset: dashOffset }}
            />
          )}

          {/* Crisp active luminous arc */}
          {isLightweight ? (
            <circle
              cx={RING_CENTER}
              cy={RING_CENTER}
              r={RING_RADIUS}
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="8.5"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={staticDashOffset}
              transform={`rotate(-90 ${RING_CENTER} ${RING_CENTER})`}
              style={
                perfConfig.tier === 'minimal' || perfConfig.reducedMotion
                  ? undefined
                  : { transition: 'stroke-dashoffset 200ms ease-out' }
              }
            />
          ) : (
            <motion.circle
              cx={RING_CENTER}
              cy={RING_CENTER}
              r={RING_RADIUS}
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="8.5"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              transform={`rotate(-90 ${RING_CENTER} ${RING_CENTER})`}
              style={{ strokeDashoffset: dashOffset }}
            />
          )}

          {/* Leading specular orb rotating smoothly along the true circle perimeter */}
          {isLightweight ? (
            !isAllComplete && progress > 0.015 && progress < 0.992 && (
              <g
                style={{
                  transform: `rotate(${staticOrbRotation}deg)`,
                  transformOrigin: `${RING_CENTER}px ${RING_CENTER}px`,
                  ...(perfConfig.tier === 'minimal' || perfConfig.reducedMotion
                    ? {}
                    : { transition: 'transform 200ms ease-out' }),
                }}
              >
                <circle
                  cx={RING_CENTER}
                  cy={RING_CENTER - RING_RADIUS}
                  r="4.2"
                  fill="#FFFFFF"
                  stroke={colors.gradMid}
                  strokeWidth="1.7"
                />
              </g>
            )
          ) : (
            <motion.g
              style={{
                rotate: orbRotation,
                opacity: isAllComplete ? 0 : orbOpacity,
                transformOrigin: `${RING_CENTER}px ${RING_CENTER}px`,
              }}
            >
              <circle
                cx={RING_CENTER}
                cy={RING_CENTER - RING_RADIUS}
                r="9"
                fill={colors.gradStart}
                opacity={isDarkMode ? 0.34 : 0.24}
              />
              <circle
                cx={RING_CENTER}
                cy={RING_CENTER - RING_RADIUS}
                r="4.2"
                fill="#FFFFFF"
                stroke={colors.gradMid}
                strokeWidth="1.7"
              />
            </motion.g>
          )}
        </svg>

        {/* Tranquil Center Disc (adaptive frosted glass on high/medium, crisp solid on low/minimal) */}
        <motion.div
          animate={discControls}
          className="relative z-10 w-[166px] h-[166px] sm:w-[182px] sm:h-[182px] [@media(orientation:landscape)_and_(max-height:500px)]:w-[130px] [@media(orientation:landscape)_and_(max-height:500px)]:h-[130px] rounded-full flex flex-col items-center justify-center border will-change-transform"
          style={{
            background: colors.discBg,
            borderColor: colors.discBorder,
            ...(!enableGlass || perfConfig.backdropBlurMdPx === 0
              ? {
                  boxShadow: isDarkMode
                    ? '0 10px 24px rgba(0, 0, 0, 0.38)'
                    : '0 8px 20px rgba(28, 68, 138, 0.12)',
                }
              : {
                  backdropFilter: `blur(${perfConfig.backdropBlurMdPx}px) saturate(${perfConfig.blurMode === 'full' ? '155%' : '125%'})`,
                  WebkitBackdropFilter: `blur(${perfConfig.backdropBlurMdPx}px) saturate(${perfConfig.blurMode === 'full' ? '155%' : '125%'})`,
                  boxShadow: isDarkMode
                    ? `0 18px 40px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 0 28px ${colors.waveGlow}`
                    : `0 16px 36px ${colors.waveGlow}, inset 0 1.5px 0 rgba(255, 255, 255, 0.95)`,
                }),
          }}
        >
          {isAllComplete ? (
            <div className="flex flex-col items-center gap-1.5">
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center text-white"
                style={{
                  background: 'var(--primary-gradient)',
                  boxShadow: isLightweight ? undefined : '0 8px 20px var(--primary-glow)',
                }}
              >
                <Check className="w-6 h-6" strokeWidth={2.8} />
              </div>
              <span
                className="text-[13px] font-extrabold tabular-nums tracking-wide mt-0.5"
                style={{ color: 'var(--text-accent)' }}
              >
                {completionLabel || (target ? `${target} / ${target}` : '99 / 99')}
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              {isLightweight || perfConfig.reducedMotion ? (
                <span
                  className={`${countFontClass} font-extrabold leading-none tracking-tight tabular-nums`}
                  style={{ color: 'var(--text-primary)' }}
                >
                  {safeCount}
                </span>
              ) : (
                <motion.span
                  key={`num-${isFreeMode ? 'free' : displayStageIndex}-${safeCount}`}
                  initial={{ opacity: 0.65, y: 3, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className={`${countFontClass} font-extrabold leading-none tracking-tight tabular-nums`}
                  style={{ color: 'var(--text-primary)' }}
                >
                  {safeCount}
                </motion.span>
              )}
              {isUnlimited ? (
                <span
                  className="text-[12.5px] [@media(orientation:landscape)_and_(max-height:500px)]:text-[11px] font-bold mt-1.5 [@media(orientation:landscape)_and_(max-height:500px)]:mt-1 tracking-wide"
                  style={{ color: 'var(--text-accent)' }}
                >
                  ∞ Tanpa Target
                </span>
              ) : (
                <span
                  className="text-[14px] [@media(orientation:landscape)_and_(max-height:500px)]:text-[12px] font-bold tabular-nums mt-1.5 [@media(orientation:landscape)_and_(max-height:500px)]:mt-1 tracking-wide"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  / <span style={{ color: 'var(--text-accent)' }}>{target}</span>
                </span>
              )}
            </div>
          )}
        </motion.div>
      </div>

      {/* Minimal 3-Stage Dots & Quiet Stage Progress Strip (Portrait only, Guided mode only) */}
      {!isFreeMode && (
      <div className="flex [@media(orientation:landscape)]:hidden md:hidden items-center justify-center gap-3.5 sm:gap-5 px-2">
        {STAGE_LABELS.map((label, idx) => {
          const count = stageCounts[idx];
          const stageTarget = target || 33;
          const isDone = count >= stageTarget;
          const isActive = !isAllComplete && displayStageIndex === idx;
          return (
            <div key={label} className="flex flex-col items-center gap-1.5 min-w-[78px]">
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full transition-all duration-300 ease-out"
                  style={
                    isActive
                      ? {
                          background: 'var(--primary-gradient)',
                          boxShadow: '0 0 10px var(--primary-glow)',
                          transform: 'scale(1.2)',
                        }
                      : isDone
                      ? {
                          background: 'var(--text-accent)',
                          opacity: 0.85,
                        }
                      : {
                          background: 'var(--divider-color)',
                        }
                  }
                />
                <span
                  className="text-[10.5px] leading-none tracking-tight whitespace-nowrap transition-colors duration-200"
                  style={{
                    color: isActive
                      ? 'var(--text-primary)'
                      : isDone
                      ? 'var(--text-accent)'
                      : 'var(--text-muted)',
                    fontWeight: isActive ? 800 : 600,
                  }}
                >
                  {label}
                </span>
              </div>
              <span
                className="text-[10.5px] tabular-nums leading-none font-bold transition-colors duration-200"
                style={{
                  color: isActive
                    ? 'var(--text-accent)'
                    : isDone
                    ? 'var(--text-secondary)'
                    : 'var(--text-muted)',
                }}
              >
                {isDone ? `${count}/${stageTarget} ✓` : `${count}/${stageTarget}`}
              </span>
            </div>
          );
        })}
      </div>
      )}
    </div>
  );
});

TasbihZenRipple.displayName = 'TasbihZenRipple';
