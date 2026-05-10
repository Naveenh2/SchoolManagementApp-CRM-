import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { getStudentStreakFreezes, buyStreakFreezes } from "@/features/shop/streak-freeze.actions";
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
        userId: Number(decoded.userId || decoded.sub),
      };
    } catch (e) {
      return null;
    }
  }
  return null;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userIdStr = searchParams.get("userId");
    let userId: number;
    const authUser = await getAuthorizedUser(req);
    if (authUser) {
      userId = authUser.userId;
    } else if (userIdStr) {
      userId = Number(userIdStr);
    } else {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const count = await getStudentStreakFreezes(userId);
    return NextResponse.json(count);
  } catch (error) {
    logger.error({ err: error }, "Shop Streak Freeze GET API Error");
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { quantity, userId: bodyUserId } = body;
    
    let userId: number;
    const authUser = await getAuthorizedUser(req);
    if (authUser) {
      userId = authUser.userId;
    } else if (bodyUserId) {
      userId = Number(bodyUserId);
    } else {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!quantity || typeof quantity !== "number") {
      return NextResponse.json({ error: "Invalid quantity" }, { status: 400 });
    }

    const result = await buyStreakFreezes(userId, quantity);
    return NextResponse.json(result);
  } catch (error: any) {
    logger.error({ err: error }, "Shop Streak Freeze API Error");
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 400 });
  }
}
