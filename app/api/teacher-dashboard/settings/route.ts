import { NextRequest, NextResponse } from "next/server";
import { getAuthUserUniversal } from "@/lib/auth/mobile-auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getAuthUserUniversal(req);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role !== "teacher" && session.role !== "principal") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        name: true,
        login_id: true,
        email: true,
        mobile: true,
        role: true,
        is_active: true,
        school: { select: { name: true } },
      },
    });

    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    return NextResponse.json({
      id: user.id,
      name: user.name,
      loginId: user.login_id,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      isActive: user.is_active,
      schoolName: user.school.name,
    });
  } catch (err) {
    console.error("[teacher-dashboard/settings] Error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
