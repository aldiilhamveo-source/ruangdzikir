import React from 'react';
import { Check, Flame, Sun, Sunset, MoonStar } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { GlassCard } from './ui/GlassUI';

type SlotKey = 'pagi' | 'petang' | 'malam';

interface TrackerState {
  days: Record<string, Record<SlotKey, boolean>>;
}

function getTodayKey(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function computeStreak(days: Record<string, Record<SlotKey, boolean>>): number {
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const key = getTodayKey(-i);
    const entry = days[key];
    const hasAny = entry && (entry.pagi || entry.petang || entry.malam);
    if (hasAny) {
      streak += 1;
    } else if (i === 0) {
      // Allow today to still be in progress without breaking yesterday's streak
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export const DailyStreakCard: React.FC<{
  onOpenSlot?: (slot: SlotKey) => void;
}> = ({ onOpenSlot }) => {
  const [tracker, setTracker] = useLocalStorage<TrackerState>('ruangDzikir_dailyTracker', {
    days: {},
  });

  const todayKey = getTodayKey(0);
  const todayState: Record<SlotKey, boolean> = tracker.days[todayKey] ?? {
    pagi: false,
    petang: false,
    malam: false,
  };

  const completedCount = (todayState.pagi ? 1 : 0) + (todayState.petang ? 1 : 0) + (todayState.malam ? 1 : 0);
  const streak = computeStreak(tracker.days);

  const toggleSlot = (slot: SlotKey) => {
    setTracker((prev) => {
      const currentDay = prev.days[todayKey] ?? { pagi: false, petang: false, malam: false };
      return {
        days: {
          ...prev.days,
          [todayKey]: {
            ...currentDay,
            [slot]: !currentDay[slot],
          },
        },
      };
    });
  };

  const slots: Array<{ key: SlotKey; label: string; icon: React.ReactNode }> = [
    { key: 'pagi', label: 'Pagi', icon: <Sun className="w-3.5 h-3.5" strokeWidth={2} /> },
    { key: 'petang', label: 'Petang', icon: <Sunset className="w-3.5 h-3.5" strokeWidth={2} /> },
    { key: 'malam', label: 'Malam', icon: <MoonStar className="w-3.5 h-3.5" strokeWidth={2} /> },
  ];

  return (
    <GlassCard radius="22px" className="p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-col text-left min-w-0">
          <span className="text-[12.5px] font-extrabold leading-tight" style={{ color: 'var(--text-primary)' }}>
            Konsistensi Dzikir Hari Ini
          </span>
          <span className="text-[10.5px] font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {completedCount === 3
              ? 'MasyaAllah, semua amalan hari ini selesai.'
              : `${completedCount} dari 3 waktu selesai — ketuk untuk menandai`}
          </span>
        </div>

        <div
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full shrink-0"
          style={{
            background: streak > 0 ? 'var(--primary-soft)' : 'var(--glass-bg-subtle)',
            color: streak > 0 ? 'var(--text-accent)' : 'var(--text-muted)',
          }}
        >
          <Flame className="w-3.5 h-3.5" strokeWidth={2.2} />
          <span className="text-[11px] font-extrabold tabular-nums">{streak} hari</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {slots.map((slot) => {
          const done = todayState[slot.key];
          return (
            <button
              key={slot.key}
              type="button"
              onClick={() => toggleSlot(slot.key)}
              onContextMenu={(e) => {
                if (onOpenSlot) {
                  e.preventDefault();
                  onOpenSlot(slot.key);
                }
              }}
              className={`py-2.5 px-2 rounded-[16px] flex items-center justify-center gap-1.5 text-[11.5px] font-bold transition-all active:scale-95 cursor-pointer border ${
                done ? 'bg-gradient-blue-active text-white shadow-glow-blue border-transparent' : 'glass-subtle'
              }`}
              style={done ? undefined : { color: 'var(--text-secondary)', borderColor: 'var(--glass-border)' }}
              aria-pressed={done}
            >
              {done ? <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.8} /> : slot.icon}
              <span>{slot.label}</span>
            </button>
          );
        })}
      </div>
    </GlassCard>
  );
};
