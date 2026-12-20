import React, { useState } from 'react';
import {
  GraduationCap,
  Coins,
  Heart,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Globe,
  MoonStar,
  Compass,
  Search,
  X,
  ChevronRight,
  BookOpen,
} from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { ruangHajatData } from '../data/doaData';
import AppDetailHeader from './AppDetailHeader';
import AnimatedCard from './AnimatedCard';
import { GlassCard, GlassIconBadge } from './ui/GlassUI';

interface RuangHajatViewProps {
  onBack: () => void;
  openDoaDetail: (id: string) => void;
  initialCategory?: string | null;
}

interface CategoryInfo {
  name: string;
  desc: string;
  icon: React.ReactNode;
}

const STATIC_CATEGORIES: CategoryInfo[] = [
  {
    name: 'Ilmu & Kecerdasan',
    desc: 'Doa memohon ilmu bermanfaat',
    icon: <GraduationCap className="w-[19px] h-[19px]" strokeWidth={1.9} />,
  },
  {
    name: 'Rezeki',
    desc: 'Doa rezeki yang baik dan berkah',
    icon: <Coins className="w-[19px] h-[19px]" strokeWidth={1.9} />,
  },
  {
    name: 'Ketenangan Hati',
    desc: 'Doa memohon ketenangan jiwa',
    icon: <Heart className="w-[19px] h-[19px]" strokeWidth={1.9} />,
  },
  {
    name: 'Kelancaran Bicara',
    desc: 'Doa agar dimudahkan berbicara',
    icon: <MessageCircle className="w-[19px] h-[19px]" strokeWidth={1.9} />,
  },
  {
    name: 'Perlindungan',
    desc: 'Doa memohon keselamatan',
    icon: <ShieldCheck className="w-[19px] h-[19px]" strokeWidth={1.9} />,
  },
  {
    name: 'Ampunan',
    desc: 'Doa memohon ampunan & rahmat',
    icon: <Sparkles className="w-[19px] h-[19px]" strokeWidth={1.9} />,
  },
  {
    name: 'Kebaikan Dunia Akhirat',
    desc: 'Doa memohon keberkahan lengkap',
    icon: <Globe className="w-[19px] h-[19px]" strokeWidth={1.9} />,
  },
  {
    name: 'Sebelum Tidur',
    desc: 'Doa menutup malam hari',
    icon: <MoonStar className="w-[19px] h-[19px]" strokeWidth={1.9} />,
  },
  {
    name: 'Kemudahan Urusan',
    desc: 'Doa agar memudahkan hal sulit',
    icon: <Compass className="w-[19px] h-[19px]" strokeWidth={1.9} />,
  },
];

export default function RuangHajatView({ onBack, openDoaDetail, initialCategory = null }: RuangHajatViewProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(initialCategory);
  const [bookmarks, setBookmarks] = useLocalStorage<string[]>('ruangDzikir_bookmarks', []);

  const categoriesWithCount = React.useMemo(() => {
    return STATIC_CATEGORIES.map((cat) => ({
      ...cat,
      count: ruangHajatData.filter((d) => d.hajatCategory === cat.name).length,
    }));
  }, []);

  const handleToggleBookmark = (e: React.MouseEvent, doaId: string) => {
    e.stopPropagation();
    if (bookmarks.includes(doaId)) {
      setBookmarks(bookmarks.filter((id) => id !== doaId));
    } else {
      setBookmarks([...bookmarks, doaId]);
    }
  };

  const searchResults = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return ruangHajatData.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        (d.hajatCategory && d.hajatCategory.toLowerCase().includes(q)) ||
        (d.description && d.description.toLowerCase().includes(q)) ||
        (d.tags && d.tags.some((tag) => tag.toLowerCase().includes(q)))
    );
  }, [search]);

  const categoryDoas = React.useMemo(() => {
    if (!selectedCategory) return [];
    return ruangHajatData.filter((d) => d.hajatCategory === selectedCategory);
  }, [selectedCategory]);

  return (
    <div className="flex flex-col h-full w-full relative overflow-hidden bg-transparent">
      <AppDetailHeader
        title="Ruang Hajat"
        subtitle={selectedCategory ? `Kategori · ${selectedCategory}` : 'Doa dan dzikir sesuai kebutuhanmu'}
        onBack={selectedCategory ? () => setSelectedCategory(null) : onBack}
      />

      <div
        className="flex-1 overflow-y-auto scrollbar-none px-5 md:px-8 pt-5"
        style={{ paddingBottom: 'calc(110px + env(safe-area-inset-bottom))' }}
      >
        <div className="w-full max-w-5xl mx-auto flex flex-col gap-5">
        {/* Search Bar */}
        <div className="w-full relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="w-[17px] h-[17px]" style={{ color: 'var(--text-accent)' }} strokeWidth={2.2} />
          </div>
          <input
            type="text"
            placeholder="Cari hajat atau doa..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full glass-search rounded-2xl py-3 pl-11 pr-10 text-[13px] font-medium outline-none focus:ring-2 focus:ring-[var(--primary-accent)] transition-all placeholder:text-[var(--text-muted)]"
            style={{ color: 'var(--text-primary)' }}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Hapus pencarian"
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="w-4 h-4" strokeWidth={2.2} />
            </button>
          )}
        </div>

        <div className="flex-1 w-full">
          {search.trim() !== '' ? (
            <div className="flex flex-col gap-3">
              <h3 className="text-[12px] font-semibold px-1 text-left" style={{ color: 'var(--text-secondary)' }}>
                Hasil pencarian untuk “{search}” ({searchResults.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {searchResults.map((doa, index) => {
                const bookmarked = bookmarks.includes(doa.id);
                return (
                  <AnimatedCard
                    key={doa.id}
                    index={index}
                    onClick={() => openDoaDetail(doa.id)}
                    className="ruang-hajat-card p-4.5 rounded-[22px] cursor-pointer transition-all active:scale-[0.98] flex flex-col justify-between gap-3 glass-card text-left"
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-[14px] leading-snug" style={{ color: 'var(--text-primary)' }}>
                          {doa.title}
                        </h4>
                        <p className="text-[12px] mt-1 line-clamp-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                          {doa.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleToggleBookmark(e, doa.id)}
                        aria-label={bookmarked ? 'Hapus dari Favorit' : 'Simpan ke Favorit'}
                        className="w-8 h-8 rounded-full glass-subtle flex items-center justify-center shrink-0 cursor-pointer active:scale-90 transition-transform"
                        style={{ color: bookmarked ? 'var(--text-accent)' : 'var(--text-muted)' }}
                      >
                        <Heart className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} strokeWidth={2} />
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="font-semibold" style={{ color: 'var(--text-accent)' }}>
                        {doa.hajatCategory}
                      </span>
                      <span className="font-bold inline-flex items-center gap-0.5" style={{ color: 'var(--text-accent)' }}>
                        Baca
                        <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.5} />
                      </span>
                    </div>
                  </AnimatedCard>
                );
              })}
              {searchResults.length === 0 && (
                <div className="col-span-full text-center py-16 text-[13px] font-medium" style={{ color: 'var(--text-muted)' }}>
                  Doa tidak ditemukan. Coba gunakan kata kunci lain.
                </div>
              )}
              </div>
            </div>
          ) : selectedCategory ? (
            <div className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between px-1">
                <h3 className="font-bold text-[15px]" style={{ color: 'var(--text-primary)' }}>
                  {selectedCategory}
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="text-[12px] font-bold hover:opacity-80 cursor-pointer"
                  style={{ color: 'var(--text-accent)' }}
                >
                  Kategori Lain
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {categoryDoas.map((doa, index) => {
                  const bookmarked = bookmarks.includes(doa.id);
                  return (
                    <AnimatedCard
                      key={doa.id}
                      index={index}
                      onClick={() => openDoaDetail(doa.id)}
                      className="ruang-hajat-sub-card p-4.5 rounded-[22px] cursor-pointer transition-all active:scale-[0.98] flex flex-col gap-3 glass-card text-left"
                    >
                      <div className="flex justify-between items-start gap-3">
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-[14px] leading-snug" style={{ color: 'var(--text-primary)' }}>
                            {doa.title}
                          </h4>
                          <p className="text-[12px] mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                            {doa.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => handleToggleBookmark(e, doa.id)}
                          aria-label={bookmarked ? 'Hapus dari Favorit' : 'Simpan ke Favorit'}
                          className="w-8 h-8 rounded-full glass-subtle flex items-center justify-center shrink-0 cursor-pointer active:scale-90 transition-transform"
                          style={{ color: bookmarked ? 'var(--text-accent)' : 'var(--text-muted)' }}
                        >
                          <Heart className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} strokeWidth={2} />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="truncate" style={{ color: 'var(--text-muted)' }}>
                          {doa.tags?.slice(0, 3).join(' · ')}
                        </span>
                        <span className="font-bold inline-flex items-center gap-0.5 shrink-0" style={{ color: 'var(--text-accent)' }}>
                          Baca
                          <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.5} />
                        </span>
                      </div>
                    </AnimatedCard>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {/* Al-Fatihah Opening Recommendation */}
              <GlassCard radius="22px" className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 text-left">
                  <GlassIconBadge size="sm">
                    <BookOpen className="w-4 h-4" strokeWidth={2} />
                  </GlassIconBadge>
                  <div className="flex flex-col min-w-0">
                    <span className="font-bold text-[13px] truncate" style={{ color: 'var(--text-primary)' }}>
                      Awali dengan Al-Fatihah
                    </span>
                    <p className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>
                      Rekomendasi sebelum memulai doa
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openDoaDetail('surah-fatihah')}
                  className="bg-gradient-blue-active text-white font-bold text-[11.5px] h-9 px-3.5 rounded-full shadow-glow-blue border border-white/25 hover:opacity-95 active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  Baca
                </button>
              </GlassCard>

              <div className="flex flex-col gap-3">
                <p className="text-[12.5px] font-medium px-1 text-left" style={{ color: 'var(--text-secondary)' }}>
                  Pilih berdasarkan niat atau kebutuhanmu saat ini:
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
                  {categoriesWithCount.map((cat, idx) => (
                    <AnimatedCard
                      key={cat.name}
                      index={idx}
                      onClick={() => setSelectedCategory(cat.name)}
                      className="p-4 rounded-[22px] cursor-pointer transition-all active:scale-[0.97] flex flex-col justify-between gap-3 glass-card text-left"
                      style={{ minHeight: '150px' }}
                    >
                      <div className="flex flex-col gap-2.5">
                        <GlassIconBadge size="sm">{cat.icon}</GlassIconBadge>
                        <div>
                          <h3 className="font-bold text-[13.5px] leading-snug tracking-tight" style={{ color: 'var(--text-primary)' }}>
                            {cat.name}
                          </h3>
                          <p className="text-[11px] mt-1 leading-snug line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                            {cat.desc}
                          </p>
                        </div>
                      </div>

                      <span className="text-[11px] font-bold" style={{ color: 'var(--text-accent)' }}>
                        {cat.count} doa
                      </span>
                    </AnimatedCard>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
        </div>
      </div>
    </div>
  );
}
