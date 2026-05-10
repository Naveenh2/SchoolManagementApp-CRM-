import { logger } from "@/lib/logger";

//GMT date-only and streak update helpers for gamification.
export function toGMTDateOnly(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

//Compute new streak and lastActiveDate from previous state.
//Same day = keep streak; +1 day = increment; gap = reset to 1.
export function applyStreakUpdate(
  existingStreak: number,
  lastActiveDate: Date | null,
  todayTimestamp: Date,
): { currentStreak: number; lastActiveDate: Date } {
  const today = toGMTDateOnly(todayTimestamp);
  if (!lastActiveDate) {
    return { currentStreak: 1, lastActiveDate: todayTimestamp };
  }
  const last = toGMTDateOnly(lastActiveDate);
  const diffDays = Math.round((today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return { currentStreak: existingStreak, lastActiveDate: todayTimestamp };
  }
  if (diffDays === 1) {
    return {
      currentStreak: existingStreak + 1,
      lastActiveDate: todayTimestamp,
    };
  }
  return { currentStreak: 1, lastActiveDate: todayTimestamp };
}



// Calculate missing days between last active date and today
export function calculateMissingDays(lastActiveDate: Date | null, todayTimestamp: Date): number {
  if (!lastActiveDate) return 0;

  const today = toGMTDateOnly(todayTimestamp);
  const last = toGMTDateOnly(lastActiveDate);
  const diffDays = Math.round((today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
  const missingDays = Math.max(0, diffDays - 1);

  logger.info(`[Gamification:Streak] Missing: ${missingDays}d (diff: ${diffDays}d)`);

  return missingDays; // -1 because same day (diffDays === 0) means no missing days
}

// Apply streak freeze logic: returns new streak and whether it was frozen
export function applyStreakFreezeLogic(
  currentStreak: number,
  streakFreezesAvailable: number,
  missingDays: number,
): { newStreak: number; freezeApplied: boolean; freezesUsed: number } {
  if (missingDays === 0) return { newStreak: currentStreak, freezeApplied: false, freezesUsed: 0 };

  const freezesNeeded = missingDays;

  if (streakFreezesAvailable >= freezesNeeded) {
    // Enough freezes to keep the streak
    logger.info(`[Gamification:Streak] Freeze applied: used ${freezesNeeded}/${streakFreezesAvailable}`);
    return {
      newStreak: currentStreak,
      freezeApplied: true,
      freezesUsed: freezesNeeded,
    };
  }

  // Not enough freezes
  logger.warn(`[Gamification:Streak] Not enough freezes: needed ${freezesNeeded}, available ${streakFreezesAvailable}`);
  return { newStreak: 1, freezeApplied: false, freezesUsed: 0 };
}
