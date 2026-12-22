import React from 'react';
import { ArrowRight } from 'lucide-react';
import { usePerformanceConfig } from '../../performance';
import { unlockRuangHatiAudio, playInterfaceOpen } from '../../utils/ruangHatiAudio';

interface RuangHatiHomeCardProps {
  onOpen: () => void;
  themeColor: 'blue' | 'pink';
}

/**
 * Prominent, calm Home Screen entry card for Ruang Hati.
 * Features a subtle bottom atmospheric aurora glow and minimal decorative emblem.
 */
export const RuangHatiHomeCard: React.FC<RuangHatiHomeCardProps> = React.memo(
  ({ onOpen, themeColor }) => {
    const perfConfig = usePerformanceConfig();
    const isPink = themeColor === 'pink';

    const handleClick = () => {
      unlockRuangHatiAudio();
      playInterfaceOpen();
      onOpen();
    };

    return (
      <button
        type="button"
        onClick={handleClick}
        className="w-full text-left relative overflow-hidden rounded-[26px] glass-card p-5 sm:p-5.5 transition-transform duration-200 active:scale-[0.985] cursor-pointer group"
        style={{
          borderColor: 'var(--glass-border-accent)',
        }}
      >
        {/* Subtle bottom atmospheric aurora whisper */}
        {perfConfig.tier !== 'minimal' && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -bottom-10 left-1/2 -translate-x-1/2 w-[120%] h-28 rounded-full rh-home-aurora-glow ${
              perfConfig.blurMode === 'full'
                ? 'blur-2xl'
                : perfConfig.blurMode === 'reduced'
                ? 'blur-lg'
                : ''
            }`}
            style={{
              background: isPink
                ? 'radial-gradient(ellipse at 50% 80%, rgba(232, 128, 186, 0.34) 0%, rgba(192, 152, 245, 0.24) 48%, transparent 78%)'
                : 'radial-gradient(ellipse at 50% 80%, rgba(102, 166, 255, 0.34) 0%, rgba(164, 148, 255, 0.24) 48%, transparent 78%)',
            }}
          />
        )}

        <div className="relative z-10 flex flex-col gap-3.5">
          {/* Header Row: Minimal Emblem + Title */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                style={{
                  background: 'var(--primary-soft)',
                  color: 'var(--text-accent)',
                }}
                aria-hidden="true"
              >
                {/* Minimal serene light-aura SVG emblem */}
                <svg className="w-[17px] h-[17px]" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 3.5C12.9 8.1 15.9 11.1 20.5 12C15.9 12.9 12.9 15.9 12 20.5C11.1 15.9 8.1 12.9 3.5 12C8.1 11.1 11.1 8.1 12 3.5Z"
                    fill="currentColor"
                    opacity="0.88"
                  />
                </svg>
              </span>
              <h2
                className="text-[16.5px] sm:text-[17.5px] font-extrabold tracking-tight leading-none"
                style={{ color: 'var(--text-primary)' }}
              >
                Ruang Hati
              </h2>
            </div>

            <span
              className="text-[10px] font-bold tracking-[0.12em] uppercase opacity-75"
              style={{ color: 'var(--text-accent)' }}
            >
              Refleksi
            </span>
          </div>

          {/* Description */}
          <p
            className="text-[12.5px] sm:text-[13px] font-medium leading-relaxed pr-1"
            style={{ color: 'var(--text-secondary)' }}
          >
            Bagaimana keadaan hatimu hari ini? Temukan rangkaian dzikir dan doa yang sesuai dengan kebutuhanmu.
          </p>

          {/* Subtle Editorial CTA Row */}
          <div className="flex items-center justify-between pt-0.5">
            <span
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-[12px] font-bold tracking-tight bg-gradient-blue-active text-white shadow-glow-blue transition-transform duration-200 group-hover:translate-x-0.5"
            >
              <span>Mulai perjalanan</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={2.4} />
            </span>
          </div>
        </div>
      </button>
    );
  }
);

RuangHatiHomeCard.displayName = 'RuangHatiHomeCard';
