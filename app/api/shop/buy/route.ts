import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { buyAvatar } from "@/features/shop/shop.actions";
import { logger } from "@/lib/logger";

async function getAuthorizedUser(req: NextRequest) {
  const clientKey = req.headers.get("x-client-key");
  if (clientKey === "demo-mobile-key") {
    const authHeader = req.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
    const token = authHeader.substring(7);
    try {
      const decoded = jwt.verify(token, process.env.AUTH_SECRET!) as any;
      return {
        userId: Number(decoded.sub || decoded.userId),
      };
    } catch (e) {
      return null;
    }
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { avatarId, userId: bodyUserId } = body;
    let userId: number;
    const authUser = await getAuthorizedUser(req);
    if (authUser) {
      userId = authUser.userId;
    } else if (bodyUserId) {
      userId = Number(bodyUserId);
    } else {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!avatarId) {
      return NextResponse.json({ error: "Missing avatarId" }, { status: 400 });
    }
    const result = await buyAvatar(userId, avatarId);
    return NextResponse.json(result);
  } catch (error: any) {
    logger.error({ err: error }, "Shop Buy API Error");
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 400 });
  }
}
