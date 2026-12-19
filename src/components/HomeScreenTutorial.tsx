import { useState, useEffect } from 'react';
import {
  Share,
  PlusSquare,
  CheckCircle2,
  Copy,
  Compass,
  MoreVertical,
  Download,
  Smartphone,
} from 'lucide-react';
import { GlassIconBadge } from './ui/GlassUI';

export function getBrowserOS() {
  const ua = (window.navigator?.userAgent || '').toLowerCase();
  const isIOS = /ipad|iphone|ipod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /android/.test(ua);

  const isChrome = /chrome|crios/.test(ua);
  const isSamsung = /samsungbrowser/.test(ua);
  const isFirefox = /firefox|fxios/.test(ua);

  if (isIOS) {
    if (isChrome || isFirefox) return 'ios-chrome';
    return 'ios-safari';
  }
  if (isAndroid) {
    if (isChrome && !isSamsung) return 'android-chrome';
    return 'android-other';
  }
  return 'desktop';
}

interface HomeScreenTutorialProps {
  onNext?: () => void;
  onSkip?: () => void;
  showConfirmButtonOnly?: boolean;
  hideHeader?: boolean;
}

export default function HomeScreenTutorial({
  onNext,
  onSkip,
  showConfirmButtonOnly = false,
  hideHeader = false,
}: HomeScreenTutorialProps) {
  const [browserType, setBrowserType] = useState<
    'ios-safari' | 'ios-chrome' | 'android-chrome' | 'android-other' | 'desktop'
  >('ios-safari');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setBrowserType(getBrowserOS() as any);
  }, []);

  const handleCopyLink = () => {
    try {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = window.location.href;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (e) {
        console.warn('Failed to copy', e);
      }
      document.body.removeChild(textArea);
    }
  };

  const getTutorialSteps = () => {
    switch (browserType) {
      case 'ios-safari':
        return [
          { icon: <Share className="w-[18px] h-[18px]" strokeWidth={2.1} />, title: 'Ketuk Bagikan', desc: 'Tekan tombol bagikan di Safari' },
          { icon: <PlusSquare className="w-[18px] h-[18px]" strokeWidth={2.1} />, title: 'Tambah ke Layar Utama', desc: 'Pilih menu Tambah ke Layar Utama' },
          { icon: <CheckCircle2 className="w-[18px] h-[18px]" strokeWidth={2.1} />, title: 'Tekan Tambah', desc: 'Konfirmasi untuk memasang aplikasi' },
        ];
      case 'ios-chrome':
        return [
          { icon: <Copy className="w-[18px] h-[18px]" strokeWidth={2.1} />, title: 'Salin Link', desc: 'Salin alamat Ruang Dzikir' },
          { icon: <Compass className="w-[18px] h-[18px]" strokeWidth={2.1} />, title: 'Buka Safari', desc: 'Tempel link tersebut di browser Safari' },
          { icon: <PlusSquare className="w-[18px] h-[18px]" strokeWidth={2.1} />, title: 'Tambah ke Layar Utama', desc: 'Selesaikan pemasangan via Safari' },
        ];
      case 'android-chrome':
        return [
          { icon: <MoreVertical className="w-[18px] h-[18px]" strokeWidth={2.1} />, title: 'Buka Menu', desc: 'Ketuk titik tiga di kanan atas Chrome' },
          { icon: <Download className="w-[18px] h-[18px]" strokeWidth={2.1} />, title: 'Instal Aplikasi', desc: 'Pilih pasang atau tambah ke layar utama' },
          { icon: <CheckCircle2 className="w-[18px] h-[18px]" strokeWidth={2.1} />, title: 'Konfirmasi', desc: 'Ketuk Instal / Tambah pada dialog' },
        ];
      default:
        return [
          { icon: <Share className="w-[18px] h-[18px]" strokeWidth={2.1} />, title: 'Buka Menu Browser', desc: 'Cari menu bagikan atau instal di browser' },
          { icon: <PlusSquare className="w-[18px] h-[18px]" strokeWidth={2.1} />, title: 'Tambah ke Layar Utama', desc: 'Pilih "Tambah ke Layar Utama" bila tersedia' },
          { icon: <CheckCircle2 className="w-[18px] h-[18px]" strokeWidth={2.1} />, title: 'Selesai', desc: 'Akses Ruang Dzikir lebih cepat setiap hari' },
        ];
    }
  };

  const steps = getTutorialSteps();

  return (
    <div className="w-full flex flex-col gap-4 text-left">
      {!hideHeader && (
        <div
          className="flex items-center gap-3 select-none border-b pb-3.5"
          style={{ borderColor: 'var(--divider-color)' }}
        >
          <GlassIconBadge size="sm">
            <Smartphone className="w-4 h-4" strokeWidth={2} />
          </GlassIconBadge>
          <div>
            <h3 className="text-[14.5px] font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Tambah ke Layar Utama
            </h3>
            <p className="text-[11.5px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              Buka Ruang Dzikir seperti aplikasi biasa.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2.5">
        {steps.map((step, index) => (
          <div
            key={index}
            className="flex items-center gap-3.5 p-3 rounded-[18px] border"
            style={{
              background: 'var(--glass-bg-subtle)',
              borderColor: 'var(--glass-border)',
            }}
          >
            <GlassIconBadge size="sm">{step.icon}</GlassIconBadge>
            <div className="flex-1 min-w-0">
              <h4 className="text-[12.5px] font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                {step.title}
              </h4>
              <p className="text-[11px] leading-snug mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {step.desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      {browserType === 'ios-chrome' && (
        <button
          type="button"
          onClick={handleCopyLink}
          className="w-full h-10 rounded-full border font-bold active:scale-95 transition-all text-[12px] cursor-pointer"
          style={{
            background: 'var(--primary-soft)',
            borderColor: 'var(--glass-border-accent)',
            color: 'var(--text-accent)',
          }}
        >
          {copied ? 'Link Berhasil Disalin!' : 'Salin Link Aplikasi'}
        </button>
      )}

      {!showConfirmButtonOnly && (onNext || onSkip) && (
        <div className="w-full flex items-center justify-between mt-1 select-none gap-4">
          {onSkip ? (
            <button
              type="button"
              onClick={onSkip}
              className="text-[12px] font-bold hover:opacity-80 transition-opacity cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              Lewati
            </button>
          ) : (
            <div />
          )}

          {onNext && (
            <button
              type="button"
              onClick={onNext}
              className="bg-gradient-blue-active shadow-glow-blue border border-white/25 text-white px-5 h-10 rounded-full font-bold hover:opacity-95 active:scale-[0.98] transition-all text-[12.5px] cursor-pointer"
            >
              Mulai Aplikasi
            </button>
          )}
        </div>
      )}
    </div>
  );
}
