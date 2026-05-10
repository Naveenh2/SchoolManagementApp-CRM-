import { NextRequest, NextResponse } from "next/server";
import { getAuthUserUniversal } from "@/lib/auth/mobile-auth";
import { getAssignedClassSubjects } from "@/lib/role-filter";
import { getTeacherDashboardData } from "@/features/teacher-dashboard/queries/getTeacherDashboardData";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const session = await getAuthUserUniversal(req);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    // Only principals can view teachers list
    if (session.role !== "principal") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q") || "";
    const sort = searchParams.get("sort") || "name_asc";

    const assignedClassSubjects = await getAssignedClassSubjects({
      id: session.userId,
      role: session.role,
      schoolId: session.schoolId,
    });

    const csIds = assignedClassSubjects.map((a) => a.class_subject_id);

    if (csIds.length === 0) {
      return NextResponse.json({ teachers: [], totalTeachers: 0, avgAccuracy: 0, totalProgress: 0 });
    }

    const whereCondition: Prisma.UserWhereInput = {
      role: "teacher",
      school_id: session.schoolId,
      user_class_subject: { some: { class_subject_id: { in: csIds } } },
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { login_id: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [totalTeachers, teachers] = await Promise.all([
      prisma.user.count({ where: whereCondition }),
      prisma.user.findMany({
        where: whereCondition,
        select: { id: true, login_id: true, name: true, email: true },
        orderBy: { name: "asc" },
      }),
    ]);

    // Get stats for each teacher
    const teacherStatsPromises = teachers.map(async (teacher) => {
      const teacherData = await getTeacherDashboardData(teacher.id, session.schoolId);
      const tAvgAcc =
        teacherData.assignedSubjects.length > 0
          ? Math.round(
              teacherData.assignedSubjects.reduce((acc, s) => acc + s.accuracy, 0) /
                teacherData.assignedSubjects.length
            )
          : 0;
      const tAvgProg =
        teacherData.assignedSubjects.length > 0
          ? Math.round(
              teacherData.assignedSubjects.reduce((acc, s) => acc + s.progress, 0) /
                teacherData.assignedSubjects.length
            )
          : 0;
      return {
        id: teacher.id,
        loginId: teacher.login_id,
        name: teacher.name,
        email: teacher.email,
        accuracy: tAvgAcc,
        progress: tAvgProg,
      };
    });

    let teacherStats = await Promise.all(teacherStatsPromises);

    teacherStats = teacherStats.sort((a, b) => {
      switch (sort) {
        case "name_desc": return b.name.localeCompare(a.name);
        case "progress_desc": return b.progress - a.progress;
        case "accuracy_desc": return b.accuracy - a.accuracy;
        default: return a.name.localeCompare(b.name);
      }
    });

    // Principal's own metrics for the header
    const principalData = await getTeacherDashboardData(session.userId, session.schoolId);
    const pAvgAcc = principalData.overallAccuracy;
    const pAvgProg =
      principalData.assignedSubjects.length > 0
        ? Math.round(
            principalData.assignedSubjects.reduce((acc, s) => acc + s.progress, 0) /
              principalData.assignedSubjects.length
          )
        : 0;

    return NextResponse.json({
      teachers: teacherStats,
      totalTeachers,
      avgAccuracy: pAvgAcc,
      totalProgress: pAvgProg,
    });
  } catch (err) {
    console.error("[teacher-dashboard/teachers] Error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
