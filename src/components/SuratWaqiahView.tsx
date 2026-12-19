import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Bookmark, Copy, Check, Sun } from 'lucide-react';
import { waqiahVerses } from '../data/waqiahData';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useWakeLock } from '../hooks/useWakeLock';
import AppDetailHeader from './AppDetailHeader';
import ReadingFinishButton from './ReadingFinishButton';
import { GlassCard, GlassSegmentedControl } from './ui/GlassUI';

export default function SuratWaqiahView({ onBack }: { onBack: () => void }) {
  const [readingMode, setReadingMode] = useLocalStorage<'lengkap' | 'arab' | 'latin' | 'arti'>('ruangDzikir_readingMode_waqiah', 'lengkap');
  const [fontSize, setFontSize] = useLocalStorage<'small' | 'normal' | 'large'>('ruangDzikir_fontSize_waqiah', 'normal');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [lastReadVerse, setLastReadVerse] = useLocalStorage<number | null>('ruangDzikir_waqiah_lastRead', null);
  const [markedThisSession, setMarkedThisSession] = useState(false);
  const wakeLock = useWakeLock();

  const toggleLastReadVerse = (verseId: number) => {
    setMarkedThisSession(true);
    if (lastReadVerse === verseId) {
      setLastReadVerse(null);
    } else {
      setLastReadVerse(verseId);
    }
  };

  useEffect(() => {
    if (lastReadVerse) {
      const timer = setTimeout(() => {
        const el = document.getElementById(`waqiah-verse-card-${lastReadVerse}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleJumpToVerse = (verseId: number) => {
    const el = document.getElementById(`waqiah-verse-card-${verseId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const getTextSizeClass = () => {
    if (fontSize === 'small') return 'text-[21px]';
    if (fontSize === 'large') return 'text-[31px]';
    return 'text-[25px]';
  };

  const getLatinSizeClass = () => {
    if (fontSize === 'small') return 'text-[11.5px]';
    if (fontSize === 'large') return 'text-[14.5px]';
    return 'text-[13px]';
  };

  const getTranslationSizeClass = () => {
    if (fontSize === 'small') return 'text-[12px]';
    if (fontSize === 'large') return 'text-[15px]';
    return 'text-[13.5px]';
  };

  const handleCopyVerse = (verseId: number, arabic: string, latin: string, translation: string) => {
    const text = `Surah Al-Waqi'ah Ayat ${verseId}\n\n${arabic}\n\nLatin: ${latin}\n\nArti: ${translation}`;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedIndex(verseId);
      setTimeout(() => setCopiedIndex(null), 1800);
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="flex flex-col h-full overflow-hidden relative bg-transparent"
    >
      <AppDetailHeader
        title="Surah Al-Waqi'ah"
        subtitle="96 Ayat · Makkiyyah · Pembuka Rezeki"
        onBack={onBack}
      />

      <div className="flex-1 overflow-y-auto scrollbar-none">
        {/* Reader Mode & Font Size Controls */}
        <div
          className="px-5 py-4 border-b flex flex-col gap-3"
          style={{
            background: 'var(--glass-bg-subtle)',
            borderColor: 'var(--divider-color)',
          }}
        >
          <div className="flex flex-col gap-1.5 text-left">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--text-muted)' }}>
              Mode Tampilan
            </span>
            <GlassSegmentedControl
              options={[
                { value: 'arab', label: 'Arab' },
                { value: 'latin', label: 'Latin' },
                { value: 'arti', label: 'Arti' },
                { value: 'lengkap', label: 'Lengkap' },
              ]}
              value={readingMode}
              onChange={(m) => setReadingMode(m as 'lengkap' | 'arab' | 'latin' | 'arti')}
            />
          </div>

          <div className="flex items-center justify-between gap-2.5 pt-1 flex-wrap">
            <div className="flex items-center gap-2.5">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--text-muted)' }}>
                Huruf
              </span>
              <div className="w-[168px]">
                <GlassSegmentedControl
                  size="sm"
                  options={[
                    { value: 'small', label: 'Kecil' },
                    { value: 'normal', label: 'Sedang' },
                    { value: 'large', label: 'Besar' },
                  ]}
                  value={fontSize}
                  onChange={(s) => setFontSize(s as 'small' | 'normal' | 'large')}
                />
              </div>
            </div>

            {wakeLock.isSupported && (
              <button
                type="button"
                onClick={wakeLock.toggle}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all cursor-pointer active:scale-95 ${
                  wakeLock.isActive ? 'bg-gradient-blue-active text-white shadow-glow-blue border-transparent' : 'glass-subtle'
                }`}
                style={wakeLock.isActive ? undefined : { color: 'var(--text-secondary)', borderColor: 'var(--glass-border)' }}
                aria-pressed={wakeLock.isActive}
              >
                <Sun className="w-3.5 h-3.5" strokeWidth={2.1} />
                <span>{wakeLock.isActive ? 'Layar Aktif' : 'Layar Nyala'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Verses List */}
        <div className="px-5 py-5 flex flex-col gap-4 reading-content">
          {/* Bismillah Banner */}
          <GlassCard radius="24px" className="p-6 text-center flex flex-col items-center gap-1.5">
            <span
              className="font-arabic text-[24px] font-medium tracking-wide select-all leading-relaxed block"
              style={{ color: 'var(--text-primary)' }}
            >
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </span>
            <span className="text-[11.5px] italic font-medium" style={{ color: 'var(--text-secondary)' }}>
              Dengan nama Allah Yang Maha Pengasih, Maha Penyayang
            </span>
          </GlassCard>

          {/* Last Read Jump Banner */}
          {lastReadVerse && !markedThisSession && (
            <GlassCard radius="22px" className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-left min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-blue-active text-white flex items-center justify-center font-bold text-[12px] shadow-glow-blue shrink-0 tabular-nums">
                  {lastReadVerse}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-bold text-[13px] truncate" style={{ color: 'var(--text-primary)' }}>
                    Penanda Terakhir
                  </span>
                  <p className="text-[11px] font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Ayat {lastReadVerse} dari 96
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleJumpToVerse(lastReadVerse)}
                className="bg-gradient-blue-active text-white font-bold text-[11.5px] h-9 px-4 rounded-full shadow-glow-blue border border-white/25 hover:opacity-95 active:scale-95 transition-all cursor-pointer shrink-0"
              >
                Lanjutkan
              </button>
            </GlassCard>
          )}

          {waqiahVerses.map((verse) => {
            const isLastRead = lastReadVerse === verse.id;
            return (
              <GlassCard
                key={verse.id}
                id={`waqiah-verse-card-${verse.id}`}
                radius="24px"
                className="p-5 transition-all duration-150 text-left flex flex-col gap-3.5"
                style={
                  isLastRead
                    ? {
                        borderColor: 'var(--glass-border-accent)',
                        boxShadow: '0 8px 24px var(--primary-shadow), var(--glass-inset)',
                      }
                    : undefined
                }
              >
                {/* Header Row */}
                <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--divider-color)' }}>
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[11.5px] font-extrabold tabular-nums border"
                    style={
                      isLastRead
                        ? {
                            background: 'var(--primary-gradient)',
                            color: '#ffffff',
                            borderColor: 'rgba(255,255,255,0.25)',
                          }
                        : {
                            background: 'var(--primary-soft)',
                            color: 'var(--text-accent)',
                            borderColor: 'var(--glass-border-accent)',
                          }
                    }
                  >
                    {verse.id}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleLastReadVerse(verse.id)}
                      className="h-8 px-3 rounded-full text-[11px] font-bold transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 border"
                      style={
                        isLastRead
                          ? {
                              background: 'var(--primary-soft)',
                              borderColor: 'var(--glass-border-accent)',
                              color: 'var(--text-accent)',
                            }
                          : {
                              background: 'var(--glass-bg-subtle)',
                              borderColor: 'var(--glass-border)',
                              color: 'var(--text-secondary)',
                            }
                      }
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isLastRead ? 'fill-current' : ''}`} strokeWidth={2.1} />
                      <span>{isLastRead ? 'Terakhir Dibaca' : 'Tandai'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyVerse(verse.id, verse.arabic, verse.latin, verse.translation)}
                      aria-label={`Salin ayat ${verse.id}`}
                      className="h-8 px-2.5 rounded-full text-[11px] font-bold transition-all active:scale-95 cursor-pointer flex items-center gap-1 border"
                      style={{
                        background: 'var(--glass-bg-subtle)',
                        borderColor: 'var(--glass-border)',
                        color: copiedIndex === verse.id ? 'rgb(16, 185, 129)' : 'var(--text-accent)',
                      }}
                    >
                      {copiedIndex === verse.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" strokeWidth={2.6} />
                          <span>Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" strokeWidth={2.1} />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Verse Body */}
                <div className="flex flex-col gap-3">
                  {(readingMode === 'lengkap' || readingMode === 'arab') && (
                    <div className="py-1.5 text-right">
                      <p
                        className={`font-arabic ${getTextSizeClass()} break-words max-w-full text-right tracking-normal select-all antialiased`}
                        style={{ lineHeight: '2.15', color: 'var(--text-primary)' }}
                        dir="rtl"
                      >
                        {verse.arabic}
                      </p>
                    </div>
                  )}

                  {(readingMode === 'lengkap' || readingMode === 'latin') && (
                    <div
                      className={readingMode === 'lengkap' ? 'border-t pt-3' : ''}
                      style={readingMode === 'lengkap' ? { borderColor: 'var(--divider-color)' } : undefined}
                    >
                      {readingMode === 'lengkap' && (
                        <span
                          className="text-[9.5px] font-extrabold uppercase tracking-[0.12em] block mb-1"
                          style={{ color: 'var(--text-accent)' }}
                        >
                          Latin
                        </span>
                      )}
                      <p
                        className={`latin-text italic ${getLatinSizeClass()} leading-relaxed select-all`}
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {verse.latin}
                      </p>
                    </div>
                  )}

                  {(readingMode === 'lengkap' || readingMode === 'arti') && (
                    <div
                      className={readingMode === 'lengkap' ? 'border-t pt-3' : ''}
                      style={readingMode === 'lengkap' ? { borderColor: 'var(--divider-color)' } : undefined}
                    >
                      {readingMode === 'lengkap' && (
                        <span
                          className="text-[9.5px] font-extrabold uppercase tracking-[0.12em] block mb-1"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Terjemahan
                        </span>
                      )}
                      <p
                        className={`translation-text font-medium ${getTranslationSizeClass()} leading-relaxed select-all`}
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {verse.translation}
                      </p>
                    </div>
                  )}
                </div>
              </GlassCard>
            );
          })}
        </div>
      </div>

      <ReadingFinishButton onClick={onBack} label="Selesai Membaca" />
    </motion.div>
  );
}
