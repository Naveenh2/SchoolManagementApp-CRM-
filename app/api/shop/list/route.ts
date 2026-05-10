import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { getAvatars, getUserAvatars, getStudentXp } from "@/features/shop/shop.actions";
import { getStudentStreakFreezes } from "@/features/shop/streak-freeze.actions";
import { getStudentAvatar } from "@/features/student/actions/student.action";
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
        schoolId: decoded.schoolId || 1,
        role: decoded.role || "student",
      };
    } catch (e) {
      return null;
    }
  }
  return null; // For this specific mobile API, we only support mobile auth for now or we could import web auth if needed.
}

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthorizedUser(req);
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [avatars, userPurchases, totalXp, studentData, streakFreezeOwned] = await Promise.all([
      getAvatars(),
      getUserAvatars(authUser.userId),
      getStudentXp(authUser.userId),
      getStudentAvatar(authUser.userId),
      getStudentStreakFreezes(authUser.userId),
    ]);

    const ownedAvatarIds = userPurchases.map((p) => p.avatar_id);

    return NextResponse.json({
      success: true,
      data: {
        avatars,
        ownedAvatarIds,
        selectedAvatarId: studentData?.avatarId || null,
        totalXp,
        streakFreezeOwned,
      },
    });
  } catch (error) {
    logger.error({ err: error }, "Shop List API Error");
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}