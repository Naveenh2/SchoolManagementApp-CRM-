import { NextRequest, NextResponse } from "next/server";
import { getAvatars } from "@/features/shop/shop.actions";
import { logger } from "@/lib/logger";

export async function GET(req: NextRequest) {
  try {
    const avatars = await getAvatars();
    return NextResponse.json(avatars);
  } catch (error) {
    logger.error({ err: error }, "Shop Avatars API Error");
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
