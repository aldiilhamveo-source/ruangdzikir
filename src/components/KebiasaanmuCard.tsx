import React from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { PrayerTimesDict } from '../utils/prayer';
import { HabitId, HABIT_DEFINITIONS } from '../hooks/useUserHabits';
import { getHabitIcon } from './HabitChecklist';

interface KebiasaanmuCardProps {
  selectedHabits: HabitId[];
  checkedToday: HabitId[];
  onToggleCheck: (id: HabitId) => void;
  onOpenSettings: () => void;
  navigateTo: (tab: string, hajatCat?: string | null) => void;
  computedPrayers: PrayerTimesDict;
  nowTime: Date;
}

function formatClock(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function getFastingContext(nowTime: Date, computedPrayers: PrayerTimesDict) {
  const day = nowTime.getDay(); // 0=Min, 1=Sen, 2=Sel, 3=Rab, 4=Kam, 5=Jum, 6=Sab
  const hour = nowTime.getHours();
  const subuhStr = formatClock(computedPrayers.subuh);
  const maghribStr = formatClock(computedPrayers.maghrib);

  if (day === 1 || day === 4) {
    const dayLabel = day === 1 ? 'Senin' : 'Kamis';
    const currentMins = nowTime.getHours() * 60 + nowTime.getMinutes();
    const maghribMins = computedPrayers.maghrib.getHours() * 60 + computedPrayers.maghrib.getMinutes();
    const subuhMins = computedPrayers.subuh.getHours() * 60 + computedPrayers.subuh.getMinutes();

    if (currentMins < subuhMins) {
      return {
        badge: `Hari Ini · ${dayLabel}`,
        subtitle: `Waktu sahur hingga Subuh ${subuhStr} · Buka ${maghribStr}`,
        highlight: true,
      };
    }
    if (currentMins < maghribMins) {
      return {
        badge: `Hari Ini · ${dayLabel}`,
        subtitle: `Semangat berpuasa · Berbuka ${maghribStr}`,
        highlight: true,
      };
    }
    return {
      badge: `Selesai · ${dayLabel}`,
      subtitle: `Alhamdulillah, waktu berbuka telah masuk (${maghribStr})`,
      highlight: true,
    };
  }

  if ((day === 0 || day === 3) && hour >= 15) {
    const tomorrowLabel = day === 0 ? 'Senin' : 'Kamis';
    return {
      badge: `Besok · ${tomorrowLabel}`,
      subtitle: `Siap-siap niat & sahur sebelum Subuh ${subuhStr}`,
      highlight: true,
    };
  }

  const nextDayLabel = day === 0 || day === 5 || day === 6 ? 'Senin' : 'Kamis';
  return {
    badge: `Jadwal ${nextDayLabel}`,
    subtitle: `Subuh ${subuhStr} · Buka ${maghribStr}`,
    highlight: false,
  };
}

export default function KebiasaanmuCard({
  selectedHabits,
  checkedToday,
  onToggleCheck,
  onOpenSettings,
  navigateTo,
  computedPrayers,
  nowTime,
}: KebiasaanmuCardProps) {
  if (!selectedHabits || selectedHabits.length === 0) return null;

  const day = nowTime.getDay();
  const hour = nowTime.getHours();
  const activeHabits = HABIT_DEFINITIONS.filter((h) => selectedHabits.includes(h.id));
  const completedCount = activeHabits.filter((h) => checkedToday.includes(h.id)).length;
  const fastingCtx = getFastingContext(nowTime, computedPrayers);

  const getHabitAction = (id: HabitId): { subtitle: string; onOpen?: () => void } => {
    switch (id) {
      case 'puasa_senin_kamis':
        return { subtitle: fastingCtx.subtitle };
      case 'dzikir_pagi_petang': {
        const isPetang = hour >= 14;
        return {
          subtitle: isPetang ? 'Waktunya dzikir petang' : 'Awali dengan dzikir pagi',
          onOpen: () => navigateTo('dzikir', isPetang ? 'petang' : 'pagi'),
        };
      }
      case 'rutin_yasin': {
        const isMalamJumat = (day === 4 && hour >= 17) || day === 5;
        return {
          subtitle: isMalamJumat ? 'Pas dibaca malam / hari Jumat' : 'Buka bacaan Surah Yasin',
          onOpen: () => navigateTo('yasin'),
        };
      }
      case 'rutin_waqiah':
        return {
          subtitle: 'Buka bacaan Surah Al-Waqi\'ah',
          onOpen: () => navigateTo('waqiah'),
        };
      case 'amalan_malam':
        return {
          subtitle: hour >= 19 || hour < 5 ? 'Cocok diamalkan malam ini' : 'Panduan sebelum tidur & tahajud',
          onOpen: () => navigateTo('amalan-malam'),
        };
      case 'dzikir_setelah_sholat':
        return {
          subtitle: 'Panduan dzikir selesai sholat fardhu',
          onOpen: () => navigateTo('setelah-sholat'),
        };
    }
  };

  return (
    <div className="w-full glass-card rounded-[24px] p-4 flex flex-col gap-3 text-left">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex flex-col min-w-0">
          <span className="text-[13.5px] font-extrabold tracking-tight truncate" style={{ color: 'var(--text-primary)' }}>
            Untuk Kebiasaanmu
          </span>
          <span className="text-[10.5px] font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {completedCount}/{activeHabits.length} ditandai hari ini
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="text-[11px] font-bold px-2.5 py-1 rounded-full border cursor-pointer active:scale-95 transition-transform shrink-0"
          style={{
            background: 'var(--glass-bg-subtle)',
            borderColor: 'var(--glass-border)',
            color: 'var(--text-accent)',
          }}
        >
          Atur
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {activeHabits.map((habit) => {
          const checked = checkedToday.includes(habit.id);
          const action = getHabitAction(habit.id);
          const isFastingHighlight = habit.id === 'puasa_senin_kamis' && fastingCtx.highlight;

          return (
            <div
              key={habit.id}
              className="flex items-center gap-2.5 p-2.5 rounded-[16px] border transition-colors"
              style={
                checked || isFastingHighlight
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
              <button
                type="button"
                onClick={() => onToggleCheck(habit.id)}
                aria-label={checked ? `Batalkan tanda ${habit.title}` : `Tandai selesai ${habit.title}`}
                aria-pressed={checked}
                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 border-[1.5px] cursor-pointer active:scale-90 transition-all"
                style={
                  checked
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
                  strokeWidth={checked ? 3 : 2.3}
                  style={{ opacity: checked ? 1 : 0.48 }}
                />
              </button>

              <div
                onClick={action.onOpen}
                className={`flex-1 min-w-0 flex items-center gap-2.5 ${action.onOpen ? 'cursor-pointer' : ''}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`text-[12.5px] font-bold leading-tight ${checked ? 'line-through opacity-75' : ''}`}
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {habit.title}
                    </span>
                    {habit.id === 'puasa_senin_kamis' && (
                      <span
                        className="text-[9.5px] font-bold px-1.5 py-0.5 rounded-full leading-none"
                        style={{
                          background: isFastingHighlight ? 'var(--glass-bg-elevated)' : 'var(--glass-bg)',
                          color: 'var(--text-accent)',
                        }}
                      >
                        {fastingCtx.badge}
                      </span>
                    )}
                  </div>
                  <p
                    className="text-[10.5px] leading-snug mt-0.5 truncate"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {action.subtitle}
                  </p>
                </div>

                {action.onOpen ? (
                  <ChevronRight className="w-4 h-4 shrink-0 opacity-70" style={{ color: 'var(--text-accent)' }} strokeWidth={2.2} />
                ) : (
                  <span className="shrink-0 opacity-65" style={{ color: 'var(--text-accent)' }}>
                    {getHabitIcon(habit.id, 'w-4 h-4')}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
