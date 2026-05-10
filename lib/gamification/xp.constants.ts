/**
 * XP amounts come only from the `XpRule` table via `getCachedXpRules` (`lib/gamification/xpRules.ts`).
 * Use `xpPoints(rules, activityType)` at runtime.
 */
export type ActivityType = string;

/**
 * Interactive `$transaction` options (second argument): longer `maxWait` / `timeout` than library defaults.
 * Gamification does many round-trips (e.g. ~200-day activity scan); short defaults often fail on cold DBs.
 */
export const longTx = {
  maxWait: 15_000,
  timeout: 30_000,
} as const;
