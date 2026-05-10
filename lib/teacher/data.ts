import { prisma } from "@/lib/prisma";

export async function getStudentsStats({
  studentIds,
  csIds,
}: {
  studentIds: number[];
  csIds: number[];
}) {
  if (studentIds.length === 0 || csIds.length === 0) {
    return { accMap: new Map<number, number>(), progMap: new Map<number, number>() };
  }

  const [topicProgressMap, pageProgressMap, userEnrolledCs, totalPagesPerCs] = await Promise.all([
    prisma.studentTopicProgress.groupBy({
      by: ["student_id"],
      where: { 
        student_id: { in: studentIds }, 
        class_subject_id: { in: csIds } 
      },
      _avg: { accuracy: true }
    }),
    prisma.studentPageProgress.groupBy({
      by: ["student_id"],
      where: { 
        student_id: { in: studentIds }, 
        class_subject_id: { in: csIds }, 
        is_completed: true 
      },
      _count: { page_id: true }
    }),
    prisma.userClassSubject.findMany({
      where: { user_id: { in: studentIds }, class_subject_id: { in: csIds } },
      select: { user_id: true, class_subject_id: true }
    }),
    prisma.page.findMany({
      where: { topic: { chapter: { book: { class_subject_id: { in: csIds } } } } },
      select: { topic: { select: { chapter: { select: { book: { select: { class_subject_id: true } } } } } } },
    })
  ]);

  const totalPagesMap: Record<number, number> = {};
  for (const p of totalPagesPerCs) {
    const csId = p.topic.chapter.book.class_subject_id;
    totalPagesMap[csId] = (totalPagesMap[csId] || 0) + 1;
  }

  const studentMaxPagesMap: Record<number, number> = {};
  for (const u of userEnrolledCs) {
    studentMaxPagesMap[u.user_id] = (studentMaxPagesMap[u.user_id] || 0) + (totalPagesMap[u.class_subject_id] || 0);
  }

  const accMap = new Map(topicProgressMap.map(t => [t.student_id, Math.round(Number(t._avg?.accuracy) || 0)]));
  const progMap = new Map(pageProgressMap.map(p => [
    p.student_id, 
    Math.round((p._count?.page_id / Math.max(1, studentMaxPagesMap[p.student_id] || 1)) * 100) 
  ]));

  return { accMap, progMap };
}

export async function getOverallMetrics({
  studentIds,
  csIds,
}: {
  studentIds: number[];
  csIds: number[];
}) {
  if (studentIds.length === 0 || csIds.length === 0) {
    return { avgAccuracy: 0, totalProgress: 0 };
  }

  const [accQuery, completedPages, allUserEnrolledCs, totalPagesPerCs] = await Promise.all([
    prisma.studentTopicProgress.aggregate({
      where: {
        student_id: { in: studentIds },
        class_subject_id: { in: csIds },
      },
      _avg: { accuracy: true }
    }),
    prisma.studentPageProgress.count({
      where: {
        student_id: { in: studentIds },
        class_subject_id: { in: csIds },
        is_completed: true
      }
    }),
    prisma.userClassSubject.findMany({
      where: { user_id: { in: studentIds }, class_subject_id: { in: csIds } },
      select: { class_subject_id: true }
    }),
    prisma.page.findMany({
      where: { topic: { chapter: { book: { class_subject_id: { in: csIds } } } } },
      select: { topic: { select: { chapter: { select: { book: { select: { class_subject_id: true } } } } } } },
    })
  ]);

  const totalPagesMap: Record<number, number> = {};
  for (const p of totalPagesPerCs) {
    const csId = p.topic.chapter.book.class_subject_id;
    totalPagesMap[csId] = (totalPagesMap[csId] || 0) + 1;
  }

  let totalPossiblePages = 0;
  for (const u of allUserEnrolledCs) {
    totalPossiblePages += (totalPagesMap[u.class_subject_id] || 0);
  }

  const avgAccuracy = accQuery?._avg?.accuracy ? Math.round(Number(accQuery._avg.accuracy)) : 0;
  const totalProgress = totalPossiblePages > 0 ? Math.round((completedPages / totalPossiblePages) * 100) : 0;

  return { avgAccuracy, totalProgress };
}
