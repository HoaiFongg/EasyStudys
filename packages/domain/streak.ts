const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

export function getTodayIsoDate(now: Date = new Date()): string {
  return now.toISOString().split('T')[0];
}

export function computeUpdatedStreak(
  currentStreak: number,
  lastActiveDate: string | undefined,
  todayStr: string = getTodayIsoDate()
): number {
  const safeStreak = Number.isInteger(currentStreak) && currentStreak >= 1 ? currentStreak : 1;
  if (!lastActiveDate || !ISO_DATE_RE.test(lastActiveDate) || !ISO_DATE_RE.test(todayStr)) {
    return 1;
  }

  const lastMs = Date.parse(`${lastActiveDate}T00:00:00Z`);
  const todayMs = Date.parse(`${todayStr}T00:00:00Z`);
  if (!Number.isFinite(lastMs) || !Number.isFinite(todayMs)) return 1;

  const diffDays = Math.round((todayMs - lastMs) / DAY_MS);
  if (diffDays <= 0) return safeStreak;
  if (diffDays === 1) return safeStreak + 1;
  return 1;
}
