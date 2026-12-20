import { useState, useEffect, ReactNode, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  allDoaData,
  dzikirPagi,
  dzikirPetang,
  dzikirSetelahSholat,
  ruangHajatData,
  surahPilihanList,
} from '../data/doaData';
import { asmaulHusnaList } from '../data/asmaulHusnaData';
import { sholatSunnahList, SholatSunnahItem } from '../data/sholatSunnahData';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { memahamiSholatData, MemahamiSholatSection } from '../data/memahamiSholatData';
import AppDetailHeader from './AppDetailHeader';
import { GlassIconBadge } from './ui/GlassUI';

interface AnimatedCardProps {
  key?: string | number;
  id: string;
  index: number;
  onClick: () => void;
  className: string;
  children: ReactNode;
}

const AnimatedCard = ({ id, index, onClick, className, children }: AnimatedCardProps) => {
  return (
    <div
      key={id}
      onClick={onClick}
      style={{ animationDelay: `${index * 30}ms` }}
      className={`dzikir-card enter ${className}`}
    >
      {children}
    </div>
  );
};

export default function DzikirView({
  navigateTo,
  openDoaDetail,
  initialCategory = null,
}: {
  navigateTo: (tab: string, hajatCat?: string | null) => void;
  openDoaDetail: (id: string) => void;
  initialCategory?: string | null;
}) {
  const [search, setSearch] = useState('');
  const [activeMainTab, setActiveMainTab] = useState<'doa' | 'sholat' | 'paham'>('doa');
  const [activeCategory, setActiveCategory] = useState<string | null>(
    initialCategory === 'paham' ? null : initialCategory
  );
  const [sunnahBookmarks, setSunnahBookmarks] = useLocalStorage<string[]>(
    'ruangDzikir_sunnahBookmarks',
    []
  );
  const [selectedSholat, setSelectedSholat] = useState<SholatSunnahItem | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<boolean>(false);
  const [selectedSection, setSelectedSection] = useState<MemahamiSholatSection | null>(null);
  const [copiedBacaanIndex, setCopiedBacaanIndex] = useState<number | null>(null);

  useEffect(() => {
    if (initialCategory) {
      if (initialCategory === 'paham') {
        setActiveMainTab('paham');
        setActiveCategory(null);
      } else if (initialCategory === 'sholat') {
        setActiveMainTab('sholat');
        setActiveCategory(null);
      } else {
        setActiveCategory(initialCategory);
        setActiveMainTab('doa');
      }
    }
  }, [initialCategory]);

  const recommendation = useMemo(() => {
    const hour = new Date().getHours();
    if (hour >= 6 && hour < 11) {
      return {
        id: 'dhuha',
        title: 'Sholat Dhuha',
        time: '07:30 - 10:30',
        reason: 'Pagi hari adalah waktu terbaik menjemput keberkahan rizki lewat sholat Dhuha.',
      };
    }
    if (hour >= 20 || hour < 4) {
      return {
        id: 'tahajud',
        title: 'Sholat Tahajud',
        time: '01:00 - 04:00',
        reason: 'Malam sunyi adalah waktu istimewa untuk bersujud di keheningan Tahajud.',
      };
    }
    return {
      id: 'witir',
      title: 'Sholat Witir',
      time: 'Setelah Isya',
      reason: 'Penutup sholat malam terbaik sebagai pelengkap ibadah harian.',
    };
  }, []);

  let displayedDoas = allDoaData;
  if (activeCategory === 'pagi') displayedDoas = dzikirPagi;
  else if (activeCategory === 'petang') displayedDoas = dzikirPetang;
  else if (activeCategory === 'sholat') displayedDoas = dzikirSetelahSholat;
  else if (activeCategory === 'surah') displayedDoas = surahPilihanList;
  else if (activeCategory === 'pilihan') displayedDoas = [];
  else if (activeCategory === 'hajat') displayedDoas = ruangHajatData;

  const displayedAsmaulHusna = useMemo(() => {
    if (search.trim() === '') return asmaulHusnaList;
    const lowerSearch = search.toLowerCase();
    return asmaulHusnaList.filter(
      (item) =>
        item.latin.toLowerCase().includes(lowerSearch) ||
        item.translation.toLowerCase().includes(lowerSearch)
    );
  }, [search]);

  if (activeMainTab === 'doa' && activeCategory !== 'pilihan' && search.trim() !== '') {
    const lowerSearch = search.toLowerCase();
    displayedDoas = displayedDoas.filter(
      (d) =>
        d.title.toLowerCase().includes(lowerSearch) ||
        d.translation.toLowerCase().includes(lowerSearch) ||
        d.categoryLabel.toLowerCase().includes(lowerSearch)
    );
  }

  const displayedSholat = useMemo(() => {
    if (search.trim() === '') return sholatSunnahList;
    const lowerSearch = search.toLowerCase();
    return sholatSunnahList.filter(
      (item) =>
        item.title.toLowerCase().includes(lowerSearch) ||
        item.time.toLowerCase().includes(lowerSearch) ||
        item.notes?.toLowerCase().includes(lowerSearch)
    );
  }, [search]);

  const handleCopyNiat = (sholat: SholatSunnahItem) => {
    const textToCopy = `${sholat.title}\n\nNiat:\n${sholat.niatArab}\n\n"${sholat.niatLatin}"\n\nArtinya: "${sholat.niatTranslation}"`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedIndex(true);
    setTimeout(() => setCopiedIndex(false), 2000);
  };

  const toggleBookmarkSunnah = (id: string) => {
    if (sunnahBookmarks.includes(id)) {
      setSunnahBookmarks(sunnahBookmarks.filter((item) => item !== id));
    } else {
      setSunnahBookmarks([...sunnahBookmarks, id]);
    }
  };

  const getShortMetadata = (id: string) => {
    switch (id) {
      case 'dhuha':
        return { subtitle: 'Pagi setelah matahari naik', info: '2–12 rakaat · 07:30–10:30' };
      case 'tahajud':
        return { subtitle: 'Malam sepertiga akhir setelah tidur', info: '2+ rakaat · 01:00–04:00' };
      case 'witir':
        return { subtitle: 'Penutup sholat malam ganjil', info: 'Ganjil rakaat · setelah Isya' };
      case 'rawatib-qabliyah':
        return { subtitle: 'Penyempurna sebelum sholat wajib', info: '2 atau 4 rakaat · sebelum fardhu' };
      case 'rawatib-badiyah':
        return { subtitle: 'Penyempurna sesudah sholat wajib', info: '2 atau 4 rakaat · setelah fardhu' };
      case 'hajat':
        return { subtitle: 'Bermunajat memohon keinginan khusus', info: '2–12 rakaat · kapan saja' };
      case 'taubat':
        return { subtitle: 'Memohon ampunan tulus atas dosa', info: '2 rakaat · kapan saja' };
      case 'istikharah':
        return { subtitle: 'Petunjuk untuk keputusan penting', info: '2 rakaat · kapan saja' };
      case 'tarawih':
        return { subtitle: 'Qiyam Ramadhan khusus malam Ramadhan', info: '8 atau 20 rakaat · setelah Isya' };
      case 'idul-fitri':
        return { subtitle: 'Sholat hari raya bulan Syawal', info: '2 rakaat · 06:30–08:00' };
      case 'idul-adha':
        return { subtitle: 'Sholat hari raya qurban 10 Zulhijah', info: '2 rakaat · 06:00–07:30' };
      case 'kusuf':
        return { subtitle: 'Sholat sunnah gerhana matahari', info: '2 rakaat · saat gerhana' };
      case 'khusuf':
        return { subtitle: 'Sholat sunnah gerhana bulan', info: '2 rakaat · saat gerhana' };
      case 'tahiyatul-masjid':
        return { subtitle: 'Penghormatan terhadap tempat suci', info: '2 rakaat · sebelum duduk' };
      case 'wudhu':
        return { subtitle: 'Kesyukuran setelah bersuci wudhu', info: '2 rakaat · setelah wudhu' };
      case 'tasbih':
        return { subtitle: 'Sholat khusus dengan 300 tasbih', info: '4 rakaat · siang atau malam' };
      default:
        return { subtitle: 'Sholat sunnah pilihan utama', info: '2 rakaat' };
    }
  };

  if (selectedSholat) {
    const isBookmarked = sunnahBookmarks.includes(selectedSholat.id);
    const getSholatCategory = (id: string): string => {
      switch (id) {
        case 'dhuha':
        case 'idul-fitri':
        case 'idul-adha':
          return 'Pagi Hari';
        case 'tahajud':
          return 'Sepertiga Malam';
        case 'witir':
        case 'istikharah':
        case 'khusuf':
          return 'Malam Hari';
        case 'rawatib-qabliyah':
          return 'Sebelum Fardhu';
        case 'rawatib-badiyah':
          return 'Setelah Fardhu';
        case 'tarawih':
          return 'Malam Ramadhan';
        case 'wudhu':
          return 'Setelah Wudhu';
        case 'kusuf':
        case 'tasbih':
          return 'Siang/Malam';
        default:
          return 'Kapan Saja';
      }
    };

    return (
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="fixed inset-0 z-[50] flex flex-col h-full font-sans text-left overflow-hidden sholat-sunnah-detail-page w-full max-w-full"
        style={{ background: 'var(--app-bg)' }}
      >
        <AppDetailHeader
          title={selectedSholat.title}
          subtitle="Sholat Sunnah"
          onBack={() => {
            setSelectedSholat(null);
            setCopiedIndex(false);
          }}
          rightAction={
            <button
              type="button"
              onClick={() => toggleBookmarkSunnah(selectedSholat.id)}
              className={`w-9.5 h-9.5 cursor-pointer rounded-full transition-all flex items-center justify-center ${
                isBookmarked ? 'bg-gradient-blue-active text-white shadow-glow-blue' : 'glass-subtle'
              }`}
              style={isBookmarked ? undefined : { color: 'var(--text-secondary)' }}
              aria-label="Tandai sholat favorit"
            >
              <svg
                className="w-4.5 h-4.5"
                fill={isBookmarked ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="2.3"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                />
              </svg>
            </button>
          }
        />

        <div
          className="flex-1 overflow-y-auto overflow-x-hidden px-5 py-5 flex flex-col gap-5 select-none w-full max-w-full box-border sholat-sunnah-detail-content"
          style={{ paddingBottom: 'calc(60px + env(safe-area-inset-bottom))' }}
        >
          <div className="w-full max-w-3xl mx-auto flex flex-col gap-5">
          <div className="flex flex-col items-center text-center px-5 py-5 glass-panel rounded-[26px] w-full max-w-full box-border sholat-sunnah-hero">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight font-sans break-words w-full sholat-sunnah-title" style={{ color: 'var(--text-primary)' }}>
              {selectedSholat.title}
            </h1>
            {selectedSholat.notes && (
              <p className="text-[12.5px] font-medium leading-relaxed max-w-md mt-2 px-1 break-words" style={{ color: 'var(--text-secondary)' }}>
                {selectedSholat.notes}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-2 mt-4 text-[11px] font-bold" style={{ color: 'var(--text-accent)' }}>
              <span>{selectedSholat.id === 'dhuha' ? '2-12 Rakaat' : selectedSholat.rakah.split(' (')[0]}</span>
              <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>·</span>
              <span>{selectedSholat.recommendedTime.split(' (')[0].replace(' WIB', '')}</span>
              <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>·</span>
              <span>{getSholatCategory(selectedSholat.id)}</span>
            </div>
          </div>

          <div className="flex flex-col gap-3 w-full max-w-full box-border">
            <h3 className="text-xs font-extrabold uppercase tracking-widest pl-1" style={{ color: 'var(--text-secondary)' }}>
              Lafaz Niat
            </h3>
            <div className="p-6 glass-card flex flex-col items-center text-center rounded-[26px] w-full max-w-full box-border niat-card">
              <p className="font-arabic text-[26px] sm:text-3xl font-bold leading-loose my-2 select-all antialiased tracking-wide text-center arabic-text break-words w-full" style={{ color: 'var(--text-primary)' }}>
                {selectedSholat.niatArab}
              </p>
              <p className="text-[13.5px] italic font-semibold leading-relaxed px-2.5 mt-4 text-center break-words w-full latin-text" style={{ color: 'var(--text-accent)' }}>
                "{selectedSholat.niatLatin}"
              </p>
              <div className="w-full h-[1px] my-4" style={{ background: 'var(--divider-color)' }} />
              <div className="flex flex-col gap-1 items-center w-full">
                <span className="text-[10px] font-extrabold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Terjemahan</span>
                <p className="text-xs font-semibold leading-relaxed px-2 mt-1 text-center break-words w-full translation-text" style={{ color: 'var(--text-secondary)' }}>
                  "{selectedSholat.niatTranslation}"
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopyNiat(selectedSholat)}
                className={`mt-5 cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[11px] font-extrabold transition-transform active:scale-95 leading-none ${
                  copiedIndex ? 'bg-gradient-blue-active text-white shadow-glow-blue' : 'glass-subtle'
                }`}
                style={copiedIndex ? undefined : { color: 'var(--text-accent)' }}
              >
                <span>{copiedIndex ? 'Niat Berhasil Disalin' : 'Salin Niat'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 text-left w-full max-w-full box-border">
            <h3 className="text-xs font-extrabold uppercase tracking-widest pl-1" style={{ color: 'var(--text-secondary)' }}>
              Tata Cara Pelaksanaan
            </h3>
            <div className="flex flex-col gap-2.5 w-full">
              {selectedSholat.procedures.map((step, idx) => (
                <div key={idx} className="p-4 rounded-[22px] glass-card flex gap-3.5 items-start text-left w-full step-card">
                  <GlassIconBadge size="sm" className="w-7 h-7 rounded-full text-[11px] font-extrabold">{idx + 1}</GlassIconBadge>
                  <p className="text-[12.5px] font-semibold leading-relaxed self-center break-words flex-1" style={{ color: 'var(--text-primary)' }}>
                    {step}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3 text-left w-full max-w-full box-border">
            <h3 className="text-xs font-extrabold uppercase tracking-widest pl-1" style={{ color: 'var(--text-secondary)' }}>
              Informasi Pelaksanaan & Keutamaan
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
              {[
                { label: 'Waktu Pelaksanaan', text: selectedSholat.time },
                { label: 'Jumlah Rakaat', text: selectedSholat.rakah },
                { label: 'Keutamaan & Catatan', text: selectedSholat.notes || 'Sholat sunnah yang sangat dianjurkan untuk menyempurnakan ibadah harian.' },
              ].map((info) => (
                <div key={info.label} className="p-4 rounded-[22px] glass-card flex flex-col gap-1 text-left">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>{info.label}</span>
                  <p className="text-[12.5px] font-semibold leading-relaxed" style={{ color: 'var(--text-primary)' }}>{info.text}</p>
                </div>
              ))}
            </div>
          </div>
          </div>
        </div>
      </motion.div>
    );
  }

  if (selectedSection) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="flex flex-col h-full absolute inset-0 z-[50] overflow-y-auto"
        style={{ background: 'var(--app-bg)' }}
      >
        <AppDetailHeader
          title={selectedSection.title}
          subtitle="Memahami Sholat"
          onBack={() => {
            setSelectedSection(null);
            setCopiedBacaanIndex(null);
          }}
        />

        <div className="w-full max-w-3xl mx-auto px-5 md:px-8 pt-5 pb-24 flex flex-col gap-5 text-left">
          <div className="flex flex-col gap-1.5 px-1">
            <h1 className="text-xl font-extrabold tracking-tight leading-snug" style={{ color: 'var(--text-primary)' }}>
              {selectedSection.title}
            </h1>
            <p className="text-xs font-semibold leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {selectedSection.subtitle}
            </p>
          </div>

          <div className="p-4.5 rounded-[22px] glass-card flex flex-col gap-2">
            <p className="text-[12.5px] font-medium leading-relaxed" style={{ color: 'var(--text-primary)' }}>
              {selectedSection.intro}
            </p>
          </div>

          {selectedSection.bulletPoints && selectedSection.bulletPoints.length > 0 && (
            <div className="flex flex-col gap-3">
              {selectedSection.bulletPoints.map((pt, idx) => (
                <div key={idx} className="p-4.5 rounded-[22px] glass-card flex gap-3.5 text-left">
                  <GlassIconBadge size="sm" className="w-7 h-7 rounded-xl text-xs font-extrabold">{idx + 1}</GlassIconBadge>
                  <div className="flex flex-col gap-1 pr-1 flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-extrabold tracking-tight leading-snug" style={{ color: 'var(--text-primary)' }}>
                        {pt.title}
                      </h3>
                      {pt.badge && (
                        <span
                          className="shrink-0 text-[10px] font-extrabold uppercase tracking-[0.06em] px-2.5 py-0.5 rounded-full border"
                          style={
                            pt.badge === 'Wajib'
                              ? {
                                  background: 'var(--primary-soft)',
                                  borderColor: 'var(--glass-border-accent)',
                                  color: 'var(--text-accent)',
                                }
                              : pt.badge === 'Sunnah'
                              ? {
                                  background: 'var(--glass-bg-subtle)',
                                  borderColor: 'var(--divider-color)',
                                  color: 'var(--text-secondary)',
                                }
                              : {
                                  background: 'rgba(245, 158, 11, 0.12)',
                                  borderColor: 'rgba(245, 158, 11, 0.28)',
                                  color: '#D97706',
                                }
                          }
                        >
                          {pt.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] font-medium leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{pt.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedSection.bacaanList && selectedSection.bacaanList.length > 0 && (
            <div className="flex flex-col gap-4">
              <h3 className="text-[10.5px] font-extrabold uppercase tracking-widest pl-1" style={{ color: 'var(--text-secondary)' }}>
                {selectedSection.bacaanTitle || 'Bacaan & Makna Sholat'}
              </h3>
              <div className="flex flex-col gap-4">
                {selectedSection.bacaanList.map((item, idx) => {
                  const isCopied = copiedBacaanIndex === idx;
                  const handleCopyRecitation = () => {
                    const copyText = `${item.name}\n\nArab:\n${item.arabic}\n\nLatin:\n"${item.latin}"\n\nArtinya:\n"${item.translation}"\n\nMakna:\n${item.explanation}`;
                    navigator.clipboard.writeText(copyText);
                    setCopiedBacaanIndex(idx);
                    setTimeout(() => setCopiedBacaanIndex(null), 2000);
                  };
                  return (
                    <div key={idx} className="p-5 rounded-[24px] glass-card flex flex-col gap-4">
                      <div className="flex items-center justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--divider-color)' }}>
                        <span className="text-[13px] font-extrabold" style={{ color: 'var(--text-primary)' }}>{item.name}</span>
                        <button
                          type="button"
                          onClick={handleCopyRecitation}
                          className={`text-[10.5px] font-extrabold px-3 py-1.5 rounded-full active:scale-95 cursor-pointer ${
                            isCopied ? 'bg-gradient-blue-active text-white' : 'glass-subtle'
                          }`}
                          style={isCopied ? undefined : { color: 'var(--text-accent)' }}
                        >
                          {isCopied ? 'Tersalin' : 'Salin'}
                        </button>
                      </div>
                      <div className="text-right py-1">
                        <p className="font-arabic text-[22px] leading-loose select-all antialiased font-normal" style={{ color: 'var(--text-primary)' }}>
                          {item.arabic}
                        </p>
                      </div>
                      <div className="flex flex-col gap-2 glass-subtle p-3.5 rounded-2xl">
                        <p className="text-[12px] font-bold italic leading-relaxed" style={{ color: 'var(--text-accent)' }}>"{item.latin}"</p>
                        <p className="text-[12px] font-medium leading-relaxed" style={{ color: 'var(--text-secondary)' }}>"{item.translation}"</p>
                      </div>
                      <div className="glass-subtle p-3.5 rounded-2xl flex flex-col gap-1">
                        <span className="text-[10px] font-extrabold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Pesan Untuk Hati</span>
                        <p className="text-[12px] font-semibold leading-relaxed" style={{ color: 'var(--text-primary)' }}>{item.explanation}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {selectedSection.closing && (
            <div className="p-5 rounded-[24px] glass-panel flex flex-col gap-2 text-left">
              <span className="text-[10.5px] font-extrabold uppercase tracking-widest" style={{ color: 'var(--text-accent)' }}>Renungan Akhir</span>
              <p className="text-[12.5px] font-semibold leading-relaxed" style={{ color: 'var(--text-primary)' }}>{selectedSection.closing}</p>
            </div>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="flex flex-col h-full relative"
    >
      <style>{`
        .tabs-wrapper {
          overflow-x: auto;
          display: flex;
          gap: 6px;
          padding: 4px;
          scroll-snap-type: x mandatory;
          -webkit-overflow-scrolling: touch;
        }
        .tabs-wrapper::-webkit-scrollbar, .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .tab-button {
          flex: 0 0 auto;
          white-space: nowrap;
          scroll-snap-align: center;
        }
      `}</style>

      <div
        className="sticky-fade-header px-5 md:px-8 pb-4 flex flex-col gap-3.5"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 20px)' }}
      >
        <div className="w-full max-w-5xl mx-auto flex flex-col gap-3.5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="tabs-wrapper no-scrollbar scroll-edge-fade-x flex glass-subtle rounded-full p-1 pr-6 md:pr-1">
            {[
              { id: 'doa' as const, label: 'Doa & Dzikir' },
              { id: 'sholat' as const, label: 'Niat Sholat Sunnah' },
              { id: 'paham' as const, label: 'Memahami Sholat' },
            ].map((tab) => {
              const isActive = activeMainTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={(e) => {
                    setActiveMainTab(tab.id);
                    setSearch('');
                    e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                  }}
                  className={`tab-button flex-none py-2.5 px-4.5 rounded-full text-xs font-extrabold transition-all duration-200 text-center cursor-pointer select-none leading-none ${
                    isActive ? 'bg-gradient-blue-active text-white shadow-glow-blue' : ''
                  }`}
                  style={isActive ? undefined : { color: 'var(--text-secondary)' }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative rounded-[20px] md:w-72 lg:w-80 md:shrink-0">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none" style={{ color: 'var(--text-accent)' }}>
              <svg className="w-4.5 h-4.5 opacity-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.35" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder={
                activeMainTab === 'doa'
                  ? 'Cari doa atau dzikir...'
                  : activeMainTab === 'sholat'
                  ? 'Cari nama sholat sunnah...'
                  : 'Cari pembahasan sholat...'
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full glass-search rounded-[20px] py-3 pl-11 pr-4 text-xs outline-none font-semibold"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>
        </div>

        {activeMainTab === 'doa' && (
          <div className="flex gap-2 bg-transparent overflow-x-auto pb-0.5 no-scrollbar scroll-edge-fade-x -mx-5 pl-5 pr-8 md:mx-0 md:px-0">
            {[
              { id: null, label: 'Semua' },
              { id: 'pagi', label: 'Dzikir Pagi' },
              { id: 'petang', label: 'Dzikir Petang' },
              { id: 'sholat', label: 'Setelah Sholat' },
              { id: 'surah', label: 'Surah Pilihan' },
              { id: 'pilihan', label: 'Asmaul Husna' },
              { id: 'hajat', label: 'Ruang Hajat' },
            ].map((cat) => {
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.label}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`whitespace-nowrap px-4 py-2 rounded-full text-xs font-extrabold transition-transform active:scale-95 cursor-pointer shrink-0 ${
                    isSelected ? 'bg-gradient-blue-active text-white shadow-glow-blue' : 'glass-pill-inactive'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        )}
        </div>
      </div>

      <div
        className="w-full max-w-5xl mx-auto flex flex-col gap-3.5 px-5 md:px-8 pt-7"
        style={{ paddingBottom: 'calc(130px + env(safe-area-inset-bottom))' }}
      >
        {activeMainTab === 'doa' && (
          <>
            {activeCategory === 'hajat' && (
              <div
                onClick={() => navigateTo('ruang-hajat')}
                className="dzikir-card enter p-4 rounded-[22px] text-left cursor-pointer active:scale-[0.985] flex items-center justify-between gap-4 glass-panel"
              >
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
                    Cari Berdasarkan Niat atau Hajat?
                  </h4>
                  <p className="text-[10.5px] mt-0.5 leading-normal" style={{ color: 'var(--text-secondary)' }}>
                    Eksplorasi Ruang Hajat dengan kategori visual & pencarian terarah.
                  </p>
                </div>
                <span className="text-[10.5px] font-extrabold px-3.5 py-1.5 rounded-full shrink-0 bg-gradient-blue-active text-white shadow-glow-blue uppercase tracking-wider">
                  Buka
                </span>
              </div>
            )}

            {activeCategory === 'pilihan' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {displayedAsmaulHusna.map((item) => (
                  <div key={item.id} className="p-4 glass-card rounded-[22px] flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <GlassIconBadge size="sm" className="w-9 h-9 rounded-full text-[11px] font-extrabold">
                        {item.index}
                      </GlassIconBadge>
                      <div className="flex flex-col min-w-0 pr-1 text-left">
                        <span className="font-extrabold text-sm leading-snug tracking-tight" style={{ color: 'var(--text-primary)' }}>
                          {item.latin}
                        </span>
                        <span className="text-[10.5px] font-medium mt-0.5 leading-tight truncate" style={{ color: 'var(--text-secondary)' }}>
                          {item.translation}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-arabic text-[20px] font-semibold tracking-wide select-all antialiased leading-none" style={{ color: 'var(--text-primary)' }}>
                        {item.arabic}
                      </span>
                    </div>
                  </div>
                ))}
                {displayedAsmaulHusna.length === 0 && (
                  <div className="col-span-full text-center py-12 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                    Nama indah Allah tidak ditemukan.
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {displayedDoas.map((doa) => (
                  <div
                    key={doa.id}
                    onClick={() => (doa.id === 'yasin' ? navigateTo('yasin') : openDoaDetail(doa.id))}
                    className="dzikir-card enter p-4 glass-card rounded-[22px] flex items-center justify-between gap-3 cursor-pointer active:scale-[0.985] transition-transform"
                  >
                    <div className="flex-1 min-w-0 flex flex-col gap-1 text-left">
                      <span className="font-bold text-sm leading-tight truncate" style={{ color: 'var(--text-primary)' }}>
                        {doa.title}
                      </span>
                      <span className="text-[11px] font-bold" style={{ color: 'var(--text-accent)' }}>
                        {doa.categoryLabel}
                      </span>
                    </div>
                    <div className="w-8 h-8 shrink-0 flex items-center justify-center rounded-full glass-subtle" style={{ color: 'var(--text-accent)' }}>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                ))}
                {displayedDoas.length === 0 && (
                  <div className="col-span-full text-center py-12 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                    Tidak ada doa yang ditemukan.
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {activeMainTab === 'sholat' && (
          <div className="flex flex-col gap-4 text-left">
            {recommendation && search.trim() === '' && (
              <AnimatedCard
                key="current-recommendation"
                id="current-recommendation"
                index={0}
                onClick={() => {
                  const correlated = sholatSunnahList.find((s) => s.id === recommendation.id);
                  if (correlated) setSelectedSholat(correlated);
                }}
                className="p-4 rounded-[22px] cursor-pointer active:scale-[0.985] flex items-center justify-between gap-4 select-none glass-panel"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <GlassIconBadge size="sm">
                    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-11.314l.707.707m11.314 11.314l.707-.707" />
                    </svg>
                  </GlassIconBadge>
                  <div className="flex flex-col text-left min-w-0">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest" style={{ color: 'var(--text-accent)' }}>Pilihan Terkini</span>
                    <span className="text-xs font-extrabold tracking-tight leading-tight mt-0.5 truncate" style={{ color: 'var(--text-primary)' }}>
                      {recommendation.title} · {recommendation.time}
                    </span>
                  </div>
                </div>
                <span className="text-[10.5px] font-extrabold px-3.5 py-1.5 rounded-full bg-gradient-blue-active text-white shadow-glow-blue shrink-0">Lihat</span>
              </AnimatedCard>
            )}

            <div className="flex items-center justify-between px-1 mt-1">
              <h3 className="text-xs font-extrabold uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>Pilihan Sholat Sunnah</h3>
              <span className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>Total: {displayedSholat.length}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {displayedSholat.map((sholat, index) => {
                const bookmarked = sunnahBookmarks.includes(sholat.id);
                const meta = getShortMetadata(sholat.id);
                return (
                  <AnimatedCard
                    key={sholat.id}
                    id={sholat.id}
                    index={index}
                    onClick={() => {
                      setSelectedSholat(sholat);
                      setCopiedIndex(false);
                    }}
                    className="p-4 glass-card rounded-[22px] flex items-center justify-between gap-3.5 cursor-pointer active:scale-[0.985]"
                  >
                    <div className="flex-1 min-w-0 flex flex-col gap-0.5 text-left">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm tracking-tight leading-tight" style={{ color: 'var(--text-primary)' }}>{sholat.title}</span>
                        {bookmarked && (
                          <span className="inline-block shrink-0" style={{ color: 'var(--text-accent)' }}>
                            <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                            </svg>
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-medium leading-tight" style={{ color: 'var(--text-secondary)' }}>{meta.subtitle}</span>
                      <span className="text-[10.5px] font-bold mt-1 tracking-tight" style={{ color: 'var(--text-accent)' }}>{meta.info}</span>
                    </div>
                    <div className="w-8 h-8 shrink-0 flex items-center justify-center rounded-full glass-subtle" style={{ color: 'var(--text-accent)' }}>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </AnimatedCard>
                );
              })}
            </div>
          </div>
        )}

        {activeMainTab === 'paham' && (
          <div className="flex flex-col gap-3.5 text-left">
            <div className="flex items-center justify-between px-1 mt-1">
              <h3 className="text-xs font-extrabold uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>Daftar Pembahasan Sholat</h3>
              <span className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>{memahamiSholatData.length} Topik</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {memahamiSholatData
                .filter((item) => {
                  if (search.trim() === '') return true;
                  const term = search.toLowerCase();
                  return item.title.toLowerCase().includes(term) || item.subtitle.toLowerCase().includes(term);
                })
                .map((item, index) => (
                  <AnimatedCard
                    key={item.id}
                    id={item.id}
                    index={index}
                    onClick={() => {
                      setSelectedSection(item);
                      setCopiedBacaanIndex(null);
                    }}
                    className="p-4 glass-card rounded-[22px] flex items-center justify-between gap-3.5 cursor-pointer active:scale-[0.985]"
                  >
                    <div className="flex-1 min-w-0 flex items-center gap-3.5 text-left">
                      <GlassIconBadge size="md">
                        {item.icon === 'droplets' ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3.5c0 0-6 6.4-6 10.7a6 6 0 1 0 12 0C18 9.9 12 3.5 12 3.5Z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9.5 15.2a2.8 2.8 0 0 0 2.8 2.5" opacity="0.7" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                          </svg>
                        )}
                      </GlassIconBadge>
                      <div className="flex flex-col min-w-0">
                        <span className="font-extrabold text-sm tracking-tight leading-snug" style={{ color: 'var(--text-primary)' }}>{item.title}</span>
                        <span className="text-[11px] font-medium leading-relaxed mt-0.5 pr-2" style={{ color: 'var(--text-secondary)' }}>{item.subtitle}</span>
                      </div>
                    </div>
                    <div className="w-8 h-8 shrink-0 flex items-center justify-center rounded-full glass-subtle" style={{ color: 'var(--text-accent)' }}>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </AnimatedCard>
                ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
