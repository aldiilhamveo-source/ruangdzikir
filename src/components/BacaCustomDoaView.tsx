import React, { useState } from 'react';
import { motion } from 'motion/react';
import { BookHeart, Pencil, Copy, Check, CheckCircle2 } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import AppDetailHeader from './AppDetailHeader';
import ReadingFinishButton from './ReadingFinishButton';
import { GlassCard, GlassIconBadge } from './ui/GlassUI';

interface CustomDoaData {
  title: string;
  content?: string;
  arabic?: string;
  latin?: string;
  translation?: string;
  showAfterDzikir: boolean;
  showAfterPostPrayerDzikir?: boolean;
}

export default function BacaCustomDoaView({
  onBack,
  navigateTo,
}: {
  onBack: () => void;
  navigateTo: (tab: string) => void;
  themeColor?: 'blue' | 'pink';
}) {
  const [customDoa] = useLocalStorage<CustomDoaData>('ruangDzikir_customDoa', {
    title: '',
    showAfterDzikir: false,
  });

  const [copied, setCopied] = useState(false);

  const doaText = customDoa.content || customDoa.translation || customDoa.latin || customDoa.arabic || '';

  const handleCopy = () => {
    let copyText = `${customDoa.title}\n\n`;
    if (doaText) {
      copyText += `${doaText}\n\n`;
    }
    copyText += 'Dibaca lewat aplikasi Ruang Dzikir';

    navigator.clipboard.writeText(copyText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleEdit = () => {
    navigateTo('custom-doa');
  };

  if (!customDoa.title.trim()) {
    return (
      <motion.div
        initial={{ x: 16, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 16, opacity: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="flex flex-col h-full overflow-hidden relative z-[40] bg-transparent"
      >
        <AppDetailHeader title="Doa Pribadi" subtitle="Belum Diatur" onBack={onBack} />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center z-10 gap-5 max-w-sm mx-auto">
          <GlassIconBadge size="lg" className="!w-16 !h-16 !rounded-2xl">
            <BookHeart className="w-7 h-7" strokeWidth={1.8} />
          </GlassIconBadge>
          <div className="flex flex-col gap-1.5">
            <h3 className="text-[17px] font-extrabold" style={{ color: 'var(--text-primary)' }}>
              Doa Pribadi Belum Tersedia
            </h3>
            <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Tulis doa pribadimu terlebih dahulu agar dapat dibaca kembali dengan mudah dan penuh kekhusyukan.
            </p>
          </div>
          <button
            type="button"
            onClick={handleEdit}
            className="w-full h-12 bg-gradient-blue-active text-white font-bold rounded-full cursor-pointer shadow-glow-blue border border-white/25 active:scale-[0.98] transition-all text-[13px]"
          >
            Mulai Buat Doa Pribadi
          </button>
        </div>
      </motion.div>
    );
  }

  const isPostPrayerEnabled =
    customDoa.showAfterPostPrayerDzikir !== undefined
      ? customDoa.showAfterPostPrayerDzikir
      : customDoa.showAfterDzikir;

  return (
    <motion.div
      initial={{ x: 16, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 16, opacity: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="flex flex-col h-full overflow-hidden relative z-[40] bg-transparent"
    >
      <AppDetailHeader
        title={customDoa.title}
        subtitle="Doa Pribadi"
        onBack={onBack}
        rightAction={
          <button
            type="button"
            onClick={handleEdit}
            className="w-9 h-9 flex items-center justify-center rounded-full glass-subtle active:scale-95 cursor-pointer shrink-0 transition-all"
            style={{ color: 'var(--text-secondary)' }}
            title="Ubah Doa"
            aria-label="Ubah Doa"
          >
            <Pencil className="w-[16px] h-[16px]" strokeWidth={2} />
          </button>
        }
      />

      <div
        className="flex-1 overflow-y-auto scrollbar-none px-5 pt-5 relative z-10 text-left"
        style={{ paddingBottom: 'calc(130px + env(safe-area-inset-bottom))' }}
      >
        <div className="mb-5 flex flex-col gap-2 w-full">
          <div className="flex items-center justify-between w-full gap-2">
            <span
              className="text-[10.5px] font-extrabold uppercase tracking-[0.12em]"
              style={{ color: 'var(--text-accent)' }}
            >
              Doa Pribadi
            </span>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-all cursor-pointer active:scale-95"
              style={
                copied
                  ? {
                      background: 'rgba(16, 185, 129, 0.14)',
                      borderColor: 'rgba(16, 185, 129, 0.35)',
                      color: 'rgb(16, 185, 129)',
                    }
                  : {
                      background: 'var(--glass-bg-subtle)',
                      borderColor: 'var(--glass-border)',
                      color: 'var(--text-secondary)',
                    }
              }
              title="Salin Doa"
            >
              {copied ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Copy className="w-3.5 h-3.5" strokeWidth={2} />}
              <span>{copied ? 'Tersalin' : 'Salin'}</span>
            </button>
          </div>

          <h2 className="text-[22px] font-extrabold leading-snug tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {customDoa.title}
          </h2>

          {isPostPrayerEnabled && (
            <span className="text-[12px] font-semibold inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={2} />
              Dijadwalkan setelah dzikir fardhu
            </span>
          )}
        </div>

        <GlassCard radius="24px" className="p-6 text-left">
          <p
            className="leading-relaxed text-[15.5px] font-medium whitespace-pre-line"
            style={{ color: 'var(--text-primary)' }}
          >
            {doaText || 'Isi doa belum diatur.'}
          </p>
        </GlassCard>
      </div>

      <ReadingFinishButton onClick={onBack} label="Selesai Dibaca" />
    </motion.div>
  );
}
