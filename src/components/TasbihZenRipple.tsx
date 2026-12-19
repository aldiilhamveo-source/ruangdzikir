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
import { isAndroid } from '../utils/platform';

export interface RippleEvent {
  id: number;
  createdAt: number;
  isMilestone?: boolean;
}

interface TasbihZenRippleProps {
  currentCount: number;
  target?: number;
  stageCounts: [number, number, number];
  displayStageIndex: 0 | 1 | 2;
  isAllComplete: boolean;
  isDarkMode: boolean;
  isPink: boolean;
  ripples: RippleEvent[];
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
}) => {
  const safeCount = Math.min(target, Math.max(0, currentCount));
  const progress = isAllComplete ? 1 : safeCount / target;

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
    if (isAndroid) return;
    targetProgress.set(progress);
  }, [progress, targetProgress]);

  // Keep center frosted glass disc mounted permanently (never remount backdrop-filter on tap).
  const discControls = useAnimation();
  const latestRippleId = ripples.length > 0 ? ripples[ripples.length - 1].id : 0;
  const lastHandledRippleRef = useRef(0);

  useEffect(() => {
    if (latestRippleId > 0 && latestRippleId !== lastHandledRippleRef.current) {
      lastHandledRippleRef.current = latestRippleId;
      discControls.start({
        scale: [1, 0.968, 1],
        transition: { duration: 0.28, times: [0, 0.35, 1], ease: [0.22, 1, 0.36, 1] },
      });
    }
  }, [latestRippleId, discControls]);

  const gradId = isPink ? 'zen-ripple-grad-pink' : 'zen-ripple-grad-blue';

  const colors = useMemo(() => {
    if (isPink) {
      return isDarkMode
        ? {
            gradStart: '#FFC0DA',
            gradMid: '#FF7EB0',
            gradEnd: '#F14379',
            arcGlow: 'rgba(255, 126, 176, 0.34)',
            waveBorder: 'rgba(255, 165, 200, 0.44)',
            waveBandSoft: 'rgba(241, 67, 121, 0.16)',
            waveGlow: 'rgba(241, 67, 121, 0.24)',
            ambient: 'rgba(241, 67, 121, 0.20)',
            track: 'rgba(255, 180, 210, 0.14)',
            outerRing: 'rgba(255, 190, 216, 0.16)',
            discBg: isAndroid ? '#26112E' : 'rgba(42, 18, 52, 0.52)',
            discBorder: 'rgba(255, 175, 206, 0.20)',
          }
        : {
            gradStart: '#FF9DC4',
            gradMid: '#F14379',
            gradEnd: '#D92B68',
            arcGlow: 'rgba(241, 67, 121, 0.24)',
            waveBorder: 'rgba(241, 67, 121, 0.30)',
            waveBandSoft: 'rgba(255, 150, 190, 0.16)',
            waveGlow: 'rgba(241, 67, 121, 0.16)',
            ambient: 'rgba(241, 67, 121, 0.14)',
            track: 'rgba(241, 67, 121, 0.13)',
            outerRing: 'rgba(255, 255, 255, 0.72)',
            discBg: isAndroid ? '#FFFFFF' : 'rgba(255, 255, 255, 0.58)',
            discBorder: 'rgba(255, 255, 255, 0.90)',
          };
    }
    return isDarkMode
      ? {
          gradStart: '#BCE0FF',
          gradMid: '#69B0FF',
          gradEnd: '#3484F7',
          arcGlow: 'rgba(105, 176, 255, 0.36)',
          waveBorder: 'rgba(130, 196, 255, 0.44)',
          waveBandSoft: 'rgba(52, 132, 247, 0.18)',
          waveGlow: 'rgba(52, 132, 247, 0.26)',
          ambient: 'rgba(52, 132, 247, 0.22)',
          track: 'rgba(150, 205, 255, 0.14)',
          outerRing: 'rgba(165, 214, 255, 0.16)',
          discBg: isAndroid ? '#102144' : 'rgba(12, 28, 64, 0.52)',
          discBorder: 'rgba(145, 200, 255, 0.20)',
        }
      : {
          gradStart: '#7AC2FF',
          gradMid: '#3484F7',
          gradEnd: '#1F6BE8',
          arcGlow: 'rgba(52, 132, 247, 0.24)',
          waveBorder: 'rgba(52, 132, 247, 0.28)',
          waveBandSoft: 'rgba(101, 181, 255, 0.16)',
          waveGlow: 'rgba(52, 132, 247, 0.16)',
          ambient: 'rgba(52, 132, 247, 0.13)',
          track: 'rgba(52, 132, 247, 0.13)',
          outerRing: 'rgba(255, 255, 255, 0.78)',
          discBg: isAndroid ? '#FFFFFF' : 'rgba(255, 255, 255, 0.62)',
          discBorder: 'rgba(255, 255, 255, 0.92)',
        };
  }, [isPink, isDarkMode]);

  const staticDashOffset = RING_CIRCUMFERENCE * (1 - Math.min(1, Math.max(0, progress)));
  const staticOrbRotation = Math.min(1, Math.max(0, progress)) * 360;

  return (
    <div className="w-full flex-1 min-h-0 flex flex-col items-center justify-center gap-7 px-4 select-none pointer-events-none">
      {/* Main Concentric Glass Ripple Stage */}
      <div className="relative flex items-center justify-center w-[280px] h-[280px] sm:w-[308px] sm:h-[308px]">
        {/* Ambient radial halo (static on Android — no infinite blur animation) */}
        {isAndroid ? (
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
            className="absolute inset-3 rounded-full blur-2xl"
            style={{
              background: `radial-gradient(circle, ${colors.ambient} 0%, transparent 70%)`,
            }}
          />
        )}

        {/* Static architectural glass guide rings */}
        <div
          aria-hidden="true"
          className="absolute w-[258px] h-[258px] sm:w-[282px] sm:h-[282px] rounded-full border"
          style={{
            borderColor: colors.outerRing,
            opacity: 0.45,
          }}
        />
        <div
          aria-hidden="true"
          className="absolute w-[232px] h-[232px] sm:w-[254px] sm:h-[254px] rounded-full border"
          style={{
            borderColor: colors.outerRing,
            opacity: 0.65,
            boxShadow: isAndroid ? undefined : `inset 0 0 24px ${colors.waveGlow}`,
          }}
        />

        {/* Single expanding ripple per tap: lightweight CSS border ring on Android, full radial glass wave on iOS/desktop */}
        {isAndroid ? (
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

          {/* Lightweight outer halo stroke (hidden on Android for ultra-crisp 60fps SVG) */}
          {!isAndroid && (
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
          {isAndroid ? (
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
              style={{ transition: 'stroke-dashoffset 200ms ease-out' }}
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
          {isAndroid ? (
            !isAllComplete && progress > 0.015 && progress < 0.992 && (
              <g
                style={{
                  transform: `rotate(${staticOrbRotation}deg)`,
                  transformOrigin: `${RING_CENTER}px ${RING_CENTER}px`,
                  transition: 'transform 200ms ease-out',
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

        {/* Tranquil Center Disc (semi-solid on Android, frosted glass on iOS/desktop) */}
        <motion.div
          animate={discControls}
          className="relative z-10 w-[166px] h-[166px] sm:w-[182px] sm:h-[182px] rounded-full flex flex-col items-center justify-center border will-change-transform"
          style={{
            background: colors.discBg,
            borderColor: colors.discBorder,
            ...(isAndroid
              ? {
                  boxShadow: isDarkMode
                    ? '0 10px 24px rgba(0, 0, 0, 0.38)'
                    : '0 8px 20px rgba(28, 68, 138, 0.12)',
                }
              : {
                  backdropFilter: 'blur(20px) saturate(155%)',
                  WebkitBackdropFilter: 'blur(20px) saturate(155%)',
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
                  boxShadow: isAndroid ? undefined : '0 8px 20px var(--primary-glow)',
                }}
              >
                <Check className="w-6 h-6" strokeWidth={2.8} />
              </div>
              <span
                className="text-[13px] font-extrabold tabular-nums tracking-wide mt-0.5"
                style={{ color: 'var(--text-accent)' }}
              >
                99 / 99
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              {isAndroid ? (
                <span
                  className="text-[64px] sm:text-[72px] font-extrabold leading-none tracking-tight tabular-nums"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {safeCount}
                </span>
              ) : (
                <motion.span
                  key={`num-${displayStageIndex}-${safeCount}`}
                  initial={{ opacity: 0.65, y: 3, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="text-[64px] sm:text-[72px] font-extrabold leading-none tracking-tight tabular-nums"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {safeCount}
                </motion.span>
              )}
              <span
                className="text-[14px] font-bold tabular-nums mt-1.5 tracking-wide"
                style={{ color: 'var(--text-secondary)' }}
              >
                / <span style={{ color: 'var(--text-accent)' }}>{target}</span>
              </span>
            </div>
          )}
        </motion.div>
      </div>

      {/* Minimal 3-Stage Dots & Quiet Stage Progress Strip */}
      <div className="flex items-center justify-center gap-3.5 sm:gap-5 px-2">
        {STAGE_LABELS.map((label, idx) => {
          const count = stageCounts[idx];
          const isDone = count >= target;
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
                {isDone ? `${count}/${target} ✓` : `${count}/${target}`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
});

TasbihZenRipple.displayName = 'TasbihZenRipple';
