import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth/auth";
import { getMobileAuthUser } from "@/lib/auth/mobile-auth";
import { getChatLimit } from "@/lib/ai/chat-limit";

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

    const limit = await getChatLimit(session.userId);
    return NextResponse.json(limit);
  } catch (error) {
    console.error("GET /api/chat/limit error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}