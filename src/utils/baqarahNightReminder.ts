export interface BaqarahReminderData {
  date: string; // Format: "YYYY-MM-DD"
  count: number; // 0 - 1
  completed: boolean;
}

export const BAQARAH_NIGHT_STORAGE_KEY = 'ruangDzikir_baqarahNightReminderData';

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
 * Checks if current local time is 21:00 (9:00 PM) or later
 */
export function isBaqarahNightTime(): boolean {
  const now = new Date();
  return now.getHours() >= 21;
}

/**
 * Retrieves Baqarah night reminder progress from localStorage.
 * Automatically resets count to 0 if the local date has changed.
 */
export function getBaqarahReminderData(): BaqarahReminderData {
  const today = getLocalTodayDateString();
  try {
    const raw = localStorage.getItem(BAQARAH_NIGHT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.date === today) {
        const count = typeof parsed.count === 'number' ? Math.min(1, Math.max(0, parsed.count)) : 0;
        const completed = Boolean(parsed.completed || count >= 1);
        return {
          date: today,
          count,
          completed
        };
      }
    }
  } catch (error) {
    console.warn('[BaqarahReminder] Error reading progress from storage:', error);
  }

  // If missing or date differs (new day), initialize fresh session
  const fresh: BaqarahReminderData = {
    date: today,
    count: 0,
    completed: false
  };
  saveBaqarahReminderData(fresh);
  return fresh;
}

/**
 * Persists Baqarah night reminder progress to localStorage.
 */
export function saveBaqarahReminderData(data: BaqarahReminderData): void {
  try {
    localStorage.setItem(BAQARAH_NIGHT_STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.warn('[BaqarahReminder] Error saving progress to storage:', error);
  }
}

/**
 * Evaluates whether the reminder modal should be shown
 */
export function shouldTriggerBaqarahReminder(): boolean {
  if (!isBaqarahNightTime()) return false;
  const data = getBaqarahReminderData();
  return !data.completed && data.count < 1;
}
