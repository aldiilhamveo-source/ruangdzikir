import React from 'react';
import { Users } from 'lucide-react';
import { usePresence } from '../hooks/usePresence';

export const ActiveUsersBadge: React.FC = React.memo(() => {
  const { activeCount } = usePresence();

  return (
    <div
      id="active-users-indicator"
      className="inline-flex items-center gap-2 mt-2.5 px-3 py-1.5 rounded-full glass-subtle select-none w-fit"
      style={{
        borderColor: 'var(--glass-border)',
      }}
    >
      <Users
        className="w-3.5 h-3.5 shrink-0"
        strokeWidth={2.1}
        style={{ color: 'var(--text-accent)' }}
        aria-hidden="true"
      />
      <span
        className="text-[11px] font-medium tracking-tight leading-none tabular-nums whitespace-nowrap"
        style={{ color: 'var(--text-secondary)' }}
      >
        {activeCount !== null ? (
          <>
            <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
              {activeCount}
            </span>{' '}
            Pengguna Aktif
          </>
        ) : (
          <span>Pengguna Aktif</span>
        )}
      </span>
    </div>
  );
});

ActiveUsersBadge.displayName = 'ActiveUsersBadge';
