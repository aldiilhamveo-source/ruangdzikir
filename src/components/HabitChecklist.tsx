import React from 'react';
import {
  Check,
  UtensilsCrossed,
  Sun,
  BookMarked,
  Sparkles,
  MoonStar,
  ListChecks,
} from 'lucide-react';
import { HABIT_DEFINITIONS, HabitId } from '../hooks/useUserHabits';

interface HabitChecklistProps {
  selectedHabits: HabitId[];
  onToggle: (id: HabitId) => void;
  compact?: boolean;
}

export function getHabitIcon(id: HabitId, className = 'w-4 h-4') {
  switch (id) {
    case 'puasa_senin_kamis':
      return <UtensilsCrossed className={className} strokeWidth={1.9} />;
    case 'dzikir_pagi_petang':
      return <Sun className={className} strokeWidth={1.9} />;
    case 'rutin_yasin':
      return <BookMarked className={className} strokeWidth={1.9} />;
    case 'rutin_waqiah':
      return <Sparkles className={className} strokeWidth={1.9} />;
    case 'amalan_malam':
      return <MoonStar className={className} strokeWidth={1.9} />;
    case 'dzikir_setelah_sholat':
      return <ListChecks className={className} strokeWidth={1.9} />;
  }
}

export default function HabitChecklist({
  selectedHabits,
  onToggle,
  compact = false,
}: HabitChecklistProps) {
  return (
    <div className="flex flex-col gap-2 w-full">
      {HABIT_DEFINITIONS.map((habit) => {
        const active = selectedHabits.includes(habit.id);
        return (
          <button
            key={habit.id}
            type="button"
            onClick={() => onToggle(habit.id)}
            aria-pressed={active}
            className={`w-full flex items-center gap-3 text-left rounded-[18px] border transition-colors cursor-pointer active:scale-[0.985] ${
              compact ? 'px-3 py-2.5' : 'px-3.5 py-3'
            }`}
            style={
              active
                ? {
                    background: 'var(--primary-soft)',
                    borderColor: 'var(--glass-border-accent)',
                  }
                : {
                    background: 'var(--glass-bg-subtle)',
                    borderColor: 'var(--glass-border)',
                  }
            }
          >
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border"
              style={
                active
                  ? {
                      background: 'var(--glass-bg-elevated)',
                      borderColor: 'var(--glass-border-accent)',
                      color: 'var(--text-accent)',
                    }
                  : {
                      background: 'var(--glass-bg)',
                      borderColor: 'var(--glass-border)',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              {getHabitIcon(habit.id, 'w-[16px] h-[16px]')}
            </div>

            <div className="flex-1 min-w-0">
              <span
                className={`block font-bold leading-snug ${compact ? 'text-[12.5px]' : 'text-[13px]'}`}
                style={{ color: 'var(--text-primary)' }}
              >
                {compact ? habit.title : habit.question}
              </span>
              <span
                className="block text-[10.5px] leading-snug mt-0.5 truncate"
                style={{ color: 'var(--text-secondary)' }}
              >
                {habit.shortDesc}
              </span>
            </div>

            <div
              className="w-6.5 h-6.5 rounded-full flex items-center justify-center shrink-0 border-[1.5px] transition-all"
              style={
                active
                  ? {
                      background: 'var(--primary-gradient)',
                      borderColor: 'transparent',
                      color: '#ffffff',
                      boxShadow: '0 4px 12px var(--primary-shadow)',
                    }
                  : {
                      background: 'var(--primary-soft)',
                      borderColor: 'var(--glass-border-accent)',
                      color: 'var(--text-accent)',
                      boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.45)',
                    }
              }
            >
              <Check
                className="w-3.5 h-3.5"
                strokeWidth={active ? 3 : 2.3}
                style={{ opacity: active ? 1 : 0.48 }}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
}
