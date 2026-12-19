import { useEffect } from 'react';
import { motion } from 'motion/react';

interface SplashProps {
  themeColor?: 'blue' | 'pink';
  onComplete: () => void;
}

export default function Splash({ themeColor = 'blue', onComplete }: SplashProps) {
  useEffect(() => {
    // Elegant transition entry of 2.0 seconds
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
        contentVisibility: 'auto',
        background: 'var(--app-bg)'
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-8 w-full max-w-md mx-auto overflow-hidden text-center"
    >
      {/* Background Orbs */}
      <div className="absolute top-[-10%] right-[-20%] w-96 h-96 app-blob-1 rounded-full blur-[80px] -z-10 pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-20%] w-96 h-96 app-blob-2 rounded-full blur-[80px] -z-10 pointer-events-none"></div>
      
      <div className="flex flex-col items-center justify-center">
        {/* Serene Minimal SVG Tasbih Icon with Custom Outlining and Fade Anim */}
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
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
              ease: "easeInOut"
            }}
          >
            {/* Connecting Loop String */}
            <motion.circle 
              cx="12" cy="10.5" r="5.5" 
              stroke="currentColor" 
              strokeWidth="1.2" 
              className="opacity-25"
              fill="none"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.0, ease: "easeInOut" }}
            />

            {/* 8 beautiful, symmetric, bold solid beads with sequenced fade-ins */}
            <motion.circle cx="12" cy="5" r="2.1" fill="currentColor" stroke="none"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, delay: 0.1 }} />
            <motion.circle cx="15.8" cy="6.6" r="2.1" fill="currentColor" stroke="none"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, delay: 0.2 }} />
            <motion.circle cx="17.5" cy="10.5" r="2.1" fill="currentColor" stroke="none"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, delay: 0.3 }} />
            <motion.circle cx="15.8" cy="14.4" r="2.1" fill="currentColor" stroke="none"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, delay: 0.4 }} />
            
            {/* Leader bead, slightly larger */}
            <motion.circle cx="12" cy="16" r="2.6" fill="currentColor" stroke="none"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, delay: 0.5 }} />
            
            <motion.circle cx="8.2" cy="14.4" r="2.1" fill="currentColor" stroke="none"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, delay: 0.6 }} />
            <motion.circle cx="6.5" cy="10.5" r="2.1" fill="currentColor" stroke="none"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, delay: 0.7 }} />
            <motion.circle cx="8.2" cy="6.6" r="2.1" fill="currentColor" stroke="none"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, delay: 0.8 }} />
            
            {/* Minimal clean solid tassel tail design */}
            <motion.path
              d="M12 17v2.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.3, ease: "easeInOut", delay: 0.9 }}
            />
            <motion.path
              d="M10 19.5h4"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.3, ease: "easeInOut", delay: 1.0 }}
            />
          </motion.svg>
        </motion.div>

        {/* Title */}
        <motion.h1
          initial={{ y: 15, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.25, duration: 0.7 }}
          className="text-3.5xl font-extrabold tracking-tight text-slate-800"
        >
          Ruang Dzikir
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ y: 15, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.45, duration: 0.7 }}
          className="text-xs font-bold text-slate-400 mt-2.5 tracking-widest uppercase"
        >
          Doa & Dzikir Harian
        </motion.p>
      </div>

      {/* Structured Branding at Absolute Bottom */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="absolute bottom-8 flex flex-col items-center select-none text-center gap-1"
      >
        <span className="text-[11px] font-extrabold tracking-[0.25em] text-[#64748B] font-sans">
          RUANG DZIKIR
        </span>
        <span className="text-[10px] text-[#94A3B8] font-medium font-sans">
          Aldi Ilham © 2026
        </span>
      </motion.div>
    </motion.div>
  );
}
