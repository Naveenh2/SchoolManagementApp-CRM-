import { NextRequest, NextResponse } from "next/server";
import { getAuthUserUniversal } from "@/lib/auth/mobile-auth";
import { getAssignedClassSubjects } from "@/lib/role-filter";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getAuthUserUniversal(req);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role !== "teacher" && session.role !== "principal") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const assignedCSubs = await getAssignedClassSubjects({
      id: session.userId,
      role: session.role,
      schoolId: session.schoolId,
    });

    const csIds = assignedCSubs.map((a) => a.class_subject_id);

    if (csIds.length === 0) {
      return NextResponse.json({ reportData: [], students: [] });
    }

    const [topicProgress, students] = await Promise.all([
      prisma.studentTopicProgress.groupBy({
        by: ["class_subject_id"],
        where: {
          class_subject_id: { in: csIds },
          student: { role: "student", school_id: session.schoolId },
        },
        _avg: { accuracy: true },
        _count: { student_id: true },
      }),
      prisma.user.findMany({
        where: {
          role: "student",
          school_id: session.schoolId,
          user_class_subject: { some: { class_subject_id: { in: csIds } } },
        },
        select: { id: true, name: true, email: true, login_id: true },
      }),
    ]);

    const reportData = assignedCSubs.map((a) => {
      const prog = topicProgress.find((t) => t.class_subject_id === a.class_subject_id);
      return {
        class_subject_id: a.class_subject_id,
        className: a.class_subject.class.name,
        subjectName: a.class_subject.subject.name,
        avgAccuracy: prog ? Math.round(Number(prog._avg.accuracy) || 0) : 0,
        studentCount: prog ? prog._count.student_id : 0,
      };
    });

    return NextResponse.json({ reportData, students });
  } catch (err) {
    console.error("[teacher-dashboard/reports] Error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
