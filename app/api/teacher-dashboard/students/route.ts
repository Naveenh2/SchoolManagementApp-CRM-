import { NextRequest, NextResponse } from "next/server";
import { getAuthUserUniversal } from "@/lib/auth/mobile-auth";
import { getAssignedClassSubjects } from "@/lib/role-filter";
import { getStudentsStats, getOverallMetrics } from "@/lib/teacher/data";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const session = await getAuthUserUniversal(req);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role !== "teacher" && session.role !== "principal") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q") || "";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const sort = searchParams.get("sort") || "name_asc";
    const take = 20;
    const skip = (page - 1) * take;

    const assignedClassSubjects = await getAssignedClassSubjects({
      id: session.userId,
      role: session.role,
      schoolId: session.schoolId,
    });

    const csIds = assignedClassSubjects.map((a) => a.class_subject_id);

    if (csIds.length === 0) {
      return NextResponse.json({
        students: [],
        totalStudents: 0,
        avgAccuracy: 0,
        totalProgress: 0,
        page,
        totalPages: 0,
      });
    }

    const whereCondition: Prisma.UserWhereInput = {
      role: "student",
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

    const [totalStudents, students, allEnrolledStudents] = await Promise.all([
      prisma.user.count({ where: whereCondition }),
      prisma.user.findMany({
        where: whereCondition,
        select: {
          id: true,
          login_id: true,
          name: true,
          email: true,
          user_class_subject: {
            where: { class_subject_id: { in: csIds } },
            select: {
              class_subject: { select: { class: { select: { name: true } } } },
            },
            take: 1,
          },
        },
        orderBy: { name: "asc" },
      }),
      prisma.user.findMany({
        where: {
          role: "student",
          school_id: session.schoolId,
          user_class_subject: { some: { class_subject_id: { in: csIds } } },
        },
        select: { id: true },
      }),
    ]);

    const studentIds = students.map((s) => s.id);
    const allStudentIds = allEnrolledStudents.map((s) => s.id);

    const [{ accMap, progMap }, metrics] = await Promise.all([
      getStudentsStats({ studentIds, csIds }),
      getOverallMetrics({ studentIds: allStudentIds, csIds }),
    ]);

    let studentStats = students.map((student) => ({
      id: student.id,
      loginId: student.login_id,
      name: student.name,
      email: student.email,
      className: student.user_class_subject[0]?.class_subject?.class?.name ?? null,
      accuracy: accMap.get(student.id) || 0,
      progress: progMap.get(student.id) || 0,
    }));

    // Sort
    studentStats = studentStats.sort((a, b) => {
      switch (sort) {
        case "accuracy_asc": return a.accuracy - b.accuracy;
        case "accuracy_desc": return b.accuracy - a.accuracy;
        case "progress_asc": return a.progress - b.progress;
        case "progress_desc": return b.progress - a.progress;
        case "name_desc": return b.name.localeCompare(a.name);
        default: return a.name.localeCompare(b.name);
      }
    });

    const studentsPage = studentStats.slice(skip, skip + take);

    return NextResponse.json({
      students: studentsPage,
      totalStudents,
      avgAccuracy: metrics.avgAccuracy,
      totalProgress: metrics.totalProgress,
      page,
      totalPages: Math.ceil(totalStudents / take),
    });
  } catch (err) {
    console.error("[teacher-dashboard/students] Error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
