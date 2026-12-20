import React from 'react';
import { usePresence } from '../hooks/usePresence';

export const ActiveUsersBadge: React.FC = React.memo(() => {
  const { activeCount } = usePresence();

  return (
    <div
      id="active-users-indicator"
      className="inline-flex items-center mt-2.5 px-3 py-1.5 rounded-full glass-subtle select-none w-fit"
      style={{
        borderColor: 'var(--glass-border)',
      }}
    >
      <span
        className="inline-flex items-center gap-1 text-[11px] font-medium tracking-tight leading-none tabular-nums whitespace-nowrap"
        style={{ color: 'var(--text-secondary)' }}
      >
        {activeCount !== null ? (
          <>
            <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
              {activeCount}
            </span>
            <span>Pengguna Aktif</span>
          </>
        ) : (
          <span>Pengguna Aktif</span>
        )}
      </span>
    </div>
  );
});

ActiveUsersBadge.displayName = 'ActiveUsersBadge';
