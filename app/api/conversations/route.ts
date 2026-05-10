import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth/auth";
import { getMobileAuthUser } from "@/lib/auth/mobile-auth";

/**
 * GET /api/conversations
 * List conversation history for the current user.
 */
export async function GET(req: NextRequest) {
  try {
    // Try web auth first, then mobile auth
    let session = await getAuthUser();
    if (!session || !session.userId) {
      session = await getMobileAuthUser(req);
    }

    if (!session || !session.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(req.url);
    const topicId = url.searchParams.get("topicId");
    const scope = url.searchParams.get("scope");

    const conversations = await prisma.chatConversation.findMany({
      where: {
        userId: session.userId,
        ...(topicId
          ? { topic: topicId }
          : scope === "dharani"
            ? { topic: null }
            : scope === "topic"
              ? { topic: { not: null } }
              : {}),
      },
      orderBy: { updatedAt: "desc" },
      take: 50,
    });

    return NextResponse.json(conversations);
  } catch (error) {
    console.error("Failed to load conversations:", error);
    return NextResponse.json(
      { error: "Failed to load conversations" },
      { status: 500 }
    )
  }
}

/**
 * POST /api/conversations
 * Create a new conversation.
 */
export async function POST(req: NextRequest) {
  try {
    // Try web auth first, then mobile auth
    let session = await getAuthUser();
    if (!session || !session.userId) {
      session = await getMobileAuthUser(req);
    }

    if (!session || !session.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { title, grade, subject, topic } = body;

    const conversation = await prisma.chatConversation.create({
      data: {
        userId: session.userId,
        title: title || "New Chat",
        grade: grade ? String(grade) : null,
        subject: subject || null,
        topic: topic || null,
        content: { messages: [] },
      },
    });

    return NextResponse.json(conversation);
  } catch (error) {
    console.error("Failed to create conversation:", error);
    return NextResponse.json(
      { error: "Failed to create conversation" },
      { status: 500 }
    )
  }
}
