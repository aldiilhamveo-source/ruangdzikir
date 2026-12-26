export type QadhaPrayerKey = 'subuh' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya';

export type QadhaCounts = Record<QadhaPrayerKey, number>;

export interface QadhaState {
  isSetupDone: boolean;
  target: QadhaCounts;
  completed: QadhaCounts;
  todayDate: string;
  todayCount: QadhaCounts;
  streakDays: number;
  lastActiveDate: string | null;
}

export interface QadhaPrayerMeta {
  key: QadhaPrayerKey;
  label: string;
  shortLabel: string;
  rakaat: number;
  niatArabic: string;
  niatLatin: string;
  niatTranslation: string;
}

export interface QadhaGuideItem {
  id: string;
  title: string;
  content: string;
}

export interface QadhaQuote {
  text: string;
  source?: string;
}

export interface QadhaEstimateInput {
  years: number;
  months: number;
  includeFemaleDeduction: boolean;
  haidDaysPerMonth: number;
  nifasDays: number;
  bufferPercent: 0 | 5 | 10;
}

export interface QadhaEstimateResult {
  rawDays: number;
  deductionDays: number;
  baseDays: number;
  bufferDays: number;
  finalDays: number;
  totalPrayers: number;
}

export const QADHA_STORAGE_KEY = 'ruang_dzikir_qadha_v1';

export const QADHA_PRAYERS: QadhaPrayerMeta[] = [
  {
    key: 'subuh',
    label: 'Subuh',
    shortLabel: 'S',
    rakaat: 2,
    niatArabic: 'اُصَلِّي فَرْضَ الصُّبْحِ رَكْعَتَيْنِ قَضَاءً لِلَّهِ تَعَالَى',
    niatLatin: "Ushalli fardhash shubhi rak'ataini qada'an lillahi ta'ala",
    niatTranslation: 'Aku berniat shalat fardhu Subuh dua rakaat qadha karena Allah Ta\'ala.',
  },
  {
    key: 'dzuhur',
    label: 'Dzuhur',
    shortLabel: 'D',
    rakaat: 4,
    niatArabic: 'اُصَلِّي فَرْضَ الظُّهْرِ اَرْبَعَ رَكَعَاتٍ قَضَاءً لِلَّهِ تَعَالَى',
    niatLatin: "Ushalli fardhazh zhuhri arba'a raka'atin qada'an lillahi ta'ala",
    niatTranslation: 'Aku berniat shalat fardhu Dzuhur empat rakaat qadha karena Allah Ta\'ala.',
  },
  {
    key: 'ashar',
    label: 'Ashar',
    shortLabel: 'A',
    rakaat: 4,
    niatArabic: 'اُصَلِّي فَرْضَ الْعَصْرِ اَرْبَعَ رَكَعَاتٍ قَضَاءً لِلَّهِ تَعَالَى',
    niatLatin: "Ushalli fardhal 'ashri arba'a raka'atin qada'an lillahi ta'ala",
    niatTranslation: 'Aku berniat shalat fardhu Ashar empat rakaat qadha karena Allah Ta\'ala.',
  },
  {
    key: 'maghrib',
    label: 'Maghrib',
    shortLabel: 'M',
    rakaat: 3,
    niatArabic: 'اُصَلِّي فَرْضَ الْمَغْرِبِ ثَلاَثَ رَكَعَاتٍ قَضَاءً لِلَّهِ تَعَالَى',
    niatLatin: "Ushalli fardhal maghribi tsalatsa raka'atin qada'an lillahi ta'ala",
    niatTranslation: 'Aku berniat shalat fardhu Maghrib tiga rakaat qadha karena Allah Ta\'ala.',
  },
  {
    key: 'isya',
    label: 'Isya',
    shortLabel: 'I',
    rakaat: 4,
    niatArabic: 'اُصَلِّي فَرْضَ الْعِشَاءِ اَرْبَعَ رَكَعَاتٍ قَضَاءً لِلَّهِ تَعَالَى',
    niatLatin: "Ushalli fardhal 'isya'i arba'a raka'atin qada'an lillahi ta'ala",
    niatTranslation: 'Aku berniat shalat fardhu Isya empat rakaat qadha karena Allah Ta\'ala.',
  },
];

export const QADHA_GUIDE_ITEMS: QadhaGuideItem[] = [
  {
    id: 'cara-mencicil',
    title: 'Cara Praktis Mencicil',
    content:
      'Lakukan 1 shalat qadha setiap selesai shalat fardhu (misal selesai Dzuhur langsung qadha Dzuhur), atau cicil 1 paket lengkap (Subuh sampai Isya) di waktu luang yang paling nyaman.',
  },
  {
    id: 'waktu-pelaksanaan',
    title: 'Waktu Pelaksanaan',
    content:
      'Shalat qadha boleh dikerjakan kapan saja saat teringat dan memiliki waktu, termasuk di waktu yang biasanya dilarang untuk shalat sunnah seperti setelah Subuh atau setelah Ashar.',
  },
  {
    id: 'urutan',
    title: 'Urutan Pengerjaan',
    content:
      'Dianjurkan dikerjakan secara berurutan (Subuh → Dzuhur → Ashar → Maghrib → Isya) agar terasa lebih tertata, namun tetap sah jika disesuaikan dengan kemudahanmu.',
  },
  {
    id: 'tidak-wajib',
    title: 'Yang Tidak Wajib Diqadha',
    content:
      'Shalat yang ditinggalkan saat haid, nifas, sebelum usia baligh, atau saat hilang akal/pingsan dalam waktu lama tidak wajib diqadha.',
  },
];

export const QADHA_QUOTES: QadhaQuote[] = [
  {
    text: 'Barangsiapa keluar dari rumahnya dengan maksud berhijrah kepada Allah dan Rasul-Nya, kemudian kematian menimpanya, maka sungguh telah tetap pahalanya di sisi Allah.',
    source: 'QS. An-Nisa: 100',
  },
  {
    text: 'Yang terpenting bukan secepat apa lunasnya, tapi kamu sudah mulai berjalan hari ini.',
  },
  {
    text: 'Cicil satu demi satu di setiap selesai shalat fardhu, insyaAllah terasa ringan.',
  },
  {
    text: 'Allah tidak menilai kesempurnaan langkah kita, melainkan kesungguhan hati yang terus berusaha kembali.',
  },
  {
    text: 'Setiap satu rakaat yang kamu tunaikan hari ini adalah tanda bahwa hatimu masih sangat ingin dekat dengan-Nya.',
  },
];

export function createEmptyCounts(): QadhaCounts {
  return {
    subuh: 0,
    dzuhur: 0,
    ashar: 0,
    maghrib: 0,
    isya: 0,
  };
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getYesterdayDateKey(todayKey: string): string {
  const [y, m, d] = todayKey.split('-').map(Number);
  if (!y || !m || !d) {
    const fallback = new Date();
    fallback.setDate(fallback.getDate() - 1);
    return getLocalDateKey(fallback);
  }
  const prev = new Date(y, m - 1, d - 1);
  return getLocalDateKey(prev);
}

export function createDefaultQadhaState(): QadhaState {
  return {
    isSetupDone: false,
    target: createEmptyCounts(),
    completed: createEmptyCounts(),
    todayDate: getLocalDateKey(),
    todayCount: createEmptyCounts(),
    streakDays: 0,
    lastActiveDate: null,
  };
}

function sanitizeCount(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}

function sanitizeCounts(raw: unknown): QadhaCounts {
  if (!raw || typeof raw !== 'object') return createEmptyCounts();
  const record = raw as Record<string, unknown>;
  return {
    subuh: sanitizeCount(record.subuh),
    dzuhur: sanitizeCount(record.dzuhur),
    ashar: sanitizeCount(record.ashar),
    maghrib: sanitizeCount(record.maghrib),
    isya: sanitizeCount(record.isya),
  };
}

export function normalizeQadhaStateForToday(
  state: QadhaState,
  nowDate: Date = new Date()
): QadhaState {
  const today = getLocalDateKey(nowDate);
  const yesterday = getYesterdayDateKey(today);

  const isSameDay = state.todayDate === today;
  const isStreakAlive =
    state.lastActiveDate === today || state.lastActiveDate === yesterday;

  const nextTodayCount = isSameDay ? sanitizeCounts(state.todayCount) : createEmptyCounts();
  const nextStreak = isStreakAlive ? sanitizeCount(state.streakDays) : 0;

  if (isSameDay && nextStreak === state.streakDays) {
    return state;
  }

  return {
    ...state,
    todayDate: today,
    todayCount: nextTodayCount,
    streakDays: nextStreak,
  };
}

export function loadQadhaState(): QadhaState {
  if (typeof window === 'undefined') {
    return createDefaultQadhaState();
  }

  try {
    const raw = window.localStorage.getItem(QADHA_STORAGE_KEY);
    if (!raw) return createDefaultQadhaState();
    const parsed = JSON.parse(raw) as Partial<QadhaState>;
    const hydrated: QadhaState = {
      isSetupDone: Boolean(parsed.isSetupDone),
      target: sanitizeCounts(parsed.target),
      completed: sanitizeCounts(parsed.completed),
      todayDate: typeof parsed.todayDate === 'string' ? parsed.todayDate : getLocalDateKey(),
      todayCount: sanitizeCounts(parsed.todayCount),
      streakDays: sanitizeCount(parsed.streakDays),
      lastActiveDate: typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : null,
    };
    const normalized = normalizeQadhaStateForToday(hydrated);
    if (normalized !== hydrated) {
      saveQadhaState(normalized);
    }
    return normalized;
  } catch {
    return createDefaultQadhaState();
  }
}

export function saveQadhaState(state: QadhaState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(QADHA_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Fail gracefully if storage quota is full or unavailable
  }
}

export function clearQadhaState(): QadhaState {
  const fresh = createDefaultQadhaState();
  saveQadhaState(fresh);
  return fresh;
}

export function calculateQadhaEstimate(input: QadhaEstimateInput): QadhaEstimateResult {
  const years = Math.max(0, Math.floor(Number.isFinite(input.years) ? input.years : 0));
  const months = Math.max(0, Math.floor(Number.isFinite(input.months) ? input.months : 0));
  const haidDaysPerMonth = Math.max(
    0,
    Math.min(15, Number.isFinite(input.haidDaysPerMonth) ? input.haidDaysPerMonth : 0)
  );
  const nifasDays = Math.max(0, Math.floor(Number.isFinite(input.nifasDays) ? input.nifasDays : 0));

  const totalMonths = years * 12 + months;
  const rawDays = years * 365 + months * 30;
  const deductionDays = input.includeFemaleDeduction
    ? Math.round(totalMonths * haidDaysPerMonth + nifasDays)
    : 0;
  const baseDays = Math.max(0, rawDays - deductionDays);
  const finalDays = Math.ceil(baseDays * (1 + input.bufferPercent / 100));
  const bufferDays = Math.max(0, finalDays - baseDays);

  return {
    rawDays,
    deductionDays,
    baseDays,
    bufferDays,
    finalDays,
    totalPrayers: finalDays * 5,
  };
}

export function countTodayCompletedPrayers(todayCount: QadhaCounts): number {
  return QADHA_PRAYERS.reduce((acc, p) => acc + (todayCount[p.key] >= 1 ? 1 : 0), 0);
}

export function isTodayPackageComplete(todayCount: QadhaCounts): boolean {
  return countTodayCompletedPrayers(todayCount) === QADHA_PRAYERS.length;
}

export function getTotalCompleted(completed: QadhaCounts): number {
  return QADHA_PRAYERS.reduce((acc, p) => acc + completed[p.key], 0);
}

export function getTotalTarget(target: QadhaCounts): number {
  return QADHA_PRAYERS.reduce((acc, p) => acc + target[p.key], 0);
}

export function incrementQadhaPrayer(
  prevState: QadhaState,
  key: QadhaPrayerKey
): { state: QadhaState; justCompletedPackage: boolean } {
  const today = getLocalDateKey();
  const yesterday = getYesterdayDateKey(today);
  const base = normalizeQadhaStateForToday(prevState);

  const wasCompleteToday = isTodayPackageComplete(base.todayCount);
  const nextCompleted: QadhaCounts = {
    ...base.completed,
    [key]: base.completed[key] + 1,
  };
  const nextTodayCount: QadhaCounts = {
    ...base.todayCount,
    [key]: base.todayCount[key] + 1,
  };

  let nextStreak = base.streakDays;
  let nextLastActive = base.lastActiveDate;
  if (base.lastActiveDate !== today) {
    nextStreak = base.lastActiveDate === yesterday ? Math.max(1, base.streakDays + 1) : 1;
    nextLastActive = today;
  }

  const nextState: QadhaState = {
    ...base,
    todayDate: today,
    completed: nextCompleted,
    todayCount: nextTodayCount,
    streakDays: nextStreak,
    lastActiveDate: nextLastActive,
  };

  const isCompleteNow = isTodayPackageComplete(nextTodayCount);
  return {
    state: nextState,
    justCompletedPackage: !wasCompleteToday && isCompleteNow,
  };
}

export function decrementQadhaPrayer(prevState: QadhaState, key: QadhaPrayerKey): QadhaState {
  const base = normalizeQadhaStateForToday(prevState);
  if (base.completed[key] <= 0) return base;

  return {
    ...base,
    completed: {
      ...base.completed,
      [key]: Math.max(0, base.completed[key] - 1),
    },
    todayCount: {
      ...base.todayCount,
      [key]: Math.max(0, base.todayCount[key] - 1),
    },
  };
}

export function applyQadhaTargetSetup(
  prevState: QadhaState,
  newTarget: QadhaCounts
): QadhaState {
  const base = normalizeQadhaStateForToday(prevState);
  return {
    ...base,
    isSetupDone: true,
    target: sanitizeCounts(newTarget),
  };
}
