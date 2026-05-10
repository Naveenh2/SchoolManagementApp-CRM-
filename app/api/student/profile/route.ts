import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import jwt from "jsonwebtoken";
import { logger } from "@/lib/logger";

interface JwtPayload {
  userId: number;
  schoolId: number;
  role: string;
}

function getTokenFromRequest(req: NextRequest): JwtPayload | null {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, process.env.AUTH_SECRET!) as JwtPayload;
    return payload;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const payload = getTokenFromRequest(req);
  if (!payload) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const studentId = payload.userId;

  try {
    const user = await prisma.user.findUnique({
      where: { id: studentId },
      select: {
        name: true,
        role: true,
        avatar: {
          select: { imageUrl: true }
        }
      },
    });

    if (!user) {
      return NextResponse.json({ ok: false, error: "User not found" }, { status: 404 });
    }

    logger.info(`[Student Profile] Fetched for ${studentId}`);

    return NextResponse.json({
      ok: true,
      data: {
        name: user.name,
        role: user.role,
        avatarUrl: user.avatar?.imageUrl || null,
      },
    });
  } catch (error) {
    logger.error("[Student Profile] Error:", error as any);
    return NextResponse.json(
      { ok: false, error: "Failed to load profile" },
      { status: 500 }
    );
  }
}