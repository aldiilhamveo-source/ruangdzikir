import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Share,
  PlusSquare,
  CheckCircle2,
  MoreVertical,
  Download,
  Copy,
  Compass,
  Smartphone,
  MonitorDown,
} from 'lucide-react';
import { getBrowserOS } from './HomeScreenTutorial';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { GlassIconBadge } from './ui/GlassUI';

interface PwaInstallGateProps {
  themeColor: 'blue' | 'pink';
  setThemeColor: (theme: 'blue' | 'pink') => void;
  canBypassInEmbeddedPreview?: boolean;
  onBypassPreview?: () => void;
}

const APP_SHARE_URL = 'https://ruangdzikir.vercel.app';

type GuideTab = 'ios-safari' | 'ios-chrome' | 'android' | 'desktop';

function detectInitialGuideTab(): GuideTab {
  const os = getBrowserOS();
  if (os === 'ios-safari') return 'ios-safari';
  if (os === 'ios-chrome') return 'ios-chrome';
  if (os === 'android-chrome' || os === 'android-other') return 'android';
  return 'desktop';
}

export default function PwaInstallGate({
  themeColor,
  setThemeColor,
  canBypassInEmbeddedPreview = false,
  onBypassPreview,
}: PwaInstallGateProps) {
  const [step, setStep] = useState<'theme' | 'tutorial'>('theme');
  const [guideTab, setGuideTab] = useState<GuideTab>('ios-safari');
  const [copied, setCopied] = useState(false);
  const [installing, setInstalling] = useState(false);
  const { isInstallable, justInstalled, install } = usePWAInstall();

  useEffect(() => {
    setGuideTab(detectInitialGuideTab());
  }, []);

  const iconSrc = themeColor === 'pink' ? '/pwa-pink-192.png' : '/pwa-192.png';
  const themeLabel = themeColor === 'pink' ? 'Pink Lembut' : 'Biru Tenang';

  const handleSelectTheme = (nextTheme: 'blue' | 'pink') => {
    setThemeColor(nextTheme);
    try {
      window.localStorage.setItem('themeColor', JSON.stringify(nextTheme));
    } catch {
      // Ignore storage errors
    }
  };

  const handleNativeInstall = async () => {
    setInstalling(true);
    try {
      await install();
    } finally {
      setInstalling(false);
    }
  };

  const handleCopyUrl = async () => {
    const shareUrl = `${APP_SHARE_URL}?theme=${themeColor}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      } catch {
        // Ignore copy fallback error
      }
      document.body.removeChild(textarea);
    }
  };

  const getSteps = (tab: GuideTab) => {
    switch (tab) {
      case 'ios-safari':
        return [
          {
            icon: <Share className="w-[17px] h-[17px]" strokeWidth={2.1} />,
            title: '1. Ketuk Tombol Bagikan',
            desc: 'Tekan ikon kotak dengan panah ke atas di bagian bawah browser Safari.',
          },
          {
            icon: <PlusSquare className="w-[17px] h-[17px]" strokeWidth={2.1} />,
            title: '2. Pilih Tambah ke Layar Utama',
            desc: 'Gulir menu ke bawah lalu pilih "Tambah ke Layar Utama" (Add to Home Screen).',
          },
          {
            icon: <CheckCircle2 className="w-[17px] h-[17px]" strokeWidth={2.1} />,
            title: '3. Ketuk Tambah & Buka Aplikasi',
            desc: 'Tekan "Tambah" di pojok kanan atas, lalu buka ikon Ruang Dzikir dari layar utama HP.',
          },
        ];
      case 'ios-chrome':
        return [
          {
            icon: <Copy className="w-[17px] h-[17px]" strokeWidth={2.1} />,
            title: '1. Salin Link Ruang Dzikir',
            desc: 'Ketuk tombol salin link di bawah agar tema pilihanmu tetap tersimpan.',
          },
          {
            icon: <Compass className="w-[17px] h-[17px]" strokeWidth={2.1} />,
            title: '2. Buka di Browser Safari',
            desc: 'Tempel link di Safari karena pemasangan layar utama di iPhone dilakukan lewat Safari.',
          },
          {
            icon: <PlusSquare className="w-[17px] h-[17px]" strokeWidth={2.1} />,
            title: '3. Tambah ke Layar Utama',
            desc: 'Ketuk ikon Bagikan → "Tambah ke Layar Utama" → "Tambah", lalu buka dari layar utama.',
          },
        ];
      case 'android':
        return [
          {
            icon: <MoreVertical className="w-[17px] h-[17px]" strokeWidth={2.1} />,
            title: '1. Buka Menu Browser (⋮)',
            desc: 'Ketuk tombol "Pasang Sekarang" di atas jika muncul, atau ketuk titik tiga di kanan atas Chrome.',
          },
          {
            icon: <Download className="w-[17px] h-[17px]" strokeWidth={2.1} />,
            title: '2. Pilih Instal Aplikasi',
            desc: 'Ketuk menu "Instal aplikasi" atau "Tambahkan ke layar utama".',
          },
          {
            icon: <CheckCircle2 className="w-[17px] h-[17px]" strokeWidth={2.1} />,
            title: '3. Konfirmasi & Buka dari Layar Utama',
            desc: 'Ketuk "Instal", lalu buka aplikasi Ruang Dzikir langsung dari layar utama HP kamu.',
          },
        ];
      default:
        return [
          {
            icon: <MonitorDown className="w-[17px] h-[17px]" strokeWidth={2.1} />,
            title: '1. Klik Ikon Instal di Address Bar',
            desc: 'Klik tombol "Pasang Sekarang" di atas atau ikon instal di pojok kanan kolom alamat browser.',
          },
          {
            icon: <Download className="w-[17px] h-[17px]" strokeWidth={2.1} />,
            title: '2. Pilih Instal / Pasang',
            desc: 'Konfirmasi pemasangan pada dialog browser agar Ruang Dzikir terpasang sebagai aplikasi.',
          },
          {
            icon: <CheckCircle2 className="w-[17px] h-[17px]" strokeWidth={2.1} />,
            title: '3. Jalankan dari Ikon Aplikasi',
            desc: 'Setelah terpasang, tutup tab browser dan buka Ruang Dzikir dari ikon aplikasinya.',
          },
        ];
    }
  };

  const tutorialSteps = getSteps(guideTab);

  return (
    <div
      className="flex flex-col items-center justify-center min-h-[100dvh] w-full relative px-4 py-6 overflow-y-auto select-none"
      style={{
        background: 'var(--app-bg)',
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 20px)',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 24px)',
      }}
    >
      <div className="w-full max-w-[392px] flex flex-col items-center gap-4">
        <AnimatePresence mode="wait">
          {step === 'theme' ? (
            <motion.div
              key="pwa-step-theme"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="w-full px-1 py-2 flex flex-col items-center text-center"
            >
              {/* Step Label */}
              <span
                className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] mb-4"
                style={{ color: 'var(--text-accent)' }}
              >
                Langkah 1 dari 2 · Ruang Dzikir
              </span>

              {/* Live App Icon Preview */}
              <motion.div
                key={themeColor}
                initial={{ scale: 0.92, opacity: 0.7 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.2 }}
                className="w-[78px] h-[78px] rounded-[22px] overflow-hidden mb-4 border-2 shadow-lg"
                style={{
                  borderColor: 'rgba(255, 255, 255, 0.75)',
                  boxShadow:
                    themeColor === 'pink'
                      ? '0 14px 30px -8px rgba(232, 74, 127, 0.42)'
                      : '0 14px 30px -8px rgba(47, 124, 246, 0.42)',
                }}
              >
                <img
                  src={iconSrc}
                  alt={`Ikon Ruang Dzikir ${themeLabel}`}
                  className="w-full h-full object-cover"
                />
              </motion.div>

              <h1
                className="text-[20px] font-extrabold tracking-tight leading-snug"
                style={{ color: 'var(--text-primary)' }}
              >
                Pilih Tema Ikon Aplikasi
              </h1>
              <p
                className="text-[12.5px] leading-relaxed mt-1.5 px-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                Pilih warna ikon Ruang Dzikir sebelum dipasang ke layar utama perangkatmu.
              </p>

              {/* Two Large Icon Theme Cards */}
              <div className="grid grid-cols-2 gap-3 w-full mt-5">
                <button
                  type="button"
                  onClick={() => handleSelectTheme('blue')}
                  className="relative p-3.5 rounded-[22px] border flex flex-col items-center gap-2.5 cursor-pointer active:scale-[0.97] transition-all"
                  style={{
                    background: themeColor === 'blue' ? 'var(--glass-bg-elevated)' : 'var(--glass-bg)',
                    borderColor: themeColor === 'blue' ? '#2F7CF6' : 'var(--glass-border)',
                    boxShadow:
                      themeColor === 'blue'
                        ? '0 10px 24px -8px rgba(47, 124, 246, 0.28), inset 0 1px 0 rgba(255,255,255,0.7)'
                        : 'var(--glass-shadow)',
                  }}
                >
                  {themeColor === 'blue' && (
                    <span
                      className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full flex items-center justify-center text-white"
                      style={{ background: '#2F7CF6' }}
                    >
                      <Check className="w-3 h-3" strokeWidth={3} />
                    </span>
                  )}
                  <div className="w-14 h-14 rounded-[16px] overflow-hidden border border-white/70 shadow-sm">
                    <img src="/pwa-192.png" alt="Ikon Biru" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="text-[13px] font-extrabold" style={{ color: 'var(--text-primary)' }}>
                      Biru Tenang
                    </span>
                    <span className="text-[10.5px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Ikon & tema biru
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectTheme('pink')}
                  className="relative p-3.5 rounded-[22px] border flex flex-col items-center gap-2.5 cursor-pointer active:scale-[0.97] transition-all"
                  style={{
                    background: themeColor === 'pink' ? 'var(--glass-bg-elevated)' : 'var(--glass-bg)',
                    borderColor: themeColor === 'pink' ? '#E84A7F' : 'var(--glass-border)',
                    boxShadow:
                      themeColor === 'pink'
                        ? '0 10px 24px -8px rgba(232, 74, 127, 0.28), inset 0 1px 0 rgba(255,255,255,0.7)'
                        : 'var(--glass-shadow)',
                  }}
                >
                  {themeColor === 'pink' && (
                    <span
                      className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full flex items-center justify-center text-white"
                      style={{ background: '#E84A7F' }}
                    >
                      <Check className="w-3 h-3" strokeWidth={3} />
                    </span>
                  )}
                  <div className="w-14 h-14 rounded-[16px] overflow-hidden border border-white/70 shadow-sm">
                    <img src="/pwa-pink-192.png" alt="Ikon Pink" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="text-[13px] font-extrabold" style={{ color: 'var(--text-primary)' }}>
                      Pink Lembut
                    </span>
                    <span className="text-[10.5px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Ikon & tema pink
                    </span>
                  </div>
                </button>
              </div>

              {/* Required Browser Notice + 100% Aman */}
              <div
                className="w-full mt-5 p-3.5 rounded-[20px] border text-left flex flex-col gap-2 glass-card"
                style={{
                  borderColor: 'var(--glass-border-accent)',
                }}
              >
                <p className="text-[12px] font-semibold leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                  Aplikasi tidak bisa dijalankan langsung di browser. Pasang di layar utama supaya bisa dijalankan dengan lancar.
                </p>
                <div className="flex items-center gap-1.5 text-[11.5px] font-bold" style={{ color: 'var(--text-accent)' }}>
                  <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={2.2} />
                  <span>100% aman · Ringan dan tanpa perlu unduh dari toko aplikasi</span>
                </div>
              </div>

              {/* Next Button */}
              <button
                type="button"
                onClick={() => setStep('tutorial')}
                className="w-full h-12 mt-5 bg-gradient-blue-active text-white rounded-full font-bold text-[13.5px] flex items-center justify-center gap-1.5 shadow-glow-blue border border-white/25 cursor-pointer active:scale-[0.98] transition-all"
              >
                <span>Lanjut ke Cara Pasang</span>
                <ChevronRight className="w-4 h-4" strokeWidth={2.4} />
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="pwa-step-tutorial"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="w-full px-1 py-1 flex flex-col gap-4 text-left"
            >
              {/* Top Row: Back + Step Indicator + Selected App Icon */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setStep('theme')}
                  aria-label="Kembali pilih tema ikon"
                  className="w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer active:scale-95 transition-transform shrink-0"
                  style={{
                    background: 'var(--glass-bg-subtle)',
                    borderColor: 'var(--glass-border)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <ChevronLeft className="w-4 h-4" strokeWidth={2.3} />
                </button>

                <span
                  className="text-[10.5px] font-extrabold uppercase tracking-[0.13em]"
                  style={{ color: 'var(--text-accent)' }}
                >
                  Langkah 2 dari 2
                </span>

                <div className="w-9 h-9 rounded-[11px] overflow-hidden border border-white/75 shadow-xs shrink-0">
                  <img src={iconSrc} alt={themeLabel} className="w-full h-full object-cover" />
                </div>
              </div>

              {/* Required Notice Header */}
              <div
                className="p-4 rounded-[20px] border flex flex-col gap-2"
                style={{
                  background: 'var(--primary-soft)',
                  borderColor: 'var(--glass-border-accent)',
                }}
              >
                <div className="flex items-center gap-2.5">
                  <GlassIconBadge size="sm">
                    <Smartphone className="w-4 h-4" strokeWidth={2.1} />
                  </GlassIconBadge>
                  <h2 className="text-[15px] font-extrabold tracking-tight leading-snug" style={{ color: 'var(--text-primary)' }}>
                    Pasang di Layar Utama
                  </h2>
                </div>
                <p className="text-[12px] font-semibold leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                  Aplikasi tidak bisa dijalankan langsung di browser. Pasang di layar utama supaya bisa dijalankan dengan lancar.
                </p>
                <div className="flex items-center gap-1.5 text-[11.5px] font-extrabold pt-0.5" style={{ color: 'var(--text-accent)' }}>
                  <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={2.3} />
                  <span>100% aman untuk perangkatmu</span>
                </div>
              </div>

              {/* Installed Confirmation or Direct Native Install Button */}
              {justInstalled ? (
                <div
                  className="p-4 rounded-[20px] border text-center flex flex-col items-center gap-1.5"
                  style={{
                    background: 'var(--glass-bg-elevated)',
                    borderColor: 'var(--glass-border-accent)',
                  }}
                >
                  <CheckCircle2 className="w-7 h-7" style={{ color: 'var(--text-accent)' }} strokeWidth={2.2} />
                  <p className="text-[13.5px] font-extrabold" style={{ color: 'var(--text-primary)' }}>
                    Ruang Dzikir Berhasil Dipasang!
                  </p>
                  <p className="text-[11.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Tutup browser ini dan buka ikon Ruang Dzikir ({themeLabel}) di layar utama perangkatmu.
                  </p>
                </div>
              ) : (
                isInstallable && (
                  <button
                    type="button"
                    onClick={handleNativeInstall}
                    disabled={installing}
                    className="w-full h-12 bg-gradient-blue-active text-white rounded-full font-bold text-[13.5px] flex items-center justify-center gap-2 shadow-glow-blue border border-white/25 cursor-pointer active:scale-[0.98] transition-all disabled:opacity-60"
                  >
                    <Download className="w-4 h-4" strokeWidth={2.3} />
                    <span>{installing ? 'Memasang...' : 'Pasang Ruang Dzikir Sekarang'}</span>
                  </button>
                )
              )}

              {/* Device Guide Switcher */}
              <div className="flex items-center gap-1.5 p-1 rounded-full glass-subtle">
                {(
                  [
                    { id: 'ios-safari', label: 'iPhone' },
                    { id: 'android', label: 'Android' },
                    { id: 'desktop', label: 'Komputer' },
                  ] as const
                ).map((item) => {
                  const isActive =
                    item.id === guideTab || (item.id === 'ios-safari' && guideTab === 'ios-chrome');
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setGuideTab(item.id)}
                      className={`flex-1 py-2 px-2.5 rounded-full text-[11.5px] font-bold transition-all cursor-pointer ${
                        isActive ? 'bg-gradient-blue-active text-white shadow-glow-blue' : ''
                      }`}
                      style={isActive ? undefined : { color: 'var(--text-secondary)' }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {/* Step-by-step Tutorial Cards */}
              <div className="flex flex-col gap-2.5">
                {tutorialSteps.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 p-3.5 rounded-[18px] glass-card"
                  >
                    <GlassIconBadge size="sm" className="shrink-0 mt-0.5">
                      {item.icon}
                    </GlassIconBadge>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-[12.5px] font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                        {item.title}
                      </h3>
                      <p className="text-[11.5px] leading-snug mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Copy Link Helper for iOS Chrome */}
              {guideTab === 'ios-chrome' && (
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="w-full h-11 rounded-full border font-bold text-[12px] flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-all"
                  style={{
                    background: 'var(--primary-soft)',
                    borderColor: 'var(--glass-border-accent)',
                    color: 'var(--text-accent)',
                  }}
                >
                  <Copy className="w-3.5 h-3.5" strokeWidth={2.2} />
                  <span>{copied ? 'Link Disalin! Buka di Safari' : 'Salin Link untuk Dibuka di Safari'}</span>
                </button>
              )}

              <p
                className="text-[11px] text-center leading-relaxed px-2 pt-0.5"
                style={{ color: 'var(--text-muted)' }}
              >
                Setelah terpasang, tutup browser dan buka ikon Ruang Dzikir di layar utama agar semua fitur berjalan lancar.
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Preview-only switch inside embedded dev iframe (never rendered in real browsers) */}
        {canBypassInEmbeddedPreview && onBypassPreview && (
          <button
            type="button"
            onClick={onBypassPreview}
            className="text-[11px] font-semibold opacity-65 hover:opacity-100 transition-opacity cursor-pointer py-1 px-3"
            style={{ color: 'var(--text-muted)' }}
          >
            Buka Pratinjau Mode Aplikasi
          </button>
        )}
      </div>
    </div>
  );
}
