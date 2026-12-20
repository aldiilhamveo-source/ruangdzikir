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

function getMins(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

function getFastingContext(nowTime: Date, computedPrayers: PrayerTimesDict) {
  const day = nowTime.getDay(); // 0=Min, 1=Sen, 2=Sel, 3=Rab, 4=Kam, 5=Jum, 6=Sab
  const hour = nowTime.getHours();
  const subuhStr = formatClock(computedPrayers.subuh);
  const maghribStr = formatClock(computedPrayers.maghrib);

  if (day === 1 || day === 4) {
    const dayLabel = day === 1 ? 'Senin' : 'Kamis';
    const currentMins = getMins(nowTime);
    const maghribMins = getMins(computedPrayers.maghrib);
    const subuhMins = getMins(computedPrayers.subuh);

    if (currentMins < subuhMins) {
      return {
        isActiveNow: true,
        badge: `Hari Ini · ${dayLabel}`,
        subtitle: `Sahur s/d ${subuhStr} · Buka ${maghribStr}`,
        highlight: true,
      };
    }
    if (currentMins < maghribMins) {
      return {
        isActiveNow: true,
        badge: `Hari Ini · ${dayLabel}`,
        subtitle: `Berbuka pukul ${maghribStr}`,
        highlight: true,
      };
    }
    return {
      isActiveNow: true,
      badge: `Selesai · ${dayLabel}`,
      subtitle: `Waktu berbuka masuk (${maghribStr})`,
      highlight: true,
    };
  }

  if ((day === 0 || day === 3) && hour >= 15) {
    const tomorrowLabel = day === 0 ? 'Senin' : 'Kamis';
    return {
      isActiveNow: true,
      badge: `Besok · ${tomorrowLabel}`,
      subtitle: `Sahur sebelum Subuh ${subuhStr}`,
      highlight: true,
    };
  }

  return {
    isActiveNow: false,
    badge: '',
    subtitle: '',
    highlight: false,
  };
}

function isHabitDueNow(
  id: HabitId,
  nowTime: Date,
  computedPrayers: PrayerTimesDict,
  fastingActive: boolean
): boolean {
  const day = nowTime.getDay();
  const hour = nowTime.getHours();
  const currentMins = getMins(nowTime);
  const subuhMins = getMins(computedPrayers.subuh);
  const dzuhurMins = getMins(computedPrayers.dzuhur);
  const asharMins = getMins(computedPrayers.ashar);
  const isyaMins = getMins(computedPrayers.isya);

  switch (id) {
    case 'puasa_senin_kamis':
      // Muncul Minggu/Rabu mulai jam 15:00 (persiapan besok) & sepanjang hari Senin/Kamis
      return fastingActive;
    case 'rutin_yasin':
      // Muncul khusus Kamis sore/malam (Malam Jumat) hingga Jumat sore sebelum Maghrib
      return (day === 4 && hour >= 15) || (day === 5 && hour < 18);
    case 'dzikir_pagi_petang': {
      // Muncul saat waktu pagi (Subuh–Dzuhur) atau petang (Ashar–Isya)
      const isPagiWindow = currentMins >= subuhMins && currentMins < dzuhurMins;
      const isPetangWindow = currentMins >= asharMins && currentMins < isyaMins;
      return isPagiWindow || isPetangWindow;
    }
    case 'amalan_malam':
      // Muncul malam hari mulai Isya hingga sebelum Subuh
      return currentMins >= isyaMins || currentMins < subuhMins;
    case 'rutin_waqiah':
      // Bacaan harian
      return true;
    case 'dzikir_setelah_sholat':
      // Muncul sepanjang hari mulai waktu Subuh
      return currentMins >= subuhMins;
  }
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
  const currentMins = getMins(nowTime);
  const asharMins = getMins(computedPrayers.ashar);
  const fastingCtx = getFastingContext(nowTime, computedPrayers);

  const visibleHabits = HABIT_DEFINITIONS.filter(
    (h) => selectedHabits.includes(h.id) && isHabitDueNow(h.id, nowTime, computedPrayers, fastingCtx.isActiveNow)
  );

  if (visibleHabits.length === 0) return null;

  const completedCount = visibleHabits.filter((h) => checkedToday.includes(h.id)).length;

  const getHabitDisplay = (id: HabitId, defaultTitle: string): { title: string; subtitle: string; onOpen?: () => void } => {
    switch (id) {
      case 'puasa_senin_kamis':
        return { title: defaultTitle, subtitle: fastingCtx.subtitle };
      case 'dzikir_pagi_petang': {
        const isPetang = currentMins >= asharMins;
        return {
          title: isPetang ? 'Dzikir Petang' : 'Dzikir Pagi',
          subtitle: isPetang ? 'Waktunya dzikir petang' : 'Waktunya dzikir pagi',
          onOpen: () => navigateTo('dzikir', isPetang ? 'petang' : 'pagi'),
        };
      }
      case 'rutin_yasin':
        return {
          title: defaultTitle,
          subtitle: day === 4 ? 'Malam Jumat · Baca Yasin' : 'Hari Jumat · Baca Yasin',
          onOpen: () => navigateTo('yasin'),
        };
      case 'rutin_waqiah':
        return {
          title: defaultTitle,
          subtitle: hour < 11 ? 'Bacaan pagi hari ini' : hour >= 18 ? 'Bacaan malam hari ini' : 'Bacaan harian hari ini',
          onOpen: () => navigateTo('waqiah'),
        };
      case 'amalan_malam':
        return {
          title: hour < 5 ? 'Tahajud & Witir' : 'Amalan Malam',
          subtitle: hour < 5 ? 'Waktunya sholat malam' : 'Doa sebelum tidur & witir',
          onOpen: () => navigateTo('amalan-malam'),
        };
      case 'dzikir_setelah_sholat':
        return {
          title: defaultTitle,
          subtitle: 'Panduan dzikir usai sholat',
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
            {completedCount}/{visibleHabits.length} selesai · Sesuai waktu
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
        {visibleHabits.map((habit) => {
          const checked = checkedToday.includes(habit.id);
          const display = getHabitDisplay(habit.id, habit.title);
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
                aria-label={checked ? `Batalkan tanda ${display.title}` : `Tandai selesai ${display.title}`}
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
                onClick={display.onOpen}
                className={`flex-1 min-w-0 flex items-center gap-2.5 ${display.onOpen ? 'cursor-pointer' : ''}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`text-[12.5px] font-bold leading-tight ${checked ? 'line-through opacity-75' : ''}`}
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {display.title}
                    </span>
                    {habit.id === 'puasa_senin_kamis' && fastingCtx.badge && (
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
                    className="text-[10.5px] leading-snug mt-0.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {display.subtitle}
                  </p>
                </div>

                {display.onOpen ? (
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
