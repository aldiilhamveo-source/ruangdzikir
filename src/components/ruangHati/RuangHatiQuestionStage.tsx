import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ChevronLeft } from 'lucide-react';
import { RuangHatiAnswers, RuangHatiQuestion } from '../../data/ruangHatiData';
import { EmotionId } from '../../data/ruangHatiContextEngine';
import { getMoodUiTokens } from './RuangHatiMoodBlob';
import { usePerformanceConfig } from '../../performance';

const EXIT_EASE: [number, number, number, number] = [0.4, 0, 0.2, 1];

interface RuangHatiQuestionStageProps {
  question: RuangHatiQuestion;
  selectedValue: string | number | null;
  justSelectedId: string | number | null;
  direction: 1 | -1;
  isDarkMode: boolean;
  mood?: EmotionId | null;
  questionStep: number;
  hasSavedGuide: boolean;
  /** True on initial cold entry to Question 1 so iOS finishes route layout before launching stagger */
  isInitialMount?: boolean;
  /** True when pre-rendered behind an active Shape Transition so content is 100% ready upon reveal */
  instantReveal?: boolean;
  onSelectChoice: (field: keyof RuangHatiAnswers, value: string | number) => void;
  onPreviousQuestion: () => void;
  onResumeSavedGuide: () => void;
}

type CssVarStyle = React.CSSProperties & {
  '--rh-delay'?: string;
};

/**
 * Pure GPU-composited sequential staggered entrance stage for Ruang Hati questions.
 * - Uses native CSS @keyframes (translate3d + scale + opacity only) on the compositor thread
 *   so animations run at locked 60/120fps on BOTH iOS Safari and Android Chrome/WebView
 *   without flickering or main-thread JS contention.
 * - Applies a 2-frame double-rAF readiness gate on cold entry into Question 1 so iOS Safari
 *   completes HomeView unmount & layout before triggering the sequential chip cascade.
 */
export const RuangHatiQuestionStage: React.FC<RuangHatiQuestionStageProps> = ({
  question,
  selectedValue,
  justSelectedId,
  direction,
  isDarkMode,
  mood = null,
  questionStep,
  hasSavedGuide,
  isInitialMount = false,
  instantReveal = false,
  onSelectChoice,
  onPreviousQuestion,
  onResumeSavedGuide,
}) => {
  const osReducedMotion = useReducedMotion();
  const perfConfig = usePerformanceConfig();
  const prefersReducedMotion = Boolean(osReducedMotion || perfConfig.reducedMotion || perfConfig.tier === 'minimal');
  const effectiveInstantReveal = Boolean(instantReveal || !perfConfig.enableStaggeredEntrances);
  const uiTokens = getMoodUiTokens(mood, isDarkMode);
  const [isStageReady, setIsStageReady] = useState<boolean>(() => effectiveInstantReveal || !isInitialMount);

  useEffect(() => {
    if (isStageReady || effectiveInstantReveal) return;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setIsStageReady(true);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [isStageReady, effectiveInstantReveal]);

  // Split headline into words for a natural, subtle top-to-bottom sequential line reveal
  // while preserving 100% native browser text wrapping and zero layout shift.
  const titleWords = question.title.split(' ');
  const wordStaggerMs = titleWords.length > 7 ? 22 : 30;
  const chipBaseDelayMs = 210;
  const chipStaggerMs = question.choices.length > 7 ? 58 : 72;
  const footerDelayMs = Math.min(
    840,
    chipBaseDelayMs + Math.min(question.choices.length, 7) * chipStaggerMs + 90
  );

  const pillBackdropFilter =
    perfConfig.blurMode === 'full'
      ? 'blur(20px) saturate(165%)'
      : perfConfig.blurMode === 'reduced'
      ? 'blur(10px) saturate(140%)'
      : undefined;

  return (
    <motion.div
      initial={false}
      exit={
        prefersReducedMotion || !perfConfig.enableStaggeredEntrances
          ? { opacity: 0, transition: { duration: 0.08 } }
          : {
              opacity: 0,
              y: direction > 0 ? -12 : 10,
              transition: { duration: 0.12, ease: EXIT_EASE },
            }
      }
      className={`flex-1 overflow-y-auto scrollbar-none px-6 sm:px-8 flex flex-col justify-start md:justify-center w-full max-w-2xl mx-auto ${
        effectiveInstantReveal ? 'rh-stage-instant' : isStageReady ? 'rh-stage-ready' : 'rh-stage-pending'
      }`}
      style={{
        paddingTop: 'clamp(28px, 8vh, 84px)',
        paddingBottom: 'calc(44px + env(safe-area-inset-bottom, 0px))',
      }}
    >
      {/* 1. Oversized Editorial Prompt — Sequential Upward Reveal */}
      <div className="text-left max-w-xl mb-8 sm:mb-10">
        <h1
          className="text-[30px] sm:text-[36px] md:text-[40px] font-extrabold tracking-[-0.025em] leading-[1.16]"
          style={{ color: 'var(--text-primary)' }}
          aria-label={question.title}
        >
          {titleWords.map((word, wordIdx) => (
            <React.Fragment key={`${word}-${wordIdx}`}>
              <span
                aria-hidden="true"
                className="rh-word-enter"
                style={
                  {
                    '--rh-delay': `${wordIdx * wordStaggerMs}ms`,
                  } as CssVarStyle
                }
              >
                {word}
              </span>
              {wordIdx < titleWords.length - 1 ? ' ' : ''}
            </React.Fragment>
          ))}
        </h1>

        {/* 2. Supporting Description — Enters ~135ms after Question */}
        <p
          className="rh-subtitle-enter text-[14.5px] sm:text-[15.5px] font-medium leading-relaxed mt-3.5"
          style={
            {
              color: 'var(--text-secondary)',
              '--rh-delay': '135ms',
            } as CssVarStyle
          }
        >
          {question.subtitle}
        </p>
      </div>

      {/* 3. Natural-Width Left-Aligned Floating Choice Chips — Individually Staggered */}
      <div
        className="flex flex-wrap justify-start items-start gap-2.5 sm:gap-3 w-full text-left"
        role="radiogroup"
        aria-label={question.title}
      >
        {question.choices.map((choice, idx) => {
          const isSelected = selectedValue === choice.id;
          const isJustTapped = justSelectedId === choice.id;
          const hasActiveTap = justSelectedId !== null;
          const isDimmedSibling = hasActiveTap && !isJustTapped;

          const chipStateClass = isJustTapped
            ? 'is-tapped'
            : isDimmedSibling
            ? 'is-dimmed'
            : '';

          return (
            <div
              key={`${question.step}-${String(choice.id)}`}
              className="rh-chip-slot"
              style={
                {
                  '--rh-delay': `${chipBaseDelayMs + idx * chipStaggerMs}ms`,
                } as CssVarStyle
              }
            >
              <button
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelectChoice(question.field, choice.id)}
                className={`rh-choice-chip ${chipStateClass} inline-flex w-auto max-w-full items-center justify-start px-4.5 py-2.5 min-h-[44px] rounded-full text-[14px] sm:text-[14.5px] font-semibold tracking-tight cursor-pointer text-left`}
                style={
                  isSelected
                    ? {
                        background: uiTokens.glassSelectedBg,
                        border: uiTokens.glassSelectedBorder,
                        color: uiTokens.buttonTextColor,
                        boxShadow: uiTokens.glassSelectedShadow,
                        ...(pillBackdropFilter
                          ? { backdropFilter: pillBackdropFilter, WebkitBackdropFilter: pillBackdropFilter }
                          : {}),
                      }
                    : {
                        background:
                          perfConfig.blurMode === 'none'
                            ? isDarkMode
                              ? 'rgba(24, 30, 38, 0.90)'
                              : 'rgba(255, 255, 255, 0.90)'
                            : uiTokens.glassPillBg,
                        border: uiTokens.glassPillBorder,
                        color: 'var(--text-primary)',
                        boxShadow: uiTokens.glassPillShadow,
                        ...(pillBackdropFilter
                          ? { backdropFilter: pillBackdropFilter, WebkitBackdropFilter: pillBackdropFilter }
                          : {}),
                      }
                }
              >
                <span>{choice.label}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* 4. Subtle Previous Step Control / Resume Previous Session */}
      <div
        className="rh-footer-enter mt-10 flex items-center justify-between gap-4 flex-wrap"
        style={
          {
            '--rh-delay': `${footerDelayMs}ms`,
          } as CssVarStyle
        }
      >
        {questionStep > 0 ? (
          <button
            type="button"
            onClick={onPreviousQuestion}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold transition-opacity hover:opacity-80 cursor-pointer py-1.5"
            style={{ color: 'var(--text-secondary)' }}
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={2.2} />
            <span>Pertanyaan sebelumnya</span>
          </button>
        ) : hasSavedGuide ? (
          <button
            type="button"
            onClick={onResumeSavedGuide}
            className="inline-flex items-center text-[12.5px] font-semibold transition-opacity hover:opacity-85 cursor-pointer py-1.5"
            style={{ color: uiTokens.accentText }}
          >
            <span>Buka panduan terakhirmu</span>
          </button>
        ) : (
          <span />
        )}
      </div>
    </motion.div>
  );
};
