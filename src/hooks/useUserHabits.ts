import { useCallback, useMemo } from 'react';
import { useLocalStorage } from './useLocalStorage';

export type HabitId =
  | 'puasa_senin_kamis'
  | 'dzikir_pagi_petang'
  | 'rutin_yasin'
  | 'rutin_waqiah'
  | 'amalan_malam'
  | 'dzikir_setelah_sholat';

export interface HabitDefinition {
  id: HabitId;
  title: string;
  question: string;
  shortDesc: string;
}

export const HABIT_DEFINITIONS: HabitDefinition[] = [
  {
    id: 'puasa_senin_kamis',
    title: 'Puasa Senin–Kamis',
    question: 'Sedang rutin puasa Senin & Kamis?',
    shortDesc: 'Tampilkan pengingat jadwal, sahur & waktu berbuka',
  },
  {
    id: 'dzikir_pagi_petang',
    title: 'Dzikir Pagi & Petang',
    question: 'Rutin dzikir pagi atau petang?',
    shortDesc: 'Pintasan cepat sesuai waktu pagi & sore',
  },
  {
    id: 'rutin_yasin',
    title: 'Surah Yasin',
    question: 'Sering membaca Surah Yasin?',
    shortDesc: 'Mudah dijangkau terutama saat malam Jumat',
  },
  {
    id: 'rutin_waqiah',
    title: "Surah Al-Waqi'ah",
    question: "Membaca Al-Waqi'ah harian?",
    shortDesc: 'Pintasan bacaan harian dari beranda',
  },
  {
    id: 'amalan_malam',
    title: 'Amalan Malam & Tahajud',
    question: 'Biasa mengamalkan ibadah malam?',
    shortDesc: 'Doa tidur, witir, hingga tahajud',
  },
  {
    id: 'dzikir_setelah_sholat',
    title: 'Dzikir Setelah Sholat',
    question: 'Biasa dzikir setelah sholat fardhu?',
    shortDesc: 'Akses cepat panduan dzikir selesai sholat',
  },
];

interface DailyHabitChecksStore {
  date: string;
  checked: HabitId[];
}

function getTodayKey(): string {
  return new Date().toLocaleDateString('en-CA');
}

export function useUserHabits() {
  const [selectedHabits, setSelectedHabits] = useLocalStorage<HabitId[]>(
    'ruangDzikir_userHabits',
    []
  );
  const [habitsConfigured, setHabitsConfigured] = useLocalStorage<boolean>(
    'ruangDzikir_habitsConfigured',
    false
  );
  const [checksStore, setChecksStore] = useLocalStorage<DailyHabitChecksStore>(
    'ruangDzikir_dailyHabitChecks',
    { date: getTodayKey(), checked: [] }
  );

  const todayKey = getTodayKey();

  const checkedToday: HabitId[] = useMemo(() => {
    if (!checksStore || checksStore.date !== todayKey) return [];
    return Array.isArray(checksStore.checked) ? checksStore.checked : [];
  }, [checksStore, todayKey]);

  const toggleHabit = useCallback(
    (id: HabitId) => {
      setSelectedHabits((prev) => {
        const list = Array.isArray(prev) ? prev : [];
        return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
      });
      setHabitsConfigured(true);
    },
    [setHabitsConfigured, setSelectedHabits]
  );

  const saveHabits = useCallback(
    (ids: HabitId[]) => {
      setSelectedHabits(ids);
      setHabitsConfigured(true);
    },
    [setHabitsConfigured, setSelectedHabits]
  );

  const toggleHabitCheck = useCallback(
    (id: HabitId) => {
      setChecksStore((prev) => {
        const base = prev && prev.date === todayKey && Array.isArray(prev.checked) ? prev.checked : [];
        const nextChecked = base.includes(id) ? base.filter((item) => item !== id) : [...base, id];
        return { date: todayKey, checked: nextChecked };
      });
    },
    [setChecksStore, todayKey]
  );

  const isHabitSelected = useCallback(
    (id: HabitId) => selectedHabits.includes(id),
    [selectedHabits]
  );

  const isHabitChecked = useCallback(
    (id: HabitId) => checkedToday.includes(id),
    [checkedToday]
  );

  return {
    selectedHabits,
    habitsConfigured,
    checkedToday,
    toggleHabit,
    saveHabits,
    toggleHabitCheck,
    isHabitSelected,
    isHabitChecked,
  };
}
