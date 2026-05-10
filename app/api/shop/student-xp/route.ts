import { NextRequest, NextResponse } from "next/server";
import { getStudentXp } from "@/features/shop/shop.actions";
import { logger } from "@/lib/logger";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    
    if (!userId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    const xp = await getStudentXp(parseInt(userId, 10));
    return NextResponse.json(xp);
  } catch (error) {
    logger.error({ err: error }, "Shop Student XP API Error");
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
