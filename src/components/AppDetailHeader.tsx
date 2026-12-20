import React from 'react';

interface AppDetailHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightAction?: React.ReactNode;
}

export default function AppDetailHeader({
  title,
  subtitle,
  onBack,
  rightAction,
}: AppDetailHeaderProps) {
  return (
    <header className="app-detail-header w-full shrink-0 select-none">
      <div className="app-detail-header-inner w-full max-w-5xl mx-auto flex items-center justify-between px-3.5 md:px-6 h-[56px] relative gap-2">
        {/* Left Action (Frosted Glass Back Button) */}
        <div className="flex items-center justify-start shrink-0 min-w-[38px] z-10">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="back-button w-9.5 h-9.5 rounded-full flex items-center justify-center glass-subtle cursor-pointer transition-transform active:scale-95 shrink-0"
              style={{
                color: 'var(--text-primary)',
                borderColor: 'var(--glass-border)',
              }}
              aria-label="Kembali"
            >
              <svg
                className="w-5 h-5 stroke-current"
                fill="none"
                strokeWidth="2.4"
                viewBox="0 0 24 24"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          ) : (
            <div className="w-9.5 h-9.5" />
          )}
        </div>

        {/* Center Title & Subtitle */}
        <div className="flex-1 min-w-0 flex flex-col items-center justify-center text-center overflow-hidden px-1">
          <span
            className="font-extrabold text-[14.5px] sm:text-[15.5px] tracking-tight leading-snug truncate max-w-full"
            style={{ color: 'var(--text-primary)' }}
          >
            {title}
          </span>
          {subtitle && (
            <span
              className="text-[10px] font-bold mt-0.5 tracking-wider uppercase truncate max-w-full"
              style={{ color: 'var(--text-accent)' }}
            >
              {subtitle}
            </span>
          )}
        </div>

        {/* Right Action */}
        <div className="header-action-right flex items-center justify-end shrink-0 min-w-[38px] z-10">
          {rightAction || <div className="w-9.5 h-9.5" />}
        </div>
      </div>
    </header>
  );
}
