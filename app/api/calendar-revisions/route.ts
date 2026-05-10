import { NextResponse, NextRequest } from "next/server";
import { getAuthUserUniversal } from "@/lib/auth/mobile-auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await getAuthUserUniversal(request);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const revisions = await prisma.studentTopicRevision.findMany({
      where: { student_id: session.userId },
      select: {
        id: true,
        topic_id: true,
        last_revision_at: true,
        next_revision_at: true,
        postponed_counter: true,
        topic: {
          select: {
            id: true,
            title: true,
            chapter_id: true,
          },
        },
      },
      orderBy: { next_revision_at: "asc" },
    });

    return NextResponse.json(revisions);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load revisions" },
      { status: 500 },
    );
  }
}
