export interface DailyReminderData {
  date: string; // Format: "YYYY-MM-DD"
  count: number; // 0 - 9
  completed: boolean;
}

export const DAILY_DZIKIR_TARGET = 9;
export const DAILY_REMINDER_STORAGE_KEY = 'ruangDzikir_dailyReminderData';
export const RIZQ_REMINDER_ENABLED_STORAGE_KEY = 'ruangDzikir_rizqReminderEnabled';
export const NIGHT_REMINDER_ENABLED_STORAGE_KEY = 'ruangDzikir_nightReminderEnabled';

/**
 * Checks whether the daily Doa Rezeki (Inna Fatahna) popup is enabled (default: true)
 */
export function isRizqReminderEnabled(): boolean {
  try {
    const raw = localStorage.getItem(RIZQ_REMINDER_ENABLED_STORAGE_KEY);
    return raw === null ? true : raw === 'true' || raw === '1';
  } catch (error) {
    return true;
  }
}

/**
 * Persists Doa Rezeki popup enabled state
 */
export function setRizqReminderEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(RIZQ_REMINDER_ENABLED_STORAGE_KEY, String(enabled));
  } catch (error) {
    console.warn('[DailyReminder] Error saving rizq reminder setting:', error);
  }
}

/**
 * Checks whether the night Al-Baqarah 21.00 popup is enabled (default: true)
 */
export function isNightReminderEnabled(): boolean {
  try {
    const raw = localStorage.getItem(NIGHT_REMINDER_ENABLED_STORAGE_KEY);
    return raw === null ? true : raw === 'true' || raw === '1';
  } catch (error) {
    return true;
  }
}

/**
 * Persists night reminder popup enabled state
 */
export function setNightReminderEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(NIGHT_REMINDER_ENABLED_STORAGE_KEY, String(enabled));
  } catch (error) {
    console.warn('[DailyReminder] Error saving night reminder setting:', error);
  }
}

/**
 * Returns today's local date in YYYY-MM-DD format
 */
export function getLocalTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Retrieves daily reminder progress from localStorage.
 * Automatically resets count to 0 if the date has changed.
 */
export function getDailyReminderData(): DailyReminderData {
  const today = getLocalTodayDateString();
  try {
    const raw = localStorage.getItem(DAILY_REMINDER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.date === today) {
        const count = typeof parsed.count === 'number' ? Math.min(DAILY_DZIKIR_TARGET, Math.max(0, parsed.count)) : 0;
        const completed = Boolean(parsed.completed || count >= DAILY_DZIKIR_TARGET);
        return {
          date: today,
          count,
          completed
        };
      }
    }
  } catch (error) {
    console.warn('[DailyReminder] Error reading progress from storage:', error);
  }

  // If missing or date differs (new day), initialize fresh session
  const fresh: DailyReminderData = {
    date: today,
    count: 0,
    completed: false
  };
  saveDailyReminderData(fresh);
  return fresh;
}

/**
 * Persists daily reminder progress to localStorage.
 */
export function saveDailyReminderData(data: DailyReminderData): void {
  try {
    localStorage.setItem(DAILY_REMINDER_STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.warn('[DailyReminder] Error saving progress to storage:', error);
  }
}
