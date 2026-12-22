import { useEffect } from 'react';
import { motion } from 'motion/react';

interface SplashProps {
  themeColor?: 'blue' | 'pink';
  onComplete: () => void;
}

export default function Splash({ onComplete }: SplashProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete();
    }, 2000);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      id="splash-screen"
      style={{
        background: 'var(--app-bg)',
        isolation: 'isolate',
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-8 w-full overflow-hidden text-center"
    >
      {/* Soft radial ambient glow (no CSS filter: blur — prevents iOS Safari dark compositing boxes behind text) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 82% 14%, var(--blob-1) 0%, transparent 52%), radial-gradient(circle at 18% 86%, var(--blob-2) 0%, transparent 52%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center justify-center bg-transparent">
        {/* Serene Minimal SVG Tasbih Icon */}
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.75, ease: 'easeOut' }}
          className="w-24 h-24 glass-nav shadow-glow-blue rounded-[30px] flex items-center justify-center mb-7 text-primary-blue relative"
        >
          <motion.svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            className="w-12 h-12 text-primary-blue"
            animate={{ scale: [0.97, 1.03, 0.97] }}
            transition={{
              duration: 2.8,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            {/* Connecting Loop String */}
            <motion.circle
              cx="12"
              cy="10.5"
              r="5.5"
              stroke="currentColor"
              strokeWidth="1.2"
              className="opacity-25"
              fill="none"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.0, ease: 'easeInOut' }}
            />

            {/* 8 symmetric solid beads with sequenced fade-ins */}
            <motion.circle
              cx="12"
              cy="5"
              r="2.1"
              fill="currentColor"
              stroke="none"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, delay: 0.1 }}
            />
            <motion.circle
              cx="15.8"
              cy="6.6"
              r="2.1"
              fill="currentColor"
              stroke="none"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, delay: 0.2 }}
            />
            <motion.circle
              cx="17.5"
              cy="10.5"
              r="2.1"
              fill="currentColor"
              stroke="none"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, delay: 0.3 }}
            />
            <motion.circle
              cx="15.8"
              cy="14.4"
              r="2.1"
              fill="currentColor"
              stroke="none"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, delay: 0.4 }}
            />

            {/* Leader bead */}
            <motion.circle
              cx="12"
              cy="16"
              r="2.6"
              fill="currentColor"
              stroke="none"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, delay: 0.5 }}
            />

            <motion.circle
              cx="8.2"
              cy="14.4"
              r="2.1"
              fill="currentColor"
              stroke="none"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, delay: 0.6 }}
            />
            <motion.circle
              cx="6.5"
              cy="10.5"
              r="2.1"
              fill="currentColor"
              stroke="none"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, delay: 0.7 }}
            />
            <motion.circle
              cx="8.2"
              cy="6.6"
              r="2.1"
              fill="currentColor"
              stroke="none"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, delay: 0.8 }}
            />

            {/* Minimal tassel tail */}
            <motion.path
              d="M12 17v2.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.3, ease: 'easeInOut', delay: 0.9 }}
            />
            <motion.path
              d="M10 19.5h4"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.3, ease: 'easeInOut', delay: 1.0 }}
            />
          </motion.svg>
        </motion.div>

        {/* Title & Subtitle grouped cleanly with transparent backing */}
        <motion.div
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.25, duration: 0.65, ease: 'easeOut' }}
          className="flex flex-col items-center bg-transparent"
          style={{ backgroundColor: 'transparent' }}
        >
          <h1
            className="text-[28px] font-extrabold tracking-tight leading-tight bg-transparent"
            style={{ color: 'var(--text-primary)' }}
          >
            Ruang Dzikir
          </h1>

          <p
            className="text-xs font-bold mt-2 tracking-widest uppercase bg-transparent"
            style={{ color: 'var(--text-muted)' }}
          >
            Doa &amp; Dzikir Harian
          </p>
        </motion.div>
      </div>

      {/* Structured Branding at Absolute Bottom */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7, duration: 0.5 }}
        className="absolute z-10 flex flex-col items-center select-none text-center gap-1 bg-transparent"
        style={{
          bottom: 'max(24px, env(safe-area-inset-bottom, 0px))',
          backgroundColor: 'transparent',
        }}
      >
        <span
          className="text-[11px] font-extrabold tracking-[0.25em] font-sans bg-transparent"
          style={{ color: 'var(--text-secondary)' }}
        >
          RUANG DZIKIR
        </span>
        <span
          className="text-[10px] font-medium font-sans bg-transparent"
          style={{ color: 'var(--text-muted)' }}
        >
          Aldi Ilham © 2026
        </span>
      </motion.div>
    </motion.div>
  );
}
