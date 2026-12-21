import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { RuangHatiQuestion } from '../../data/ruangHatiData';
import { EmotionId } from '../../data/ruangHatiContextEngine';
import { playGuideTap, unlockRuangHatiAudio } from '../../utils/ruangHatiAudio';
import {
  RuangHatiMoodBlob,
  MOOD_SLIDER_SPECS,
  getMoodIndexById,
} from './RuangHatiMoodBlob';

const EXIT_EASE: [number, number, number, number] = [0.4, 0, 0.2, 1];
const MAX_MOOD_INDEX = MOOD_SLIDER_SPECS.length - 1;

function clampMood(v: number): number {
  return Math.max(0, Math.min(MAX_MOOD_INDEX, v));
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function getLiveSliderRgb(moodValue: number, isDarkMode: boolean): [number, number, number] {
  const clamped = clampMood(moodValue);
  const lo = Math.floor(clamped);
  const hi = Math.min(MAX_MOOD_INDEX, lo + 1);
  const frac = clamped - lo;
  const specA = MOOD_SLIDER_SPECS[lo];
  const specB = MOOD_SLIDER_SPECS[hi];
  const rgbA = isDarkMode ? specA.crownDark : specA.crownLight;
  const rgbB = isDarkMode ? specB.crownDark : specB.crownLight;
  return [
    Math.round(lerpNum(rgbA[0], rgbB[0], frac)),
    Math.round(lerpNum(rgbA[1], rgbB[1], frac)),
    Math.round(lerpNum(rgbA[2], rgbB[2], frac)),
  ];
}

interface RuangHatiMoodSliderStageProps {
  question: RuangHatiQuestion;
  selectedValue: EmotionId | null;
  direction: 1 | -1;
  isDarkMode: boolean;
  hasSavedGuide: boolean;
  onPreviewMood?: (mood: EmotionId) => void;
  onConfirmMood: (mood: EmotionId) => void;
  onResumeSavedGuide: () => void;
}

/**
 * Question 1 interactive Mood Slider Stage for Ruang Hati.
 * Features a feathered, softly blurred organic pastel blob character whose colors,
 * posture, and minimalist white line-art facial expression continuously morph in real time
 * as the user glides horizontally across all 10 emotional states.
 */
export const RuangHatiMoodSliderStage: React.FC<RuangHatiMoodSliderStageProps> = ({
  question,
  selectedValue,
  direction,
  isDarkMode,
  hasSavedGuide,
  onPreviewMood,
  onConfirmMood,
  onResumeSavedGuide,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const initialIndex = getMoodIndexById(selectedValue);

  const [displayValue, setDisplayValue] = useState<number>(initialIndex);
  const [dragVelocity, setDragVelocity] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef<number>(initialIndex);
  const displayRef = useRef<number>(initialIndex);
  const velocityRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);
  const hasInteractedRef = useRef<boolean>(false);
  const lastNotchRef = useRef<number>(initialIndex);
  const rafRef = useRef<number | null>(null);

  // Blob direct swipe tracking
  const blobSwipeRef = useRef<{
    pointerId: number;
    startX: number;
    startValue: number;
  } | null>(null);

  const onPreviewMoodRef = useRef(onPreviewMood);
  onPreviewMoodRef.current = onPreviewMood;

  const syncNotchFeedback = useCallback((value: number) => {
    const nearest = Math.round(clampMood(value));
    if (nearest !== lastNotchRef.current) {
      lastNotchRef.current = nearest;
      const spec = MOOD_SLIDER_SPECS[nearest];
      onPreviewMoodRef.current?.(spec.id);
      if (hasInteractedRef.current) {
        playGuideTap();
      }
    }
  }, []);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const startLoop = useCallback(() => {
    if (rafRef.current !== null) return;

    const tick = () => {
      const target = targetRef.current;
      const current = displayRef.current;
      const diff = target - current;

      if (prefersReducedMotion) {
        displayRef.current = target;
        velocityRef.current = 0;
        setDisplayValue(target);
        setDragVelocity(0);
        syncNotchFeedback(target);
        rafRef.current = null;
        return;
      }

      const smoothing = isDraggingRef.current ? 0.3 : 0.17;
      const step = diff * smoothing;
      const next = Math.abs(diff) < 0.0018 && !isDraggingRef.current ? target : current + step;

      // Subtle tactile inertia velocity for organic squash-and-stretch
      const rawVel = Math.max(-1, Math.min(1, step * 5.2));
      const nextVel = velocityRef.current * 0.68 + rawVel * 0.32;
      const settledVel = Math.abs(nextVel) < 0.002 && !isDraggingRef.current ? 0 : nextVel;

      displayRef.current = next;
      velocityRef.current = settledVel;

      setDisplayValue(next);
      setDragVelocity(settledVel);
      syncNotchFeedback(next);

      if (
        isDraggingRef.current ||
        Math.abs(target - next) > 0.0018 ||
        Math.abs(settledVel) > 0.002
      ) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [prefersReducedMotion, syncNotchFeedback]);

  useEffect(() => {
    return () => stopLoop();
  }, [stopLoop]);

  const valueFromClientX = useCallback((clientX: number): number => {
    const el = trackRef.current;
    if (!el) return targetRef.current;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return targetRef.current;
    const ratio = (clientX - rect.left) / rect.width;
    return clampMood(ratio * MAX_MOOD_INDEX);
  }, []);

  // Horizontal Slider Track Pointer Handlers
  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    unlockRuangHatiAudio();
    hasInteractedRef.current = true;
    isDraggingRef.current = true;
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic pointer events
    }
    targetRef.current = valueFromClientX(e.clientX);
    startLoop();
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    targetRef.current = valueFromClientX(e.clientX);
    startLoop();
  };

  const finishTrackDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Safe no-op
    }
    // Smoothly settle onto the nearest mood stop
    targetRef.current = Math.round(clampMood(targetRef.current));
    startLoop();
  };

  // Direct Horizontal Swipe on the Blob Character
  const handleBlobPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    unlockRuangHatiAudio();
    hasInteractedRef.current = true;
    isDraggingRef.current = true;
    setIsDragging(true);
    blobSwipeRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startValue: targetRef.current,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Safe no-op
    }
    startLoop();
  };

  const handleBlobPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const swipe = blobSwipeRef.current;
    if (!swipe || swipe.pointerId !== e.pointerId) return;
    const dx = e.clientX - swipe.startX;
    // 32px horizontal glide = 1 mood step
    targetRef.current = clampMood(swipe.startValue + dx / 32);
    startLoop();
  };

  const finishBlobSwipe = (e: React.PointerEvent<HTMLDivElement>) => {
    const swipe = blobSwipeRef.current;
    if (!swipe || swipe.pointerId !== e.pointerId) return;
    blobSwipeRef.current = null;
    isDraggingRef.current = false;
    setIsDragging(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Safe no-op
    }
    targetRef.current = Math.round(clampMood(targetRef.current));
    startLoop();
  };

  // Keyboard Accessibility for Slider
  const handleSliderKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    let nextTarget: number | null = null;
    const currentIdx = Math.round(targetRef.current);
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      nextTarget = clampMood(currentIdx + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      nextTarget = clampMood(currentIdx - 1);
    } else if (e.key === 'Home') {
      nextTarget = 0;
    } else if (e.key === 'End') {
      nextTarget = MAX_MOOD_INDEX;
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const confirmed = MOOD_SLIDER_SPECS[currentIdx];
      onConfirmMood(confirmed.id);
      return;
    }

    if (nextTarget !== null) {
      e.preventDefault();
      unlockRuangHatiAudio();
      hasInteractedRef.current = true;
      targetRef.current = nextTarget;
      startLoop();
    }
  };

  const activeIndex = Math.round(clampMood(displayValue));
  const activeSpec = MOOD_SLIDER_SPECS[activeIndex];
  const progressPct = (clampMood(displayValue) / MAX_MOOD_INDEX) * 100;
  const [accentR, accentG, accentB] = getLiveSliderRgb(displayValue, isDarkMode);
  const accentColor = `rgb(${accentR}, ${accentG}, ${accentB})`;
  const accentGlow = `rgba(${accentR}, ${accentG}, ${accentB}, ${isDarkMode ? 0.45 : 0.34})`;

  return (
    <motion.div
      initial={false}
      exit={
        prefersReducedMotion
          ? { opacity: 0, transition: { duration: 0.08 } }
          : {
              opacity: 0,
              y: direction > 0 ? -12 : 10,
              transition: { duration: 0.12, ease: EXIT_EASE },
            }
      }
      className="flex-1 min-h-0 overflow-y-auto scrollbar-none px-6 sm:px-8 flex flex-col items-center justify-between w-full max-w-xl mx-auto"
      style={{
        paddingTop: 'clamp(10px, 3vh, 32px)',
        paddingBottom: 'calc(22px + env(safe-area-inset-bottom, 0px))',
      }}
    >
      {/* 1. Editorial Header Prompt */}
      <div className="w-full text-center max-w-md shrink-0">
        <h1
          className="text-[26px] sm:text-[32px] font-extrabold tracking-[-0.025em] leading-[1.18]"
          style={{ color: 'var(--text-primary)' }}
        >
          {question.title}
        </h1>
        <p
          className="text-[13.5px] sm:text-[14.5px] font-medium leading-relaxed mt-2"
          style={{ color: 'var(--text-secondary)' }}
        >
          Geser perlahan untuk mencocokkan suasana hatimu.
        </p>
      </div>

      {/* 2. Center Focal Stage — Interactive Blurred Morphing Blob + Live Mood Label */}
      <div className="flex-1 flex flex-col items-center justify-center w-full py-2 min-h-[268px]">
        <div
          onPointerDown={handleBlobPointerDown}
          onPointerMove={handleBlobPointerMove}
          onPointerUp={finishBlobSwipe}
          onPointerCancel={finishBlobSwipe}
          className="flex items-center justify-center touch-none cursor-grab active:cursor-grabbing select-none"
        >
          <RuangHatiMoodBlob
            moodValue={displayValue}
            isDarkMode={isDarkMode}
            dragVelocity={dragVelocity}
          />
        </div>

        {/* Live Mood Name & Empathetic Caption */}
        <div className="text-center mt-1 px-2 min-h-[72px] flex flex-col items-center justify-start">
          <h2
            className="text-[24px] sm:text-[27px] font-extrabold tracking-[-0.02em] leading-tight transition-colors duration-150"
            style={{ color: 'var(--text-primary)' }}
          >
            {activeSpec.label}
          </h2>
          <p
            className="text-[13px] sm:text-[14px] font-medium leading-relaxed mt-1.5 max-w-[300px]"
            style={{ color: 'var(--text-secondary)' }}
          >
            {activeSpec.caption}
          </p>
        </div>
      </div>

      {/* 3. Horizontal Mood Slider + Primary Confirm Action */}
      <div className="w-full max-w-md flex flex-col items-center shrink-0">
        {/* Horizontal Touch-Friendly Mood Slider */}
        <div className="w-full px-1 mb-5">
          <div
            ref={trackRef}
            role="slider"
            tabIndex={0}
            aria-label="Pilih suasana hatimu saat ini"
            aria-valuemin={0}
            aria-valuemax={MAX_MOOD_INDEX}
            aria-valuenow={activeIndex}
            aria-valuetext={activeSpec.label}
            onPointerDown={handleTrackPointerDown}
            onPointerMove={handleTrackPointerMove}
            onPointerUp={finishTrackDrag}
            onPointerCancel={finishTrackDrag}
            onKeyDown={handleSliderKeyDown}
            className="relative w-full h-[52px] flex items-center touch-none select-none cursor-pointer focus-visible:outline-none"
          >
            {/* Base Track Rail */}
            <div
              className="relative w-full h-[10px] rounded-full overflow-hidden"
              style={{
                background: isDarkMode
                  ? 'rgba(255, 255, 255, 0.11)'
                  : 'rgba(15, 23, 42, 0.08)',
              }}
            >
              {/* Live Tinted Fill Bar */}
              <div
                className="absolute inset-y-0 left-0 rounded-full"
                style={{
                  width: `${progressPct}%`,
                  background: `linear-gradient(90deg, rgba(${accentR}, ${accentG}, ${accentB}, 0.55) 0%, ${accentColor} 100%)`,
                }}
              />
            </div>

            {/* Subtle Spectrum Stops along the Track */}
            <div
              className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex items-center justify-between px-[5px] pointer-events-none"
              aria-hidden="true"
            >
              {MOOD_SLIDER_SPECS.map((spec, idx) => {
                const isPassed = idx <= displayValue + 0.15;
                const isCurrent = idx === activeIndex;
                return (
                  <span
                    key={spec.id}
                    className="rounded-full transition-opacity duration-150"
                    style={{
                      width: isCurrent ? '0px' : '4px',
                      height: isCurrent ? '0px' : '4px',
                      background: isPassed
                        ? 'rgba(255, 255, 255, 0.72)'
                        : isDarkMode
                        ? 'rgba(255, 255, 255, 0.24)'
                        : 'rgba(15, 23, 42, 0.18)',
                      opacity: isCurrent ? 0 : 0.85,
                    }}
                  />
                );
              })}
            </div>

            {/* Tactile Glowing Thumb */}
            <div
              className="absolute top-1/2 pointer-events-none"
              style={{
                left: `${progressPct}%`,
                transform: `translate3d(-50%, -50%, 0) scale(${isDragging ? 1.15 : 1})`,
                transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <div
                className="w-[30px] h-[30px] rounded-full flex items-center justify-center"
                style={{
                  background: '#FFFFFF',
                  border: `3px solid ${accentColor}`,
                  boxShadow: isDragging
                    ? `0 6px 20px ${accentGlow}, 0 0 0 6px rgba(${accentR}, ${accentG}, ${accentB}, 0.16)`
                    : `0 4px 14px ${accentGlow}, 0 1px 4px rgba(15, 23, 42, 0.14)`,
                }}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ background: accentColor }}
                />
              </div>
            </div>
          </div>

          {/* Quiet Unboxed Endpoint Labels */}
          <div
            className="flex items-center justify-between text-[11px] font-semibold tracking-wide px-0.5 -mt-1.5"
            style={{ color: 'var(--text-muted)' }}
          >
            <span>Sedih</span>
            <span>Tenang</span>
            <span>Bersyukur</span>
          </div>
        </div>

        {/* Primary Confirm CTA in Thumb Zone */}
        <button
          type="button"
          onClick={() => onConfirmMood(activeSpec.id)}
          className="w-full h-[52px] rounded-full bg-gradient-blue-active text-white font-extrabold text-[14.5px] tracking-wide shadow-glow-blue flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer"
        >
          <span>Lanjutkan</span>
          <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
        </button>

        {/* Clean Saved Guide Resume Link (No Sparkle/Blink Icon) */}
        {hasSavedGuide && (
          <button
            type="button"
            onClick={onResumeSavedGuide}
            className="mt-3 py-1.5 text-[12.5px] font-semibold transition-opacity hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--text-accent)' }}
          >
            Buka panduan terakhirmu
          </button>
        )}
      </div>
    </motion.div>
  );
};
