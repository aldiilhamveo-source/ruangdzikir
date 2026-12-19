import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check } from 'lucide-react';
import HomeScreenTutorial from './HomeScreenTutorial';
import { TasbihBeadsIcon } from './ui/IslamicAtmosphereArtwork';
import { GlassIconBadge } from './ui/GlassUI';

interface OnboardingProps {
  onComplete: (name: string, theme: 'blue' | 'pink') => void;
  themeColor: 'blue' | 'pink';
  setThemeColor: (theme: 'blue' | 'pink') => void;
}

export default function Onboarding({ onComplete, themeColor, setThemeColor }: OnboardingProps) {
  const [currentStep, setCurrentStep] = useState<'form' | 'tutorial'>('form');
  const [nameInput, setNameInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const isStandalone = () => {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true
    );
  };

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const handleFormSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!nameInput.trim()) return;

    localStorage.setItem('themeColor', themeColor);
    localStorage.setItem('ruangDzikir_userName', nameInput.trim());

    if (isStandalone()) {
      onComplete(nameInput.trim(), themeColor);
    } else {
      setCurrentStep('tutorial');
    }
  };

  const handleCompleteAll = () => {
    onComplete(nameInput.trim(), themeColor);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col justify-center items-center min-h-[100dvh] w-full relative p-6 overflow-hidden md:py-12"
      style={{ background: 'var(--app-bg)' }}
    >
      <div className="absolute top-[20%] left-[-20%] w-96 h-96 app-blob-1 rounded-full blur-[80px] -z-10 pointer-events-none" />

      <div className="w-full max-w-[360px] flex flex-col gap-6 items-center">
        <AnimatePresence mode="wait">
          {currentStep === 'form' ? (
            <motion.form
              key="onboarding-form"
              onSubmit={handleFormSubmit}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="w-full glass-panel p-7 rounded-[30px] flex flex-col items-center text-center"
            >
              <GlassIconBadge size="lg" className="!w-[68px] !h-[68px] !rounded-[22px] mb-5">
                <TasbihBeadsIcon className="w-9 h-9" />
              </GlassIconBadge>

              <h2
                className="text-[22px] font-extrabold mb-1.5 tracking-tight leading-snug"
                style={{ color: 'var(--text-primary)' }}
              >
                Selamat Datang
              </h2>
              <p
                className="text-[12.5px] leading-relaxed mb-6 px-2"
                style={{ color: 'var(--text-secondary)' }}
              >
                Mulai dzikir harian Anda. Isi nama panggilan dan pilih tema aplikasi yang paling nyaman.
              </p>

              {/* Name Input */}
              <div className="w-full text-left mb-5">
                <label
                  htmlFor="onboarding-name"
                  className="block text-[10px] font-extrabold tracking-[0.12em] uppercase mb-1.5 pl-1"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Nama Panggilan
                </label>
                <input
                  id="onboarding-name"
                  ref={inputRef}
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Tulis nama Anda"
                  className="w-full text-center text-[14px] font-bold glass-search rounded-2xl py-3 px-4 outline-none focus:ring-2 focus:ring-[var(--primary-accent)] transition-all placeholder:text-[var(--text-muted)] placeholder:font-medium"
                  style={{ color: 'var(--text-primary)' }}
                />
              </div>

              {/* Theme Selection */}
              <div className="w-full text-left mb-6">
                <label
                  className="block text-[10px] font-extrabold tracking-[0.12em] uppercase mb-2 pl-1"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Pilih Tema
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setThemeColor('blue')}
                    className="p-3.5 rounded-2xl border cursor-pointer transition-all flex flex-col items-center gap-2 active:scale-95"
                    style={{
                      background: themeColor === 'blue' ? 'var(--glass-bg-elevated)' : 'var(--glass-bg-subtle)',
                      borderColor: themeColor === 'blue' ? '#3484F7' : 'var(--glass-border)',
                      boxShadow: themeColor === 'blue' ? '0 6px 18px rgba(52, 132, 247, 0.2)' : 'none',
                    }}
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#2D7EF4] to-[#79B9FF] flex items-center justify-center shadow-xs">
                      {themeColor === 'blue' && <Check className="w-4 h-4 text-white" strokeWidth={3} />}
                    </div>
                    <span className="text-[12px] font-bold" style={{ color: 'var(--text-primary)' }}>
                      Biru Tenang
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setThemeColor('pink')}
                    className="p-3.5 rounded-2xl border cursor-pointer transition-all flex flex-col items-center gap-2 active:scale-95"
                    style={{
                      background: themeColor === 'pink' ? 'var(--glass-bg-elevated)' : 'var(--glass-bg-subtle)',
                      borderColor: themeColor === 'pink' ? '#F14379' : 'var(--glass-border)',
                      boxShadow: themeColor === 'pink' ? '0 6px 18px rgba(241, 67, 121, 0.2)' : 'none',
                    }}
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#EC3C78] to-[#FF9FC2] flex items-center justify-center shadow-xs">
                      {themeColor === 'pink' && <Check className="w-4 h-4 text-white" strokeWidth={3} />}
                    </div>
                    <span className="text-[12px] font-bold" style={{ color: 'var(--text-primary)' }}>
                      Pink Lembut
                    </span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={!nameInput.trim()}
                className="w-full h-12 bg-gradient-blue-active text-white rounded-full font-bold hover:opacity-95 active:scale-[0.98] transition-all text-[13px] tracking-wide disabled:opacity-45 disabled:pointer-events-none cursor-pointer shadow-glow-blue border border-white/25"
              >
                Mulai Dzikir
              </button>
            </motion.form>
          ) : (
            <motion.div
              key="onboarding-tutorial"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="w-full glass-panel p-6 rounded-[30px]"
            >
              <HomeScreenTutorial onNext={handleCompleteAll} onSkip={handleCompleteAll} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
