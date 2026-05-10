import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth/auth";
import { logger } from "@/lib/logger";
import { applyStreakUpdate, toGMTDateOnly } from "@/lib/gamification/streak";
import { getCachedXpRules } from "@/lib/gamification/xpRules";
import { longTx } from "@/lib/gamification/xp.constants";
import { initOrRefreshChatLimit } from "@/lib/ai/chat-limit";

/* ------------------------------------------------ */
/* Activity Types */
/* ------------------------------------------------ */

/* ------------------------------------------------ */
export const gamificationActivityTypes = [
  "LOGIN",
  "STREAK_FREEZE",
  "REVISION_COMPLETE",
  "NEW_TOPIC_COMPLETE",
  "ANSWER_CORRECT",
  "ANSWER_WRONG",
  "DID_FLASHCARDS",
] as const;

export type GamificationActivityType = (typeof gamificationActivityTypes)[number];

type GamificationContext = {
  userId: number;
};

type GamificationState = {
  totalXp: number;
  currentStreak: number;
  longestStreak: number;
  streakFreeze: number;
  lastActiveDate: Date | null;
  pendingMissingDays: number;
  recoverableStreak: number;
  needsUpdate?: boolean;
};

export type StudentGamificationState = {
  studentId: number;
  totalXp: number;
  currentStreak: number;
  longestStreak: number;
  streakFreeze: number;
  lastActiveDate: Date | null;
  pendingMissingDays: number;
  recoverableStreak: number;
};

/* ------------------------------------------------ */
/* Main Gamification Handler */
/* ------------------------------------------------ */

export async function triggerGamificationEvent(
  activityType: GamificationActivityType,
  context?: GamificationContext,
): Promise<StudentGamificationState | null> {
  let userIdForTx: number;

  /* ---------- Resolve user ---------- */

  if (context) {
    userIdForTx = context.userId;
  } else {
    const session = await getAuthUser();

    if (!session) return null;
    if (session.role !== "student") return null;

    userIdForTx = session.userId;
  }

  /* ---------- Transaction ---------- */

  const result = await prisma.$transaction(
    async (tx) => {
      const now = new Date();
      const xpRules = await getCachedXpRules();


      const existing = await tx.studentGamificationState.findUnique({
        where: {
          student_id: userIdForTx
        },
      });


      const initialState: GamificationState = {
        totalXp: existing?.total_xp ?? 0,
        currentStreak: existing?.current_streak ?? 0,
        longestStreak: existing?.longest_streak ?? 0,
        streakFreeze: existing?.streak_freeze ?? 0,
        lastActiveDate: existing?.last_active_date ?? null,
        pendingMissingDays: existing?.pending_missing_days ?? 0,
        recoverableStreak: existing?.recoverable_streak ?? 0,
      };

      let newState: GamificationState;

      logger.info(`[Gamification:Event] Triggered: ${activityType} for user ${userIdForTx}`);

      switch (activityType) {
        case "LOGIN":
          newState = applyLoginLogic(initialState, xpRules, now);
          logger.info(`[triggerGamificationEvent] After applyLoginLogic - newState: ${JSON.stringify(newState)}`);
          break;
        // Learning XP is handled by xpEngine + XpRule (quiz, flashcards, topic complete).
        case "REVISION_COMPLETE":
          newState = { ...initialState, needsUpdate: false };
          logger.info(
            "[Gamification] REVISION_COMPLETE XP is granted from scheduleRevisionAction only.",
          );
          break;
        case "STREAK_FREEZE":
        case "NEW_TOPIC_COMPLETE":
        case "ANSWER_CORRECT":
        case "ANSWER_WRONG":
        case "DID_FLASHCARDS":
          newState = { ...initialState, needsUpdate: true };
          break;

        default:
          logger.warn(`Unknown activity type: ${activityType}`);
          newState = initialState;
      }
      // DB Optimization: Only write to DB if something actually changed
      if (activityType === "REVISION_COMPLETE" && !newState.needsUpdate) {
        logger.info(
          "[Gamification:Event] REVISION_COMPLETE does not mutate gamification state here.",
        );
        return existing ?? null;
      }
      if (!newState.needsUpdate && existing) {
        logger.info(`[Gamification:Event] Decision: No update needed for ${activityType}`);
        return existing;
      }

      const upsertResult = await tx.studentGamificationState.upsert({
        where: {
          student_id: userIdForTx
        },

        create: {
          student_id: userIdForTx,
          total_xp: newState.totalXp,
          current_streak: newState.currentStreak,
          longest_streak: newState.longestStreak,
          streak_freeze: newState.streakFreeze,
          last_active_date: newState.lastActiveDate ?? now,
          pending_missing_days: newState.pendingMissingDays,
          recoverable_streak: newState.recoverableStreak,
        },

        update: {
          total_xp: newState.totalXp,
          current_streak: newState.currentStreak,
          longest_streak: newState.longestStreak,
          streak_freeze: newState.streakFreeze,
          last_active_date: newState.lastActiveDate ?? now,
          pending_missing_days: newState.pendingMissingDays,
          recoverable_streak: newState.recoverableStreak,
        },
      });

      logger.info(`[Gamification:Event] Result: Updated state (streak: ${upsertResult.current_streak}, xp: ${upsertResult.total_xp})`);

      return upsertResult;
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      ...longTx,
    },
  );

  if (result == null) return null;
  // After gamification tx: init or day-reset the chat limit on every login.
  // Runs outside the Serializable transaction (different table, different concern).
  // Wrapped in try/catch so a DB hiccup here NEVER blocks the login flow.
  if (activityType === "LOGIN") {
    try {
      await initOrRefreshChatLimit(userIdForTx);
      logger.info(`[ChatLimit] Init/refresh complete for user ${userIdForTx}`);
    } catch (err) {
      logger.warn(`[ChatLimit] Failed to init/refresh chat limit for user ${userIdForTx}: ${err}`);
    }
  }

  return {
    studentId: result.student_id,
    totalXp: result.total_xp,
    currentStreak: result.current_streak,
    longestStreak: result.longest_streak,
    streakFreeze: result.streak_freeze,
    lastActiveDate: result.last_active_date,
    pendingMissingDays: result.pending_missing_days,
    recoverableStreak: result.recoverable_streak,
  };
}

/* ------------------------------------------------ */
/* LOGIN Logic */
/* ------------------------------------------------ */

export function applyLoginLogic(
  state: GamificationState,
  xpRules: Record<string, number>,
  now: Date,
): GamificationState {
  const today = toGMTDateOnly(now);

  let { totalXp, currentStreak, longestStreak, lastActiveDate } = state;
  const streakFreeze = state.streakFreeze ?? 1;


  // Step 1: Check if already logged in today - this is the ONLY check for login XP
  let alreadyLoggedInToday = false;
  let diffDays = 0;

  if (lastActiveDate) {
    const last = toGMTDateOnly(lastActiveDate);
    diffDays = Math.floor((today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));

    logger.info(`[applyLoginLogic] Days since last active: ${diffDays}`);

    if (diffDays === 0) {
      alreadyLoggedInToday = true;
    }
  } else {
    logger.info(`[applyLoginLogic] No previous login found - first login ever`);
  }

  // Step 2: If NOT already logged in today, award LOGIN XP
  // This is awarded EVERY NEW DAY regardless of gap between logins (1 day, 2 days, 7+ days, etc.)
  if (!alreadyLoggedInToday) {
    // A new day login occurred. We MUST update the DB.
    const needsUpdate = true;

    // IMPORTANT: Clear any previous recovery offers from past days as they are now stale
    // The user wants it to be a same-day only offer.
    state.pendingMissingDays = 0;
    state.recoverableStreak = 0;

    const loginXp = xpRules["LOGIN"] ?? 0;
    totalXp += loginXp;

    logger.info(`[Gamification:Logic] Login: Awarding ${loginXp} XP (total: ${totalXp})`);

    // Step 3: Update streak based on login pattern
    const streakResult = applyStreakUpdate(currentStreak, lastActiveDate, now);
    const oldStreak = currentStreak;
    currentStreak = streakResult.currentStreak;
    lastActiveDate = streakResult.lastActiveDate;

    logger.info(`[Gamification:Logic] Login: Streak updated to ${currentStreak}`);

    // Step 4: Apply penalties and detect recovery opportunities
    if (diffDays >= 7) {
      const penaltyXp = xpRules["LOGIN_MISSED_7DAYS"] ?? -50;
      totalXp = Math.max(0, totalXp + penaltyXp);
      currentStreak = 1;

      logger.warn(`[Gamification:Logic] Login: 7d+ gap detected. Streak reset to 0.`);
    } else if (diffDays > 1 && diffDays < 7) {
      // PERSISTENT DETECTION: Store the gap in the DB for the "Review Streak" button
      state.pendingMissingDays = diffDays - 1;
      state.recoverableStreak = oldStreak;
      logger.info(`[Gamification:Logic] Login: Gap detected (${diffDays}d). Recovery stored.`);
    }

    // Step 5: Check for streak bonuses (AFTER streak is updated)
    if (currentStreak === 3) {
      const bonusXp = xpRules["STREAK_LOGIN_3D"] ?? xpRules["LOGIN_STREAK_3D"] ?? 10;
      const oldXp = totalXp;
      totalXp += bonusXp;

      logger.info(`[Gamification:Logic] Login: 3-day streak bonus awarded!`);
    }
  }

  // Step 6: Update longest streak
  if (currentStreak > longestStreak) {
    longestStreak = currentStreak;
    logger.info(`[applyLoginLogic] New longest streak: ${longestStreak}`);
  }

  logger.info(
    `[applyLoginLogic] Final state - streak: ${currentStreak}, freezes: ${streakFreeze}, xp: ${totalXp}`,
  );

  return {
    totalXp,
    currentStreak,
    longestStreak,
    streakFreeze,
    lastActiveDate,
    pendingMissingDays: state.pendingMissingDays ?? 0,
    recoverableStreak: state.recoverableStreak ?? 0,
    needsUpdate: !alreadyLoggedInToday, // Only update DB if it's a new day
  };
}
