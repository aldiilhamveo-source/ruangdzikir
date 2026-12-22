import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, ChevronLeft } from 'lucide-react';
import HomeScreenTutorial from './HomeScreenTutorial';
import HabitChecklist from './HabitChecklist';
import { useUserHabits, HabitId } from '../hooks/useUserHabits';
import { TasbihBeadsIcon } from './ui/IslamicAtmosphereArtwork';
import { GlassIconBadge } from './ui/GlassUI';

interface OnboardingProps {
  onComplete: (name: string, theme: 'blue' | 'pink') => void;
  themeColor: 'blue' | 'pink';
  setThemeColor: (theme: 'blue' | 'pink') => void;
}

export default function Onboarding({ onComplete, themeColor, setThemeColor }: OnboardingProps) {
  const [currentStep, setCurrentStep] = useState<'form' | 'habits' | 'tutorial'>('form');
  const [nameInput, setNameInput] = useState('');
  const [draftHabits, setDraftHabits] = useState<HabitId[]>([]);
  const { saveHabits } = useUserHabits();
  const inputRef = useRef<HTMLInputElement>(null);

  const isStandalone = () => {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true
    );
  };

  useEffect(() => {
    if (currentStep === 'form' && inputRef.current) {
      inputRef.current.focus();
    }
  }, [currentStep]);

  const handleToggleDraftHabit = (id: HabitId) => {
    setDraftHabits((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleFormSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!nameInput.trim()) return;

    localStorage.setItem('themeColor', themeColor);
    localStorage.setItem('ruangDzikir_userName', nameInput.trim());
    setCurrentStep('habits');
  };

  const finishHabitsStep = (habitsToSave: HabitId[]) => {
    saveHabits(habitsToSave);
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
      className="app-root-shell flex flex-col justify-center items-center relative p-5 overflow-hidden md:py-10"
      style={{ background: 'var(--app-bg)' }}
    >
      <div
        aria-hidden="true"
        className="absolute top-[12%] left-[-26%] w-[480px] h-[480px] rounded-full -z-10 pointer-events-none"
        style={{ background: 'radial-gradient(circle, var(--primary-soft) 0%, transparent 72%)' }}
      />

      <div className="w-full max-w-[380px] flex flex-col gap-5 items-center">
        <AnimatePresence mode="wait">
          {currentStep === 'form' && (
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
                      borderColor: themeColor === 'blue' ? '#2F7CF6' : 'var(--glass-border)',
                      boxShadow: themeColor === 'blue' ? '0 6px 18px rgba(47, 124, 246, 0.18)' : 'none',
                    }}
                  >
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center shadow-xs"
                      style={{ background: 'linear-gradient(135deg, #3D88FA 0%, #2B74EE 100%)' }}
                    >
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
                      borderColor: themeColor === 'pink' ? '#E84A7F' : 'var(--glass-border)',
                      boxShadow: themeColor === 'pink' ? '0 6px 18px rgba(232, 74, 127, 0.18)' : 'none',
                    }}
                  >
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center shadow-xs"
                      style={{ background: 'linear-gradient(135deg, #F05E8F 0%, #E24177 100%)' }}
                    >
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
                Lanjut
              </button>
            </motion.form>
          )}

          {currentStep === 'habits' && (
            <motion.div
              key="onboarding-habits"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="w-full glass-panel p-6 rounded-[30px] flex flex-col items-center text-center max-h-[88dvh]"
            >
              <div className="w-full flex items-center justify-between mb-3">
                <button
                  type="button"
                  onClick={() => setCurrentStep('form')}
                  aria-label="Kembali"
                  className="w-8 h-8 rounded-full flex items-center justify-center border cursor-pointer active:scale-95 transition-transform"
                  style={{
                    background: 'var(--glass-bg-subtle)',
                    borderColor: 'var(--glass-border)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <ChevronLeft className="w-4 h-4" strokeWidth={2.2} />
                </button>
                <span
                  className="text-[10px] font-extrabold uppercase tracking-[0.12em]"
                  style={{ color: 'var(--text-accent)' }}
                >
                  Opsional
                </span>
                <div className="w-8" />
              </div>

              <h2
                className="text-[20px] font-extrabold mb-1 tracking-tight leading-snug"
                style={{ color: 'var(--text-primary)' }}
              >
                Kebiasaanmu Saat Ini
              </h2>
              <p
                className="text-[12px] leading-relaxed mb-4 px-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                Centang yang sedang atau ingin kamu jalani agar tampilan beranda lebih pas. Semua bisa diubah kapan saja di Pengaturan.
              </p>

              <div className="w-full overflow-y-auto scrollbar-none mb-4 pr-0.5">
                <HabitChecklist selectedHabits={draftHabits} onToggle={handleToggleDraftHabit} />
              </div>

              <button
                type="button"
                onClick={() => finishHabitsStep(draftHabits)}
                className="w-full h-12 bg-gradient-blue-active text-white rounded-full font-bold hover:opacity-95 active:scale-[0.98] transition-all text-[13px] tracking-wide cursor-pointer shadow-glow-blue border border-white/25"
              >
                {draftHabits.length > 0 ? `Simpan & Mulai (${draftHabits.length})` : 'Mulai Dzikir'}
              </button>

              <button
                type="button"
                onClick={() => finishHabitsStep([])}
                className="mt-2.5 text-[12px] font-semibold cursor-pointer hover:opacity-80 transition-opacity"
                style={{ color: 'var(--text-secondary)' }}
              >
                Lewati dulu
              </button>
            </motion.div>
          )}

          {currentStep === 'tutorial' && (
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
