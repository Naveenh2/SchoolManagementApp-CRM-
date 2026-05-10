import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth/auth";
import { getMobileAuthUser } from "@/lib/auth/mobile-auth";

/**
 * GET /api/conversations/[id]
 * Load one conversation (including content) for the current user.
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    // Try web auth first, then mobile auth
    let session = await getAuthUser();
    if (!session || !session.userId) {
      session = await getMobileAuthUser(req);
    }

    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }

    const conversation = await prisma.chatConversation.findFirst({
      where: { id, userId: session.userId },
    });

    if (!conversation) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json(conversation);
  } catch (error) {
    console.error("Failed to load conversation:", error);
    return NextResponse.json(
      { error: "Failed to load conversation" },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/conversations/[id]
 * Delete a conversation for the current user.
 */
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    // Try web auth first, then mobile auth
    let session = await getAuthUser();
    if (!session || !session.userId) {
      session = await getMobileAuthUser(req);
    }

    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }

    // Verify the conversation belongs to the user before deleting
    const conversation = await prisma.chatConversation.findFirst({
      where: { id, userId: session.userId },
    });

    if (!conversation) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await prisma.chatConversation.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete conversation:", error);
    return NextResponse.json(
      { error: "Failed to delete conversation" },
      { status: 500 },
    );
  }
}
