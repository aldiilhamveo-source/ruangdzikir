import React, { useId } from 'react';
import { motion } from 'motion/react';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  subtle?: boolean;
  interactive?: boolean;
  radius?: string;
  children: React.ReactNode;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  elevated = false,
  subtle = false,
  interactive = false,
  radius,
  className = '',
  style,
  children,
  ...rest
}) => {
  const baseClass = elevated ? 'glass-panel' : subtle ? 'glass-subtle' : 'glass-card';
  return (
    <div
      className={`${baseClass} ${radius ? '' : 'rounded-[24px]'} ${
        interactive ? 'cursor-pointer active:scale-[0.985] transition-transform duration-150' : ''
      } ${className}`}
      style={radius ? { borderRadius: radius, ...style } : style}
      {...rest}
    >
      {children}
    </div>
  );
};

interface GlassIconBadgeProps {
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  accent?: boolean;
  className?: string;
}

export const GlassIconBadge: React.FC<GlassIconBadgeProps> = ({
  children,
  size = 'md',
  accent = false,
  className = '',
}) => {
  const dims =
    size === 'sm'
      ? 'w-9 h-9 rounded-[14px]'
      : size === 'lg'
      ? 'w-12 h-12 rounded-[18px]'
      : 'w-10 h-10 rounded-[15px]';

  return (
    <div
      className={`${dims} flex items-center justify-center shrink-0 border transition-colors ${className}`}
      style={{
        background: accent ? 'var(--primary-gradient)' : 'var(--primary-soft)',
        borderColor: accent ? 'rgba(255,255,255,0.4)' : 'var(--glass-border-accent)',
        color: accent ? '#FFFFFF' : 'var(--text-accent)',
        boxShadow: accent ? '0 8px 18px var(--primary-glow)' : 'var(--glass-inset)',
      }}
    >
      {children}
    </div>
  );
};

interface GlassSegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface GlassSegmentedControlProps<T extends string> {
  options: GlassSegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function GlassSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  size = 'md',
  className = '',
}: GlassSegmentedControlProps<T>) {
  const autoId = useId();
  const resolvedLayoutId = layoutId || autoId;
  const padClass = size === 'sm' ? 'py-1.5 px-2.5 text-[11px]' : 'py-2 px-3 text-xs';

  return (
    <div
      className={`relative flex items-center p-1 rounded-full border glass-subtle select-none ${className}`}
      style={{ borderColor: 'var(--glass-border)' }}
    >
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={`relative flex-1 ${padClass} rounded-full font-bold tracking-wide text-center z-10 cursor-pointer transition-colors duration-150 whitespace-nowrap`}
            style={{ color: isActive ? '#FFFFFF' : 'var(--text-secondary)' }}
          >
            {isActive && (
              <motion.div
                layoutId={resolvedLayoutId}
                className="absolute inset-0 rounded-full"
                style={{
                  background: 'var(--primary-gradient)',
                  boxShadow: '0 4px 14px var(--primary-glow)',
                }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
              />
            )}
            <span className="relative z-10">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

interface GlassToggleProps {
  checked: boolean;
  onChange: () => void;
  ariaLabel?: string;
}

export const GlassToggle: React.FC<GlassToggleProps> = ({ checked, onChange, ariaLabel }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={onChange}
    className="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border p-0.5 transition-all duration-150"
    style={{
      background: checked ? 'var(--primary-gradient)' : 'var(--glass-bg-subtle)',
      borderColor: checked ? 'rgba(255,255,255,0.45)' : 'var(--glass-border)',
      boxShadow: checked ? '0 4px 12px var(--primary-glow)' : 'var(--glass-inset)',
    }}
  >
    <span
      className={`pointer-events-none inline-block h-5.5 w-5.5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
        checked ? 'translate-x-5' : 'translate-x-0'
      }`}
    />
  </button>
);
