import { NextRequest, NextResponse } from "next/server";
import { getTeacherDashboardData } from "@/features/teacher-dashboard/queries/getTeacherDashboardData";
import { getAuthUserUniversal } from "@/lib/auth/mobile-auth";

export async function GET(req: NextRequest) {
  try {
    const session = await getAuthUserUniversal(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { userId, schoolId, role } = session;

    if (role !== "teacher" && role !== "principal") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const classId = searchParams.get("classId") ? Number(searchParams.get("classId")) : undefined;
    const subjectId = searchParams.get("subjectId") ? Number(searchParams.get("subjectId")) : undefined;

    const data = await getTeacherDashboardData(userId, schoolId, classId, subjectId);

    return NextResponse.json(data);
  } catch (err) {
    console.error("[teacher-dashboard] Error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
