"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { logger } from "@/lib/logger";
import {
  applyStreakFreezeLogic,
} from "@/lib/gamification/streak";
import { MAX_STREAK_FREEZES } from "@/features/shop/shop.config";

export async function updateStreakWithFreeze(
  missingDays: number,
  streakFreezesUsed: number,
  xpSpent: number,
  previousStreak?: number,
) {
  logger.info(`[Gamification:Action] updateStreakWithFreeze: missingDays=${missingDays}, used=${streakFreezesUsed}, xpSpent=${xpSpent}`);

  const session = await auth();
  if (!session?.user?.id) {
    logger.error(`[updateStreakWithFreeze] Unauthorized - no session`);
    throw new Error("Unauthorized");
  }

  const userId = parseInt(session.user.id, 10);

  // Get current gamification state
  const gamificationState = await prisma.studentGamificationState.findUnique({
    where: {
        student_id: userId
    },
  });

  if (!gamificationState) {
    logger.error(`[updateStreakWithFreeze] Gamification state not found`);
    throw new Error("Gamification state not found");
  }


  // 1. Determine the base streak to restore from
  let baseStreak = gamificationState.current_streak;
  if (previousStreak !== undefined) {
    // If client provides a pre-reset streak, we use it (capped at longest_streak for safety)
    baseStreak = Math.min(previousStreak, gamificationState.longest_streak);
  }

  // 2. Perform the logic check again on server
  const appliedFreeze = applyStreakFreezeLogic(
    baseStreak,
    gamificationState.streak_freeze,
    missingDays,
  );


  // 3. Final streak calculation: Base + 1 for today's login
  let finalStreak = appliedFreeze.newStreak;
  if (appliedFreeze.freezeApplied) {
    finalStreak = appliedFreeze.newStreak + 1;
  } else {
    finalStreak = 1;
  }

  // Calculate new longest streak
  const newLongestStreak = Math.max(finalStreak, gamificationState.longest_streak);

  // Update database
  const result = await prisma.studentGamificationState.update({
    where: {
        student_id: userId
    },
    data: {
      current_streak: finalStreak,
      longest_streak: newLongestStreak,
      streak_freeze: gamificationState.streak_freeze - appliedFreeze.freezesUsed,
      last_active_date: new Date(),
      total_xp: Math.max(0, gamificationState.total_xp - xpSpent),
      pending_missing_days: 0,
      recoverable_streak: 0,
    },
  });

  logger.info(`[Gamification:Action] updateStreakWithFreeze: FINISHED (new streak: ${result.current_streak})`);

  revalidatePath("/student/dashboard");
  return result;
}

// Removed getStreakStatus and checkMissingDaysAtLogin as they are redundant
export async function buyStreakFreezes(freezeCount: number) {
  logger.info(`[Gamification:Action] buyStreakFreezes: count=${freezeCount}`);

  const session = await auth();
  if (!session?.user?.id) {
    logger.error(`[buyStreakFreezes] Unauthorized - no session`);
    throw new Error("Unauthorized");
  }

  const userId = parseInt(session.user.id, 10);
  const XP_COST_PER_FREEZE = 100;
  const totalCost = freezeCount * XP_COST_PER_FREEZE;


  const gamificationState = await prisma.studentGamificationState.findUnique({
    where: {
        student_id: userId
      },
  });

  if (!gamificationState) {
    logger.error(`[buyStreakFreezes] Gamification state not found`);
    throw new Error("Gamification state not found");
  }


  if (gamificationState.total_xp < totalCost) {
    logger.warn(
      `[buyStreakFreezes] Not enough XP - have: ${gamificationState.total_xp}, need: ${totalCost}`,
    );
    throw new Error("Not enough XP to buy freezes");
  }

  // Cap total freezes at MAX_STREAK_FREEZES
  const newFreezeCount = Math.min(gamificationState.streak_freeze + freezeCount, MAX_STREAK_FREEZES);

  logger.info(`[buyStreakFreezes] New freeze count will be: ${newFreezeCount}`);

  const result = await prisma.studentGamificationState.update({
    where: {
        student_id: userId
    },
    data: {
      streak_freeze: newFreezeCount,
      total_xp: gamificationState.total_xp - totalCost,
    },
  });

  logger.info(`[Gamification:Action] buyStreakFreezes: SUCCESS (total freezes: ${result.streak_freeze})`);

  return result;
}
