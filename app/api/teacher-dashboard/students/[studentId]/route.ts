import { NextRequest, NextResponse } from "next/server";
import { getAuthUserUniversal } from "@/lib/auth/mobile-auth";
import { getAssignedClassSubjects } from "@/lib/role-filter";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ studentId: string }> }
) {
  try {
    const session = await getAuthUserUniversal(req);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role !== "teacher" && session.role !== "principal") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { studentId: studentIdStr } = await params;
    const studentId = Number(studentIdStr);
    if (isNaN(studentId)) return NextResponse.json({ error: "Invalid student ID" }, { status: 400 });

    const assignedClassSubjects = await getAssignedClassSubjects({
      id: session.userId,
      role: session.role,
      schoolId: session.schoolId,
    });

    const allCsIds = assignedClassSubjects.map((a) => a.class_subject_id);

    // Find overlapping class subjects between teacher and student
    const studentUser = await prisma.user.findUnique({
      where: { id: studentId },
      include: { user_class_subject: true },
    });

    if (!studentUser || studentUser.role !== "student") {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const studentCsIds = studentUser.user_class_subject.map((u) => u.class_subject_id);
    let csIds = allCsIds.filter((id) => studentCsIds.includes(id));
    if (csIds.length === 0) csIds = allCsIds;

    const [topicProgress, pageProgress, totalPages] = await Promise.all([
      prisma.studentTopicProgress.findMany({
        where: { student_id: studentId, class_subject_id: { in: csIds } },
      }),
      prisma.studentPageProgress.findMany({
        where: { student_id: studentId, class_subject_id: { in: csIds }, is_completed: true },
      }),
      prisma.page.count({
        where: { topic: { chapter: { book: { class_subject_id: { in: csIds } } } } },
      }),
    ]);

    const books = await prisma.book.findMany({
      where: { class_subject_id: { in: csIds } },
      include: {
        class_subject: { include: { class: true, subject: true } },
        chapters: { include: { topics: { include: { page: true } } } },
      },
    });

    const avgAccuracy =
      topicProgress.length > 0
        ? topicProgress.reduce((acc, t) => acc + (Number(t.accuracy) || 0), 0) / topicProgress.length
        : 0;

    const progressPercentage = totalPages > 0 ? (pageProgress.length / totalPages) * 100 : 0;

    const enrichedTopics = books.flatMap((b) =>
      b.chapters.flatMap((c) =>
        c.topics.map((t) => {
          const tp = topicProgress.find((p) => p.topic_id === t.id);
          const pagesCompleted = pageProgress.filter((p) =>
            t.page.some((topicPage) => topicPage.id === p.page_id)
          ).length;
          const tpPercent = t.page.length > 0 ? (pagesCompleted / t.page.length) * 100 : 0;
          return {
            id: t.id,
            title: t.title,
            bookTitle: b.title,
            chapterTitle: c.title,
            className: b.class_subject.class.name,
            subjectName: b.class_subject.subject.name,
            accuracy: Number(tp?.accuracy) || 0,
            progress: tpPercent,
            lastActive: tp?.last_activity_at ?? null,
          };
        })
      )
    );

    enrichedTopics.sort((a, b) => b.accuracy - a.accuracy);

    const weakestTopics = [...enrichedTopics]
      .filter((t) => Math.round(t.accuracy) < 80)
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 3);

    const lastActiveTime = topicProgress
      .map((t) => (t.last_activity_at ? new Date(t.last_activity_at).getTime() : 0))
      .filter((t) => t > 0);

    return NextResponse.json({
      student: {
        id: studentUser.id,
        name: studentUser.name,
        loginId: studentUser.login_id,
        email: studentUser.email,
      },
      avgAccuracy: Math.round(avgAccuracy * 10) / 10,
      progressPercentage: Math.round(progressPercentage * 10) / 10,
      topicCount: topicProgress.length,
      lastActive: lastActiveTime.length > 0 ? new Date(Math.max(...lastActiveTime)).toISOString() : null,
      weakestTopics,
      topics: enrichedTopics,
    });
  } catch (err) {
    console.error("[teacher-dashboard/students/[studentId]] Error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
