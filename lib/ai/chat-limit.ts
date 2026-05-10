import { prisma } from "../prisma";
import { calculateQueryCost, DAILY_QUERY_LIMIT } from "./config";
import { toGMTDateOnly } from "@/lib/gamification/streak";
export type ChatLimitResult = 
  | { allowed: true; remaining: number; cost: number; nextCost?: number } 
  | { allowed: false; error: string };


export async function checkAndUpdateChatLimit(userId: number, ): Promise<ChatLimitResult> {
  const now = new Date();

  // 1. Get student's chat limit record
  const chatLimit = await prisma.userChatLimit.findUnique({
    where: { userId },
  });

  if (!chatLimit) {
    return { allowed: false, error: "AI services are not enabled for your account. Please contact support." };
  }


  // 3. Handle free queries
  if (chatLimit.daily_free_query_limit > 0) {
    const updated = await prisma.userChatLimit.update({
      where: { userId },
      data: {
        daily_free_query_limit: { decrement: 1 },
        last_query_at: now,
        first_query_at: chatLimit.first_query_at || now,
        total_requests_today: { increment: 1 },
        total_requests_overall: { increment: 1 },
      },
    });
     const nextCost = updated.daily_free_query_limit === 0 ? calculateQueryCost(0) : 0;
    return { allowed: true, remaining: updated.daily_free_query_limit, cost: 0, nextCost };
  }

  // 4. Handle queries beyond limit (Exponential XP cost: 4^(2^i))
  const beyondIndex = chatLimit.queries_beyond_limit_today;
  const cost = calculateQueryCost(beyondIndex);

  // Get current XP
  const gamificationState = await prisma.studentGamificationState.findUnique({
    where: { student_id: userId },
  });

  if (!gamificationState || gamificationState.total_xp < cost) {
    return { allowed: false, error: `Insufficient XP. Please come back tomorrow for your next free quota.` };
  }


  return await prisma.$transaction(async (tx) => {
    // 5. Deduct XP directly from wallet (total_xp) in StudentGamificationState
    await tx.studentGamificationState.update({
      where: { student_id: userId },
      data: {
        total_xp: { decrement: cost },
      },
    });

    // Update chat limit
    const updated = await tx.userChatLimit.update({
      where: { userId },
      data: {
        queries_beyond_limit_today: { increment: 1 },
        total_queries_beyond_limit: { increment: 1 },
        total_requests_today: { increment: 1 },
        total_requests_overall: { increment: 1 },
        last_query_at: now,
      },
    });

    const nextCost = calculateQueryCost(updated.queries_beyond_limit_today);
    return { allowed: true, remaining: 0, cost, nextCost };
  });
}

export async function getChatLimit(userId: number) {
  const now = new Date();

  const chatLimit = await prisma.userChatLimit.findUnique({
    where: { userId },
  });

  if (!chatLimit) return { 
    remaining: DAILY_QUERY_LIMIT, // Fallback default if record missing
    beyondToday: 0,
    totalRequestsOverall: 0,
    totalRequestsToday: 0
  };


  const nextCost = chatLimit.daily_free_query_limit === 0 
    ? calculateQueryCost(chatLimit.queries_beyond_limit_today)  
    : 0;

  return {
    remaining: chatLimit.daily_free_query_limit,
    beyondToday: chatLimit.queries_beyond_limit_today,
    totalRequestsOverall: chatLimit.total_requests_overall,
    totalRequestsToday: chatLimit.total_requests_today,
    nextCost
  };
}

/**
 * Called on every login.
 *
 * - First login ever  → creates the UserChatLimit row with default values.
 * - New GMT day       → resets the three daily fields:
 *     daily_free_query_limit  ← DAILY_QUERY_LIMIT
 *     queries_beyond_limit_today ← 0
 *     total_requests_today    ← 0
 * - Same GMT day      → no-op (record already up to date for today).
 *
 * Uses last_query_at as the GMT day-boundary marker (null → no queries yet,
 * skip the day check to avoid wiping a fresh record before the first query).
 * Failures are intentionally swallowed by the caller so a DB hiccup never
 * blocks login.
 */
export async function initOrRefreshChatLimit(userId: number): Promise<void> {
  const nowUTC = new Date();
  const todayGMT = toGMTDateOnly(nowUTC);

  const existing = await prisma.userChatLimit.findUnique({ where: { userId } });

  if (!existing) {
    // First login ever — create the row with all defaults
    await prisma.userChatLimit.create({
      data: {
        userId,
        daily_free_query_limit: DAILY_QUERY_LIMIT,
        queries_beyond_limit_today: 0,
        total_requests_today: 0,
        total_requests_overall: 0,
        total_queries_beyond_limit: 0,
      },
    });
    return;
  }

  // If last_query_at is null the user has never sent a query yet — nothing to
  // reset. Skip the day check to avoid overwriting a record that is already
  // at its defaults.
  if (!existing.last_query_at) return;

  const lastGMT = toGMTDateOnly(existing.last_query_at);
  const isNewDay = lastGMT.getTime() < todayGMT.getTime();

  if (isNewDay) {
    await prisma.userChatLimit.update({
      where: { userId },
      data: {
        daily_free_query_limit: DAILY_QUERY_LIMIT,
        queries_beyond_limit_today: 0,
        total_requests_today: 0,
      },
    });
  }
}