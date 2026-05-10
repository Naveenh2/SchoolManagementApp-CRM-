import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { getMobileAuthUser } from "@/lib/auth/mobile-auth";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { ReviewQuality } from "@prisma/client";

export async function POST(req: NextRequest) {
  try {
    // Try web session auth first, then mobile JWT
    let authUser = await getAuthUser();
    if (!authUser) {
      authUser = await getMobileAuthUser(req);
    }
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { learningQueue } = body;

    if (!Array.isArray(learningQueue)) {
      return NextResponse.json({ error: "Invalid session data" }, { status: 400 });
    }

    // Batch upsert all learning queue items to database
    for (const item of learningQueue) {
      const { flashcard, reviewState } = item;

      if (!reviewState) continue;

      const flashcardId = flashcard.id;
      const studentId = authUser.userId;

      await prisma.studentFlashcardState.upsert({
        where: {
          student_id_flashcard_id: {
            student_id: studentId,
            flashcard_id: flashcardId,
          },
        },
        update: {
          interval_factor: reviewState.interval_factor,
          next_review_at: new Date(reviewState.next_review_at),
          repetition: reviewState.repetition,
          lapses: reviewState.lapses,
          last_reviewed_at: reviewState.last_reviewed_at
            ? new Date(reviewState.last_reviewed_at)
            : undefined,
          last_quality: reviewState.last_quality as ReviewQuality,
          updated_at: new Date(),
        },
        create: {
          student_id: studentId,
          flashcard_id: flashcardId,
          interval_factor: reviewState.interval_factor,
          next_review_at: new Date(reviewState.next_review_at),
          repetition: reviewState.repetition,
          lapses: reviewState.lapses,
          last_quality: reviewState.last_quality as ReviewQuality,
          created_at: new Date(),
        },
      });
    }

    logger.info(
      { userId: authUser.userId, itemsCount: learningQueue.length },
      "Session saved to database",
    );

    return NextResponse.json(
      {
        success: true,
        message: `Saved ${learningQueue.length} items to database`,
      },
      { status: 200 },
    );
  } catch (error) {
    logger.error({ error }, "Error saving session to database");
    return NextResponse.json({ error: "Failed to save session" }, { status: 500 });
  }
}
