export interface AmalanMalamState {
  date: string; // YYYY-MM-DD
  items: {
    sholatTaubat: boolean;
    bangunWudhu: boolean;
    tahajud: boolean;
    hajat: boolean;
    witir: boolean;
    qobliyahSubuh: boolean;
    sholatSubuh: boolean;
    ayat1000Dinar: boolean;
    surahWaqiah: boolean;
  };
  witirRakaat: 1 | 3;
}

export const AMALAN_MALAM_STORAGE_KEY = 'ruangDzikir_amalanMalamData';

export const TOTAL_AMALAN_ITEMS = 8; // 1 Taubat + 1 Bangun + 1 Tahajud + 1 Hajat + 1 Witir + 1 Qobliyah + 1 Subuh + 1 Dinar/Waqiah calculation

/**
 * Returns today's local date string formatted as YYYY-MM-DD
 */
export function getAmalanTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDefaultAmalanState(): AmalanMalamState {
  return {
    date: getAmalanTodayDateString(),
    items: {
      sholatTaubat: false,
      bangunWudhu: false,
      tahajud: false,
      hajat: false,
      witir: false,
      qobliyahSubuh: false,
      sholatSubuh: false,
      ayat1000Dinar: false,
      surahWaqiah: false,
    },
    witirRakaat: 3,
  };
}

/**
 * Calculates how many of the 8 routines are checked completed.
 * Items mapped:
 * 1. Sholat Taubat
 * 2. Bangun dan berwudhu
 * 3. Tahajud
 * 4. Hajat
 * 5. Witir
 * 6. Qobliyah Subuh
 * 7. Sholat Subuh
 * 8. Ayat 1000 Dinar / Surah Al-Waqi'ah (ayat1000Dinar & surahWaqiah)
 */
export function countCompletedAmalan(state: AmalanMalamState): number {
  let count = 0;
  if (state.items.sholatTaubat) count++;
  if (state.items.bangunWudhu) count++;
  if (state.items.tahajud) count++;
  if (state.items.hajat) count++;
  if (state.items.witir) count++;
  if (state.items.qobliyahSubuh) count++;
  if (state.items.sholatSubuh) count++;
  // Both or either of subuh recitations contribute or each:
  // Since 8 items are specified:
  // 1: Sholat Taubat
  // 2: Bangun & berwudhu
  // 3: Tahajud
  // 4: Hajat
  // 5: Witir
  // 6: Qobliyah Subuh
  // 7: Sholat Subuh
  // 8: Ayat 1000 Dinar & Al-Waqi'ah combined or 8 total checklist tasks.
  // If Ayat 1000 Dinar or Al-Waqi'ah: let's track 8 individual checklist slots.
  // With 8 items: 1(Taubat) + 2(Bangun) + 3(Tahajud) + 4(Hajat) + 5(Witir) + 6(Qobliyah) + 7(Subuh) + 8(Ayat 1000 Dinar & Waqiah)
  const dzikirSubuhDone = state.items.ayat1000Dinar && state.items.surahWaqiah;
  const dzikirSubuhHalf = state.items.ayat1000Dinar || state.items.surahWaqiah;
  if (dzikirSubuhDone) {
    count++;
  } else if (dzikirSubuhHalf) {
    // If one is checked, count if user prefers 8 items total
    count += 0.5;
  }
  return Math.floor(count);
}

/**
 * Alternative standard count: each checklist item is tracked.
 * Let's calculate total finished tasks out of 8 core targets.
 */
export function getAmalanProgress(state: AmalanMalamState): { completedCount: number; total: number; isAllDone: boolean } {
  let count = 0;
  if (state.items.sholatTaubat) count++;
  if (state.items.bangunWudhu) count++;
  if (state.items.tahajud) count++;
  if (state.items.hajat) count++;
  if (state.items.witir) count++;
  if (state.items.qobliyahSubuh) count++;
  if (state.items.sholatSubuh) count++;
  if (state.items.ayat1000Dinar || state.items.surahWaqiah) {
    if (state.items.ayat1000Dinar && state.items.surahWaqiah) {
      count++;
    } else {
      count += 1; // User completed at least one morning dzikir recitation
    }
  }

  const completedCount = Math.min(8, Math.max(0, count));
  return {
    completedCount,
    total: 8,
    isAllDone: completedCount >= 8 && state.items.ayat1000Dinar && state.items.surahWaqiah,
  };
}

export function getStoredAmalanMalam(): AmalanMalamState {
  const today = getAmalanTodayDateString();
  try {
    const raw = localStorage.getItem(AMALAN_MALAM_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.date === today && parsed.items) {
        return {
          date: today,
          items: {
            sholatTaubat: Boolean(parsed.items.sholatTaubat),
            bangunWudhu: Boolean(parsed.items.bangunWudhu),
            tahajud: Boolean(parsed.items.tahajud),
            hajat: Boolean(parsed.items.hajat),
            witir: Boolean(parsed.items.witir),
            qobliyahSubuh: Boolean(parsed.items.qobliyahSubuh),
            sholatSubuh: Boolean(parsed.items.sholatSubuh),
            ayat1000Dinar: Boolean(parsed.items.ayat1000Dinar),
            surahWaqiah: Boolean(parsed.items.surahWaqiah),
          },
          witirRakaat: parsed.witirRakaat === 1 ? 1 : 3,
        };
      }
    }
  } catch (e) {
    console.warn('[AmalanMalam] Error reading storage:', e);
  }

  // If date changed or new, initialize clean state
  const fresh = getDefaultAmalanState();
  saveStoredAmalanMalam(fresh);
  return fresh;
}

export function saveStoredAmalanMalam(data: AmalanMalamState): void {
  try {
    localStorage.setItem(AMALAN_MALAM_STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn('[AmalanMalam] Error saving storage:', e);
  }
}
