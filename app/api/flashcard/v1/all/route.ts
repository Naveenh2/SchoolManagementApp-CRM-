import { getAuthUser } from "@/lib/auth";
import { getMobileAuthUser } from "@/lib/auth/mobile-auth";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    // Try web session auth first, then mobile JWT
    let authUser = await getAuthUser();
    if (!authUser) {
      authUser = await getMobileAuthUser(req);
    }
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = authUser.userId;
    const schoolId = authUser.schoolId;

    // Fetch ALL flashcards visible to this user
    // (global flashcards + user-created flashcards)
    const flashcards = await prisma.flashcard.findMany({
      where: {
        OR: [
          { student_id: null }, // Global flashcards
          { student_id: userId }, // User's own flashcards
        ],
      },
      take: 50, // Limit to 50 cards
    });

    logger.info(
      { userId, schoolId, count: flashcards.length },
      "Fetched all flashcards for user"
    );

    // Transform to plain objects
    const plainFlashcards = flashcards.map((fc) => ({
      id: fc.id,
      question: fc.question,
      answer: fc.answer,
      topic_id: fc.topic_id,
    }));

    return NextResponse.json({
      ok: true,
      flashcards: plainFlashcards,
    });
  } catch (error) {
    logger.error({ error }, "Error fetching all flashcards");
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}