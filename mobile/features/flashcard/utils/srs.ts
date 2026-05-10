/**
 * Mobile SRS (Spaced Repetition System) Utilities
 * Mirrors web implementation for consistent scheduling
 */

import { DifficultyLevel } from '@features/flashcard/types';

// Interval ladder in seconds (matches web)
export const INTERVAL_LADDER = [
  60,              // 1 minute
  600,             // 10 minutes
  86400,           // 1 day
  86400 * 3,       // 3 days
  86400 * 7,       // 1 week
  86400 * 14,      // 2 weeks
  86400 * 30,      // 1 month
  86400 * 60,      // 2 months
  86400 * 120,     // 4 months
  86400 * 240,     // 8 months
] as const;

// Rating to interval map (matches web)
export const ratingToIntervalMap: Record<DifficultyLevel, number> = {
  again: -Infinity,  // Reset to beginning
  hard: -1,          // Go back one level
  good: 1,           // Go forward one level
  easy: 2,           // Go forward two levels
};

export const SESSION_COMPLETE_ID = -999;

/**
 * Format milliseconds to human-readable interval
 */
export function formatInterval(milliseconds: number): string {
  if (!milliseconds) return '0s';

  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const months = Math.floor(days / 30);

  if (months > 0) return `${months}mo`;
  if (days > 0) return `${days}d`;
  if (hours > 0) return `${hours}h`;
  if (minutes > 0) return `${minutes}m`;
  return `${seconds}s`;
}

/**
 * Calculate next review interval based on SM-2 algorithm
 * Matches web implementation exactly
 */
export function calculateNextIntervalByRating(
  currentIntervalSeconds: number,
  rating: DifficultyLevel,
): { newInterval: number; nextReviewAt: Date } {
  let level = findNearestLevel(currentIntervalSeconds);

  if (ratingToIntervalMap[rating] !== undefined) {
    const adjustment = ratingToIntervalMap[rating];
    if (adjustment === -Infinity) {
      // "again" rating resets to start
      level = 0;
    } else {
      level += adjustment;
    }
  }

  // Clamp level to valid range
  level = Math.max(0, Math.min(level, INTERVAL_LADDER.length - 1));

  const newInterval = INTERVAL_LADDER[level];

  return {
    newInterval,
    nextReviewAt: new Date(Date.now() + newInterval * 1000),
  };
}

/**
 * Find nearest level in interval ladder
 */
function findNearestLevel(intervalSeconds: number): number {
  const index = INTERVAL_LADDER.findIndex((i) => i >= intervalSeconds);
  return index === -1 ? INTERVAL_LADDER.length - 1 : index;
}

/**
 * Calculate accuracy percentage from review state
 */
export function calculateAccuracy(repetition: number, lapses: number): number {
  if (repetition === 0) return 0;
  return Math.round(((repetition - lapses) / repetition) * 10000) / 100;
}
