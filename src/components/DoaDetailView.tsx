import { useState } from 'react';
import { motion } from 'motion/react';
import { Heart, Copy, Check, Share, Repeat } from 'lucide-react';
import { DoaItem } from '../data/doaData';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useReadingPreferences, CanonicalFontSize } from '../hooks/useReadingPreferences';
import { useWakeLock } from '../hooks/useWakeLock';
import AppDetailHeader from './AppDetailHeader';
import ReadingFinishButton from './ReadingFinishButton';
import { GlassCard, GlassSegmentedControl } from './ui/GlassUI';
import { WakeLockControl } from './WakeLockControl';

export default function DoaDetailView({ doa, onBack }: { doa: DoaItem; onBack: () => void }) {
  const [bookmarks, setBookmarks] = useLocalStorage<string[]>('ruangDzikir_bookmarks', []);
  const {
    fontSize,
    setFontSize,
    showLatin,
    toggleLatin,
    showTranslation,
    toggleTranslation,
  } = useReadingPreferences();
  const wakeLock = useWakeLock();
  const [lastReadDate, setLastReadDate] = useLocalStorage<string>('ruangDzikir_lastReadDate', '');
  const [, setStreakCount] = useLocalStorage<number>('ruangDzikir_streakCount', 0);

  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);

  const isBookmarked = bookmarks.includes(doa.id);

  const toggleBookmark = () => {
    if (isBookmarked) {
      setBookmarks(bookmarks.filter((id) => id !== doa.id));
    } else {
      setBookmarks([...bookmarks, doa.id]);
    }
  };

  const handleFinish = () => {
    const todayStr = new Date().toLocaleDateString('en-CA');
    if (lastReadDate !== todayStr) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toLocaleDateString('en-CA');

      if (lastReadDate === yesterdayStr) {
        setStreakCount((prev) => prev + 1);
      } else {
        setStreakCount(1);
      }
      setLastReadDate(todayStr);
    }
    onBack();
  };

  const handleCopy = () => {
    const textToCopy = `${doa.title}\n\n${doa.arabic}\n\nLatin: ${doa.latin}\n\nArti: ${doa.translation}${doa.source ? `\n\nSumber: ${doa.source}` : ''}`;
    navigator.clipboard.writeText(textToCopy).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleShare = () => {
    const shareText = `${doa.title}\n\n${doa.arabic}\n\nArti: ${doa.translation}`;
    if (navigator.share) {
      navigator
        .share({
          title: doa.title,
          text: shareText,
          url: window.location.href,
        })
        .catch(() => {
          handleCopy();
          setShared(true);
          setTimeout(() => setShared(false), 2000);
        });
    } else {
      handleCopy();
      setShared(true);
      setTimeout(() => setShared(false), 2000);
    }
  };

  const getTextSizeClass = () => {
    if (fontSize === 'small') return 'text-[22px] text-right';
    if (fontSize === 'large') return 'text-[34px] text-right';
    return 'text-[28px] text-right';
  };

  const getBodySizeClass = () => {
    if (fontSize === 'small') return 'text-[12.5px]';
    if (fontSize === 'large') return 'text-[17px]';
    return 'text-[14px]';
  };

  const categorySubtitle =
    doa.category === 'hajat' && doa.hajatCategory
      ? `Ruang Hajat · ${doa.hajatCategory}`
      : doa.categoryLabel;

  return (
    <motion.div
      initial={{ x: 12, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 12, opacity: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="flex flex-col h-full overflow-hidden relative z-[40] bg-transparent"
    >
      <AppDetailHeader
        title={doa.title}
        subtitle={categorySubtitle}
        onBack={onBack}
        rightAction={
          <button
            type="button"
            onClick={toggleBookmark}
            className="w-9 h-9 flex items-center justify-center rounded-full transition-all cursor-pointer active:scale-95 shrink-0 border"
            style={
              isBookmarked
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
            title={isBookmarked ? 'Hapus dari Favorit' : 'Tambah ke Favorit'}
            aria-label={isBookmarked ? 'Hapus dari Favorit' : 'Tambah ke Favorit'}
          >
            <Heart
              className={`w-[17px] h-[17px] transition-colors ${isBookmarked ? 'fill-current' : ''}`}
              strokeWidth={2}
            />
          </button>
        }
      />

      <div
        className="flex-1 overflow-y-auto scrollbar-none px-5 md:px-8 pt-5 relative z-10"
        style={{ paddingBottom: 'calc(130px + env(safe-area-inset-bottom))' }}
      >
        <div className="w-full max-w-3xl mx-auto">
        <div className="mb-5 flex flex-col gap-2.5 w-full text-left">
          <div className="flex items-center justify-between w-full gap-2 flex-wrap">
            <span
              className="text-[10.5px] font-extrabold uppercase tracking-[0.12em]"
              style={{ color: 'var(--text-accent)' }}
            >
              {categorySubtitle}
            </span>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-all cursor-pointer active:scale-95"
                style={
                  copied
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
                title="Salin Teks Doa"
              >
                {copied ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Copy className="w-3.5 h-3.5" strokeWidth={2} />}
                <span>{copied ? 'Tersalin' : 'Salin'}</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-all cursor-pointer active:scale-95"
                style={
                  shared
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
                title="Bagikan Doa"
              >
                {shared ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Share className="w-3.5 h-3.5" strokeWidth={2} />}
                <span>{shared ? 'Dibagikan' : 'Bagikan'}</span>
              </button>
            </div>
          </div>

          <h2 className="text-[22px] font-extrabold leading-snug tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {doa.title}
          </h2>

          {doa.repeatTarget > 1 && (
            <span
              className="text-[11.5px] font-semibold inline-flex items-center gap-1.5 w-fit"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Repeat className="w-3.5 h-3.5" style={{ color: 'var(--text-accent)' }} strokeWidth={2.2} />
              Dibaca {doa.repeatTarget}x
            </span>
          )}
        </div>

        {/* Flexible Display Toggles: Show/Hide Latin & Arti */}
        <div className="w-full mb-3.5 flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[10.5px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--text-muted)' }}>
            Tampilkan
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleLatin}
              aria-pressed={showLatin}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[11.5px] font-bold border transition-all cursor-pointer active:scale-95"
              style={
                showLatin
                  ? {
                      background: 'var(--primary-soft)',
                      borderColor: 'var(--glass-border-accent)',
                      color: 'var(--text-accent)',
                    }
                  : {
                      background: 'var(--glass-bg-subtle)',
                      borderColor: 'var(--glass-border)',
                      color: 'var(--text-muted)',
                    }
              }
            >
              <Check className={`w-3.5 h-3.5 transition-opacity ${showLatin ? 'opacity-100' : 'opacity-30'}`} strokeWidth={2.6} />
              <span>Latin</span>
            </button>

            <button
              type="button"
              onClick={toggleTranslation}
              aria-pressed={showTranslation}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[11.5px] font-bold border transition-all cursor-pointer active:scale-95"
              style={
                showTranslation
                  ? {
                      background: 'var(--primary-soft)',
                      borderColor: 'var(--glass-border-accent)',
                      color: 'var(--text-accent)',
                    }
                  : {
                      background: 'var(--glass-bg-subtle)',
                      borderColor: 'var(--glass-border)',
                      color: 'var(--text-muted)',
                    }
              }
            >
              <Check className={`w-3.5 h-3.5 transition-opacity ${showTranslation ? 'opacity-100' : 'opacity-30'}`} strokeWidth={2.6} />
              <span>Arti</span>
            </button>
          </div>
        </div>

        {/* Compact Font Size & Wake Lock Controls */}
        <div className="w-full mb-5 flex items-center justify-between gap-2.5 flex-wrap">
          <div className="w-[178px]">
            <GlassSegmentedControl
              size="sm"
              options={[
                { value: 'small', label: 'A-' },
                { value: 'normal', label: 'A' },
                { value: 'large', label: 'A+' },
              ]}
              value={fontSize}
              onChange={(s) => setFontSize(s as CanonicalFontSize)}
            />
          </div>

          <WakeLockControl
            isSupported={wakeLock.isSupported}
            isActive={wakeLock.isActive}
            onToggle={wakeLock.toggle}
          />
        </div>
        {wakeLock.statusMessage && (
          <p
            className="text-[11px] font-medium -mt-3 mb-4 text-right"
            style={{ color: 'var(--text-muted)' }}
            role="status"
          >
            {wakeLock.statusMessage}
          </p>
        )}

        <div className="flex flex-col gap-4">
          <GlassCard radius="24px" className="px-6 pt-8 pb-7">
            <p className={`arabic-text ${getTextSizeClass()} break-words`} style={{ color: 'var(--text-primary)' }}>
              {doa.arabic}
            </p>
          </GlassCard>

          {showLatin && (
            <GlassCard radius="22px" className="flex flex-col gap-2 p-5 text-left">
              <span
                className="text-[10px] font-extrabold uppercase tracking-[0.12em] w-fit"
                style={{ color: 'var(--text-accent)' }}
              >
                Latin
              </span>
              <p
                className={`latin-text italic leading-relaxed ${getBodySizeClass()}`}
                style={{ color: 'var(--text-primary)' }}
              >
                {doa.latin}
              </p>
            </GlassCard>
          )}

          {showTranslation && (
            <GlassCard radius="22px" className="flex flex-col gap-2 p-5 text-left">
              <span
                className="text-[10px] font-extrabold uppercase tracking-[0.12em] w-fit"
                style={{ color: 'var(--text-accent)' }}
              >
                Arti
              </span>
              <p
                className={`translation-text leading-relaxed ${getBodySizeClass()}`}
                style={{ color: 'var(--text-secondary)' }}
              >
                {doa.translation}
              </p>
            </GlassCard>
          )}

          {doa.source && (
            <div className="pt-4 mt-2 border-t pb-2 text-left" style={{ borderColor: 'var(--divider-color)' }}>
              <span className="text-[11.5px] font-medium" style={{ color: 'var(--text-muted)' }}>
                Sumber: {doa.source}
              </span>
            </div>
          )}
        </div>
        </div>
      </div>

      <ReadingFinishButton onClick={handleFinish} label="Selesai Dibaca" />
    </motion.div>
  );
}
