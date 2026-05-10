/**
 * Single definition of "calendar day" for revision scheduling, revision XP evidence,
 * `REVISION_COMPLETE` dedup, and revision marathon streaks.
 *
 * Uses the machine's local Y/M/D interpreted as UTC midnight (same as legacy
 * `Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())`).
 */

export function gamificationCalendarDayUtc(now: Date): Date {
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function getGamificationCalendarDayRange(now: Date): { dayStart: Date; dayEnd: Date } {
  const dayStart = gamificationCalendarDayUtc(now);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
  return { dayStart, dayEnd };
}

export function addGamificationCalendarDays(utcDay: Date, deltaDays: number): Date {
  const y = utcDay.getUTCFullYear();
  const m = utcDay.getUTCMonth();
  const d = utcDay.getUTCDate();
  return new Date(Date.UTC(y, m, d + deltaDays));
}

/** YYYYMMDD integer for streak keys and marathon dedup (UTC calendar components). */
export function gamificationCalendarDateKey(utcDay: Date): number {
  return (
    utcDay.getUTCFullYear() * 10000 + (utcDay.getUTCMonth() + 1) * 100 + utcDay.getUTCDate()
  );
}

/** Map Prisma `@db.Date` / `activity_date` to the same key as {@link gamificationCalendarDateKey}. */
export function gamificationDateKeyFromDbDate(d: Date): number {
  return (
    d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()
  );
}
