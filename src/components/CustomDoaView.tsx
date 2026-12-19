import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Info } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import AppDetailHeader from './AppDetailHeader';
import { GlassCard, GlassToggle } from './ui/GlassUI';

export default function CustomDoaView({
  onBack,
}: {
  onBack: () => void;
  themeColor?: 'blue' | 'pink';
}) {
  const [customDoa, setCustomDoa] = useLocalStorage<any>('ruangDzikir_customDoa', {
    title: '',
    content: '',
    showAfterPostPrayerDzikir: true,
    showAfterDzikir: true,
    updatedAt: Date.now(),
  });

  const [title, setTitle] = useState(customDoa?.title || '');
  const [content, setContent] = useState(
    customDoa?.content || customDoa?.translation || customDoa?.latin || customDoa?.arabic || ''
  );
  const [showAfterPostPrayerDzikir, setShowAfterPostPrayerDzikir] = useState(
    customDoa?.showAfterPostPrayerDzikir !== undefined
      ? customDoa.showAfterPostPrayerDzikir
      : customDoa?.showAfterDzikir !== undefined
      ? customDoa.showAfterDzikir
      : true
  );

  const [saveStatus, setSaveStatus] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const handleSave = () => {
    if (!title.trim() || !content.trim()) {
      setSaveStatus({ type: 'error', text: 'Judul dan isi doa belum boleh kosong.' });
      setTimeout(() => setSaveStatus(null), 3000);
      return;
    }

    setCustomDoa({
      title: title.trim(),
      content: content.trim(),
      showAfterPostPrayerDzikir,
      showAfterDzikir: showAfterPostPrayerDzikir,
      updatedAt: Date.now(),
    });

    setSaveStatus({ type: 'ok', text: 'Doa pribadi berhasil disimpan!' });
    setTimeout(() => {
      setSaveStatus(null);
      onBack();
    }, 1000);
  };

  return (
    <motion.div
      initial={{ x: 16, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 16, opacity: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="flex flex-col h-full overflow-hidden relative z-[40] bg-transparent"
    >
      <AppDetailHeader title="Atur Doa Pribadi" subtitle="Doa Khusus Pilihanmu" onBack={onBack} />

      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-none px-5 pt-5 pb-6 relative z-10">
        <div className="flex flex-col gap-4 max-w-md mx-auto text-left">
          <GlassCard radius="20px" className="p-4 flex items-start gap-3">
            <Info className="w-[18px] h-[18px] shrink-0 mt-0.5" style={{ color: 'var(--text-accent)' }} strokeWidth={2} />
            <p className="text-[12px] font-medium leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Tulis doa terbaikmu di sini. Doa tersimpan aman di perangkatmu dan dapat dibaca kapan saja dari profil atau seusai Dzikir Setelah Sholat.
            </p>
          </GlassCard>

          <GlassCard radius="26px" className="p-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="custom-doa-title"
                className="text-[11px] font-extrabold uppercase tracking-[0.1em]"
                style={{ color: 'var(--text-secondary)' }}
              >
                Judul Doa <span className="text-rose-500">*</span>
              </label>
              <input
                id="custom-doa-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Doa untuk rezeki dan ketenangan"
                className="custom-dua-input text-[14px] font-bold placeholder:text-[var(--text-muted)] placeholder:font-medium"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="custom-doa-content"
                className="text-[11px] font-extrabold uppercase tracking-[0.1em]"
                style={{ color: 'var(--text-secondary)' }}
              >
                Isi Doa <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="custom-doa-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Tulis doa pribadimu di sini..."
                className="custom-dua-textarea text-[14px] leading-relaxed font-medium h-44 placeholder:text-[var(--text-muted)]"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>

            <div
              className="pt-4 border-t flex items-center justify-between gap-4"
              style={{ borderColor: 'var(--divider-color)' }}
            >
              <div className="flex flex-col flex-1 min-w-0">
                <span className="text-[13px] font-bold leading-snug" style={{ color: 'var(--text-primary)' }}>
                  Tampilkan setelah Dzikir Sholat
                </span>
                <span className="text-[11.5px] mt-0.5 leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  Tawarkan untuk membaca doa ini begitu rangkaian dzikir selesai.
                </span>
              </div>

              <GlassToggle
                checked={showAfterPostPrayerDzikir}
                onChange={() => setShowAfterPostPrayerDzikir((prev) => !prev)}
                ariaLabel="Tampilkan setelah dzikir sholat"
              />
            </div>
          </GlassCard>
        </div>
      </div>

      {/* Docked Save Footer */}
      <div
        className="shrink-0 px-5 pt-3 border-t flex flex-col items-center gap-2 z-[40]"
        style={{
          paddingBottom: 'calc(18px + env(safe-area-inset-bottom))',
          background: 'var(--nav-bg)',
          borderColor: 'var(--divider-color)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
        }}
      >
        {saveStatus && (
          <div
            className="px-4 py-1.5 rounded-full text-[11.5px] font-bold border"
            style={
              saveStatus.type === 'ok'
                ? {
                    background: 'rgba(16, 185, 129, 0.14)',
                    borderColor: 'rgba(16, 185, 129, 0.35)',
                    color: 'rgb(16, 185, 129)',
                  }
                : {
                    background: 'rgba(244, 63, 94, 0.12)',
                    borderColor: 'rgba(244, 63, 94, 0.3)',
                    color: 'rgb(225, 29, 72)',
                  }
            }
          >
            {saveStatus.text}
          </div>
        )}
        <button
          type="button"
          onClick={handleSave}
          className="w-full max-w-md h-12 bg-gradient-blue-active text-white font-bold rounded-full shadow-glow-blue hover:opacity-95 active:scale-[0.98] transition-all border border-white/25 cursor-pointer text-[13.5px]"
        >
          Simpan Doa Pribadi
        </button>
      </div>
    </motion.div>
  );
}
