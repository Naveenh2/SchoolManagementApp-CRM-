"use client";

import { triggerXpAnimation } from "@/components/dashboard/XpBadge";

/**
 * Triggers the floating XP animation when the student earns XP.
 * This replaced the previous React Hot Toast implementation.
 */
export function showXpEarnedToast(amount: number, subtitle?: string) {
  if (amount <= 0) return;
  triggerXpAnimation(amount);
}
