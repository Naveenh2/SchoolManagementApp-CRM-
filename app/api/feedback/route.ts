import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { getRequiredAuthUser } from "@/lib/auth";

// GET /api/feedback?topicId=X
// Returns the current curr_version of the topic and the user's existing
// feedback for that version (if any), so the widget knows whether to show
// a fresh form or a "already submitted" state.
export async function GET(req: NextRequest) {
  try {
    const session = await getRequiredAuthUser();
    const topicIdParam = req.nextUrl.searchParams.get("topicId");
    const topicId = Number(topicIdParam);

    if (!topicId || isNaN(topicId)) {
      return NextResponse.json({ error: "Invalid topicId" }, { status: 400 });
    }

    const topic = await prisma.topic.findUnique({
      where: { id: topicId },
      select: { curr_version: true },
    });

    if (!topic) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 });
    }

    const existing = await prisma.topicFeedback.findFirst({
      where: {
        user_id: session.userId,
        topic_id: topicId,
        curr_version: topic.curr_version,
      },
      select: { reaction: true, comment: true },
    });

    return NextResponse.json({
      curr_version: topic.curr_version,
      existing, // null if no feedback for current version
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

// POST /api/feedback
// Saves (or updates) feedback for the CURRENT curr_version of the topic.
// Retains only two versions per user/topic: current and immediate previous.
export async function POST(req: Request) {
  try {
    const session = await getRequiredAuthUser();
    const body = await req.json();
    const { topicId, reaction, comment } = body;

    if (!topicId || !reaction || !comment) {
      return NextResponse.json(
        { error: "All fields required" },
        { status: 400 },
      );
    }

    const topic = await prisma.topic.findUnique({
      where: { id: topicId },
      select: { curr_version: true },
    });

    if (!topic) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 });
    }

    const previousVersion = Math.max(topic.curr_version - 1, 1);
    const [feedback] = await prisma.$transaction([
      prisma.topicFeedback.upsert({
        where: {
          user_id_topic_id_curr_version: {
            user_id: session.userId,
            topic_id: topicId,
            curr_version: topic.curr_version,
          },
        },
        update: { reaction, comment },
        create: {
          topic_id: topicId,
          user_id: session.userId,
          curr_version: topic.curr_version,
          reaction,
          comment,
        },
      }),
      prisma.topicFeedback.deleteMany({
        where: {
          user_id: session.userId,
          topic_id: topicId,
          curr_version: {
            notIn: [topic.curr_version, previousVersion],
          },
        },
      }),
    ]);

    return NextResponse.json({ success: true, feedback });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
