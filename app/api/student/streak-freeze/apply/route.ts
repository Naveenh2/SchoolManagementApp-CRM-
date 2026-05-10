import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import jwt from "jsonwebtoken";
import { logger } from "@/lib/logger";
import { applyStreakFreezeLogic } from "@/lib/gamification/streak";

interface JwtPayload {
  userId: number;
  schoolId: number;
  role: string;
}

function getTokenFromRequest(req: NextRequest): JwtPayload | null {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7);
  try {
    return jwt.verify(token, process.env.AUTH_SECRET!) as JwtPayload;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const payload = getTokenFromRequest(req);
  if (!payload) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const studentId = payload.userId;

  try {
    const body = await req.json();
    const { missingDays, freezesUsed, xpSpent, previousStreak } = body;

    if (typeof missingDays !== "number" || typeof freezesUsed !== "number") {
      return NextResponse.json(
        { ok: false, error: "Invalid request body" },
        { status: 400 }
      );
    }

    // Get current gamification state
    const gamificationState = await prisma.studentGamificationState.findUnique({
      where: { student_id: studentId },
    });

    if (!gamificationState) {
      logger.error(`[streak-freeze/apply] Gamification state not found for student ${studentId}`);
      return NextResponse.json(
        { ok: false, error: "Gamification state not found" },
        { status: 404 }
      );
    }

    // Determine the base streak to restore from
    let baseStreak = gamificationState.current_streak;
    if (previousStreak !== undefined) {
      baseStreak = Math.min(previousStreak, gamificationState.longest_streak);
    }

    // Perform the logic check on server
    const appliedFreeze = applyStreakFreezeLogic(
      baseStreak,
      gamificationState.streak_freeze,
      missingDays
    );

    // Final streak calculation: Base + 1 for today's login
    let finalStreak: number;
    if (appliedFreeze.freezeApplied) {
      finalStreak = appliedFreeze.newStreak + 1;
    } else {
      finalStreak = 1;
    }

    // Calculate new longest streak
    const newLongestStreak = Math.max(finalStreak, gamificationState.longest_streak);

    // Update database
    const result = await prisma.studentGamificationState.update({
      where: { student_id: studentId },
      data: {
        current_streak: finalStreak,
        longest_streak: newLongestStreak,
        streak_freeze: gamificationState.streak_freeze - appliedFreeze.freezesUsed,
        last_active_date: new Date(),
        total_xp: Math.max(0, gamificationState.total_xp - (xpSpent || 0)),
        pending_missing_days: 0,
        recoverable_streak: 0,
      },
    });

    logger.info(`[streak-freeze/apply] Applied freeze for student ${studentId}, new streak: ${result.current_streak}`);

    return NextResponse.json({
      ok: true,
      data: {
        current_streak: result.current_streak,
        longest_streak: result.longest_streak,
        streak_freeze: result.streak_freeze,
        total_xp: result.total_xp,
      },
    });
  } catch (error) {
    logger.error("[streak-freeze/apply] Error:", error as any);
    return NextResponse.json(
      { ok: false, error: "Failed to apply streak freeze" },
      { status: 500 }
    );
  }
}