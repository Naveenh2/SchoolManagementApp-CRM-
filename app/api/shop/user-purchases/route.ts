import { NextRequest, NextResponse } from "next/server";
import { getUserAvatars } from "@/features/shop/shop.actions";
import { logger } from "@/lib/logger";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    
    if (!userId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    const userPurchases = await getUserAvatars(parseInt(userId, 10));
    return NextResponse.json(userPurchases);
  } catch (error) {
    logger.error({ err: error }, "Shop User Purchases API Error");
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
