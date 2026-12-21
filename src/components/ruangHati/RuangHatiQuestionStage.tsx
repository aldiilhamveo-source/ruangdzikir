import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, Sparkles } from 'lucide-react';
import { RuangHatiAnswers, RuangHatiQuestion } from '../../data/ruangHatiData';

/** Signature AI-assistant fluid deceleration curve — zero bounce, zero overshoot */
const SILK_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EXIT_EASE: [number, number, number, number] = [0.4, 0, 0.2, 1];

interface RuangHatiQuestionStageProps {
  question: RuangHatiQuestion;
  selectedValue: string | number | null;
  justSelectedId: string | number | null;
  direction: 1 | -1;
  isDarkMode: boolean;
  questionStep: number;
  hasSavedGuide: boolean;
  onSelectChoice: (field: keyof RuangHatiAnswers, value: string | number) => void;
  onPreviousQuestion: () => void;
  onResumeSavedGuide: () => void;
}

/**
 * Sequential staggered entrance stage for Ruang Hati personalization questions.
 * Reveals:
 * 1. Main question headline with subtle sequential word/line cascade (preserving natural wrap)
 * 2. Supporting description (150ms after headline)
 * 3. Every choice chip individually from bottom (80ms stagger, left-to-right row flow)
 * 4. Subtle footer navigation control
 */
export const RuangHatiQuestionStage: React.FC<RuangHatiQuestionStageProps> = ({
  question,
  selectedValue,
  justSelectedId,
  direction,
  isDarkMode,
  questionStep,
  hasSavedGuide,
  onSelectChoice,
  onPreviousQuestion,
  onResumeSavedGuide,
}) => {
  const prefersReducedMotion = useReducedMotion();

  // Split title into words to create a natural, subtle top-to-bottom sequential line reveal
  // while keeping 100% native browser text wrapping and zero layout shift.
  const titleWords = question.title.split(' ');
  const wordStagger = titleWords.length > 7 ? 0.022 : 0.032;

  const chipBaseDelay = prefersReducedMotion ? 0 : 0.28;
  const chipStagger = prefersReducedMotion ? 0 : 0.08;
  const footerDelay = prefersReducedMotion
    ? 0
    : Math.min(0.88, chipBaseDelay + Math.min(question.choices.length, 6) * 0.068 + 0.08);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={
        prefersReducedMotion
          ? { opacity: 0, transition: { duration: 0.16 } }
          : {
              opacity: 0,
              y: direction > 0 ? -18 : 16,
              transition: { duration: 0.28, ease: EXIT_EASE },
            }
      }
      className="flex-1 overflow-y-auto scrollbar-none px-6 sm:px-8 flex flex-col justify-start md:justify-center w-full max-w-2xl mx-auto"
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
          {prefersReducedMotion ? (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.22 }}
            >
              {question.title}
            </motion.span>
          ) : (
            titleWords.map((word, wordIdx) => (
              <React.Fragment key={`${word}-${wordIdx}`}>
                <motion.span
                  aria-hidden="true"
                  className="inline-block will-change-transform"
                  initial={{ opacity: 0, y: 24, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: 0.62,
                    delay: wordIdx * wordStagger,
                    ease: SILK_EASE,
                  }}
                >
                  {word}
                </motion.span>
                {wordIdx < titleWords.length - 1 ? ' ' : ''}
              </React.Fragment>
            ))
          )}
        </h1>

        {/* 2. Supporting Description — Enters ~150ms after Question */}
        <motion.p
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: prefersReducedMotion ? 0.2 : 0.58,
            delay: prefersReducedMotion ? 0 : 0.15,
            ease: SILK_EASE,
          }}
          className="text-[14.5px] sm:text-[15.5px] font-medium leading-relaxed mt-3.5 will-change-transform"
          style={{ color: 'var(--text-secondary)' }}
        >
          {question.subtitle}
        </motion.p>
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

          return (
            <motion.button
              key={`${question.step}-${String(choice.id)}`}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectChoice(question.field, choice.id)}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 18, scale: 0.97 }
              }
              animate={
                isJustTapped
                  ? {
                      opacity: 1,
                      y: 0,
                      scale: prefersReducedMotion ? 1 : 1.025,
                      transition: { duration: 0.22, ease: SILK_EASE },
                    }
                  : isDimmedSibling
                  ? {
                      opacity: 0.52,
                      y: 0,
                      scale: 0.99,
                      transition: { duration: 0.2, ease: EXIT_EASE },
                    }
                  : {
                      opacity: 1,
                      y: 0,
                      scale: 1,
                      transition: {
                        duration: prefersReducedMotion ? 0.18 : 0.48,
                        delay: chipBaseDelay + idx * chipStagger,
                        ease: SILK_EASE,
                      },
                    }
              }
              whileTap={prefersReducedMotion ? undefined : { scale: 0.965 }}
              className="inline-flex w-auto max-w-full items-center justify-start px-4.5 py-2.5 min-h-[44px] rounded-full text-[14px] sm:text-[14.5px] font-semibold tracking-tight cursor-pointer text-left will-change-transform transition-[background,box-shadow,color] duration-200"
              style={
                isSelected
                  ? {
                      background: 'var(--primary-gradient)',
                      color: '#ffffff',
                      boxShadow: isJustTapped
                        ? '0 10px 28px -4px var(--primary-glow)'
                        : '0 8px 22px -6px var(--primary-glow)',
                    }
                  : {
                      background: isDarkMode
                        ? 'rgba(255, 255, 255, 0.08)'
                        : 'rgba(255, 255, 255, 0.80)',
                      color: 'var(--text-primary)',
                      boxShadow: isDarkMode
                        ? 'inset 0 1px 0 rgba(255, 255, 255, 0.08)'
                        : '0 2px 10px rgba(15, 23, 42, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
                    }
              }
            >
              <span>{choice.label}</span>
            </motion.button>
          );
        })}
      </div>

      {/* 4. Subtle Previous Step Control / Resume Previous Session */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: prefersReducedMotion ? 0.18 : 0.44,
          delay: footerDelay,
          ease: SILK_EASE,
        }}
        className="mt-10 flex items-center justify-between gap-4 flex-wrap"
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
            className="inline-flex items-center gap-2 text-[12.5px] font-semibold transition-opacity hover:opacity-85 cursor-pointer py-1.5"
            style={{ color: 'var(--text-accent)' }}
          >
            <Sparkles className="w-3.5 h-3.5" strokeWidth={2.1} />
            <span>Buka panduan terakhirmu</span>
          </button>
        ) : (
          <span />
        )}
      </motion.div>
    </motion.div>
  );
};
