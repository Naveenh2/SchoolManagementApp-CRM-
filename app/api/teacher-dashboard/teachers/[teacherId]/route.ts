import { NextRequest, NextResponse } from "next/server";
import { getAuthUserUniversal } from "@/lib/auth/mobile-auth";
import { getTeacherDashboardData } from "@/features/teacher-dashboard/queries/getTeacherDashboardData";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ teacherId: string }> }
) {
  try {
    const session = await getAuthUserUniversal(req);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role !== "principal") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { teacherId: teacherIdStr } = await params;
    const teacherId = Number(teacherIdStr);
    if (isNaN(teacherId)) return NextResponse.json({ error: "Invalid teacher ID" }, { status: 400 });

    const { searchParams } = new URL(req.url);
    const classId = searchParams.get("classId") ? Number(searchParams.get("classId")) : undefined;
    const subjectId = searchParams.get("subjectId") ? Number(searchParams.get("subjectId")) : undefined;

    const data = await getTeacherDashboardData(teacherId, session.schoolId, classId, subjectId);

    return NextResponse.json(data);
  } catch (err) {
    console.error("[teacher-dashboard/teachers/[teacherId]] Error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
