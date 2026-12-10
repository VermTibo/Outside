export const XP_PER_LEVEL = 60;
export const XP_REWARDS = { photo: 40, break: 30, quiz: 20, evening: 30 };
export function characterLevel(xp: number) { return Math.floor(xp / XP_PER_LEVEL); }
export function localDay() {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
}
export function nextAppearance(level: number): string {
  if (level === 0) return 'Your first level';
  const unlocks = ['Rosy cheeks', 'Walking shoes', 'Explorer hat', 'A little cape', 'A striped outfit'];
  return unlocks[level - 1] ?? 'A fresh character colour';
}

export function isEvening(date = new Date()) { return date.getHours() >= 18; }

export type Progress = {
  version: 2;
  xp: number;
  photoDay: string | null;
  quizDay: string | null;
  eveningDay: string | null;
};

/** Owner-requested reset, 2026-11-30. Persist version 2 so later XP survives restarts. */
export function restoreProgress(saved: unknown): Progress {
  const value = saved && typeof saved === 'object' ? saved as Record<string, unknown> : {};
  return {
    version: 2,
    xp: value.version === 2 && typeof value.xp === 'number' && Number.isSafeInteger(value.xp) && value.xp >= 0 ? value.xp : 0,
    // Keep daily reward history: resetting the level does not award extra daily XP.
    photoDay: typeof value.photoDay === 'string' ? value.photoDay : null,
    quizDay: typeof value.quizDay === 'string' ? value.quizDay : null,
    eveningDay: typeof value.eveningDay === 'string' ? value.eveningDay : null,
  };
}
