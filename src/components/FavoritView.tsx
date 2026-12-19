import { motion } from 'motion/react';
import { Heart, ChevronRight } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { allDoaData, DoaItem } from '../data/doaData';
import AnimatedCard from './AnimatedCard';
import AppDetailHeader from './AppDetailHeader';
import { GlassIconBadge } from './ui/GlassUI';

export default function FavoritView({
  navigateTo,
  openDoaDetail,
  onBack,
}: {
  navigateTo: (tab: string) => void;
  openDoaDetail: (id: string) => void;
  onBack?: () => void;
}) {
  const [bookmarks] = useLocalStorage<string[]>('ruangDzikir_bookmarks', []);

  const favoriteDoas: DoaItem[] = [];
  bookmarks.forEach((id) => {
    const doa = allDoaData.find((d) => d.id === id);
    if (doa) favoriteDoas.push(doa);
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="flex flex-col h-full relative overflow-hidden bg-transparent"
    >
      <AppDetailHeader
        title="Doa Favorit"
        subtitle="Doa & dzikir yang kamu simpan"
        onBack={onBack || (() => navigateTo('profil'))}
      />

      <div
        className="flex-1 overflow-y-auto scrollbar-none px-5 pt-5"
        style={{ paddingBottom: 'calc(120px + env(safe-area-inset-bottom))' }}
      >
        {favoriteDoas.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
            <GlassIconBadge size="lg" className="!w-20 !h-20 !rounded-full">
              <Heart className="w-8 h-8" strokeWidth={1.8} />
            </GlassIconBadge>
            <div className="max-w-[260px]">
              <h3 className="font-bold text-[16px]" style={{ color: 'var(--text-primary)' }}>
                Belum ada doa favorit
              </h3>
              <p className="text-[12.5px] mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Simpan doa atau dzikir pilihanmu agar lebih mudah dibaca kembali kapan saja.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('dzikir')}
              className="mt-2 bg-gradient-blue-active text-white px-6 h-11 rounded-full font-bold text-[13px] shadow-glow-blue transition-all duration-150 active:scale-95 cursor-pointer border border-white/25"
            >
              Cari Doa
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {favoriteDoas.map((doa, index) => (
              <AnimatedCard
                key={doa.id}
                stableId={doa.id}
                index={index}
                onClick={() => openDoaDetail(doa.id)}
                className="p-4 glass-card rounded-[20px] flex items-center justify-between gap-3 cursor-pointer transition-all duration-150 active:scale-[0.98]"
              >
                <div className="flex-1 min-w-0 flex flex-col gap-1 text-left">
                  <span
                    className="font-bold text-[14px] leading-snug truncate"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {doa.title}
                  </span>
                  <span
                    className="text-[11px] font-semibold"
                    style={{ color: 'var(--text-accent)' }}
                  >
                    {doa.categoryLabel}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ background: 'var(--primary-soft)', color: 'var(--text-accent)' }}
                  >
                    <Heart className="w-4 h-4 fill-current" strokeWidth={1.8} />
                  </span>
                  <ChevronRight className="w-4 h-4" style={{ color: 'var(--text-muted)' }} strokeWidth={2.2} />
                </div>
              </AnimatedCard>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
