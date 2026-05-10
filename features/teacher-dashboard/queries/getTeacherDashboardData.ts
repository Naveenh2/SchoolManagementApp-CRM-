import { prisma } from "@/lib/prisma";
import { TeacherDashboardData } from "../types/dashboard-types";
import { getAssignedClassSubjects } from "@/lib/role-filter";

export async function getTeacherDashboardData(
  userId: number,
  schoolId: number,
  filterClassId?: number,
  filterSubjectId?: number
): Promise<TeacherDashboardData> {
  const userRow = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      role: true,
    },
  });

  const teacherName = userRow?.name || "User";
  const userRole = userRow?.role || "teacher";

  const assignedRaw = await getAssignedClassSubjects({
    id: userId,
    role: userRole,
    schoolId,
  });

  // All assigned cs ids (needed for dropdowns)
  const allAssignedCsIds = assignedRaw.map((a) => a.class_subject_id);

  // Apply class/subject filter to narrow cs ids
  let filteredCsIds = allAssignedCsIds;
  if (filterClassId || filterSubjectId) {
    filteredCsIds = assignedRaw
      .filter((a) => {
        const matchClass = filterClassId ? a.class_subject.class.id === filterClassId : true;
        const matchSubject = filterSubjectId ? a.class_subject.subject.id === filterSubjectId : true;
        return matchClass && matchSubject;
      })
      .map((a) => a.class_subject_id);
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [
    totalStudents,
    studentCounts,
    topicAccuracy,
    completedPages,
    totalPagesPerCsId,
    activeStudentsToday,
    topStudentsData,
    recentActivityData,
    topicAccuracyPerTopic,
    globalAccuracyRaw,
    underperformingAggregation
  ] = await Promise.all([
    prisma.user.count({
      where: {
        role: "student",
        school_id: schoolId,
        user_class_subject: { some: { class_subject_id: { in: filteredCsIds } } },
      },
    }),
    prisma.userClassSubject.groupBy({
      by: ["class_subject_id"],
      where: {
        class_subject_id: { in: filteredCsIds },
        user: { role: "student", school_id: schoolId },
      },
      _count: { user_id: true },
    }),
    prisma.studentTopicProgress.groupBy({
      by: ["class_subject_id"],
      where: {
        class_subject_id: { in: filteredCsIds },
        student: { school_id: schoolId, role: "student" },
      },
      _avg: { accuracy: true },
    }),
    prisma.studentPageProgress.groupBy({
      by: ["class_subject_id"],
      where: {
        class_subject_id: { in: filteredCsIds },
        student: { school_id: schoolId, role: "student" },
        is_completed: true,
      },
      _count: { page_id: true },
    }),
    prisma.page.findMany({
      where: { topic: { chapter: { book: { class_subject_id: { in: filteredCsIds } } } } },
      select: {
        topic: {
          select: { chapter: { select: { book: { select: { class_subject_id: true } } } } },
        },
      },
    }),
    prisma.studentGamificationState.count({
      where: {
        user: {
          role: "student",
          school_id: schoolId,
          user_class_subject: { some: { class_subject_id: { in: filteredCsIds } } },
        },
        last_active_date: { gte: todayStart },
      },
    }),
    // Aggregate Top students by summed XP across filtered subjects
    prisma.studentClassSubjectXp.groupBy({
      by: ["student_id"],
      where: {
        class_subject_id: { in: filteredCsIds },
        student: { role: "student", school_id: schoolId },
      },
      _sum: { xp: true },
      orderBy: { _sum: { xp: "desc" } },
      take: 5,
    }),
    prisma.studentPageProgress.findMany({
      where: {
        class_subject_id: { in: filteredCsIds },
        student: { school_id: schoolId, role: "student" },
        is_completed: true,
      },
      orderBy: { completed_at: "desc" },
      take: 5,
      select: {
        page_id: true,
        student_id: true,
        completed_at: true,
        student: { select: { name: true } },
        page: { select: { topic: { select: { title: true } } } },
      },
    }),
    prisma.studentTopicProgress.groupBy({
      by: ["topic_id", "class_subject_id"],
      where: {
        class_subject_id: { in: filteredCsIds },
        student: { school_id: schoolId, role: "student" },
      },
      _avg: { accuracy: true },
    }),
    prisma.studentTopicProgress.aggregate({
      where: {
        class_subject_id: { in: filteredCsIds },
        student: { school_id: schoolId, role: "student" },
      },
      _avg: { accuracy: true }
    }),
    prisma.studentClassSubjectXp.groupBy({
      by: ["student_id"],
      where: {
        class_subject_id: { in: filteredCsIds },
        student: { role: "student", school_id: schoolId },
      },
      _sum: { xp: true },
      orderBy: { _sum: { xp: "asc" } },
      take: 5,
    }),
  ]);

  const overallAccuracy = globalAccuracyRaw._avg.accuracy ? Math.round(Number(globalAccuracyRaw._avg.accuracy)) : 0;
  // --- Maps ---
  const totalPagesMap: Record<number, number> = {};
  for (const p of totalPagesPerCsId) {
    const csId = p.topic.chapter.book.class_subject_id;
    totalPagesMap[csId] = (totalPagesMap[csId] || 0) + 1;
  }

  const accuracyMap: Record<number, number> = {};
  for (const a of topicAccuracy) {
    accuracyMap[a.class_subject_id] = a._avg.accuracy ? Number(a._avg.accuracy) : 0;
  }

  const completedPagesMap: Record<number, number> = {};
  for (const c of completedPages) {
    completedPagesMap[c.class_subject_id] = c._count.page_id;
  }

  // Use filteredCsIds to build assignedSubjects
  const filteredRaw = assignedRaw.filter((a) => filteredCsIds.includes(a.class_subject_id));
  const assignedSubjects = filteredRaw.map((assignment) => {
    const cs = assignment.class_subject;
    const studentCountRecord = studentCounts.find(
      (s) => s.class_subject_id === assignment.class_subject_id
    );
    const studentCount = studentCountRecord?._count.user_id || 0;

    const accuracy = accuracyMap[assignment.class_subject_id] || 0;
    let progress = 0;
    const possiblePages = (totalPagesMap[assignment.class_subject_id] || 0) * studentCount;
    const completedPgs = completedPagesMap[assignment.class_subject_id] || 0;
    if (possiblePages > 0) {
      progress = Math.round((completedPgs / possiblePages) * 100);
    }

    return {
      id: assignment.class_subject_id,
      class_subject_id: assignment.class_subject_id,
      student_count: studentCount,
      accuracy: Math.round(accuracy),
      progress,
      class: { id: cs.class.id, name: cs.class.name },
      subject: { id: cs.subject.id, name: cs.subject.name },
    };
  });

  // --- Unique classes and subjects ---
  const uniqueClassesMap = new Map<number, { id: number; name: string; accSum: number; progSum: number; count: number }>();
  const uniqueSubjectsMap = new Map<number, { id: number; name: string; accSum: number; progSum: number; count: number }>();

  for (const assignment of assignedSubjects) {
    if (!uniqueClassesMap.has(assignment.class.id)) {
      uniqueClassesMap.set(assignment.class.id, { id: assignment.class.id, name: assignment.class.name, accSum: 0, progSum: 0, count: 0 });
    }
    const cls = uniqueClassesMap.get(assignment.class.id)!;
    cls.accSum += assignment.accuracy;
    cls.progSum += assignment.progress;
    cls.count += 1;

    if (!uniqueSubjectsMap.has(assignment.subject.id)) {
      uniqueSubjectsMap.set(assignment.subject.id, { id: assignment.subject.id, name: assignment.subject.name, accSum: 0, progSum: 0, count: 0 });
    }
    const sub = uniqueSubjectsMap.get(assignment.subject.id)!;
    sub.accSum += assignment.accuracy;
    sub.progSum += assignment.progress;
    sub.count += 1;
  }

  // Ensure dropdown options contain ALL assigned classes/subjects (not just filtered ones)
  for (const a of assignedRaw) {
    if (!uniqueClassesMap.has(a.class_subject.class.id)) {
      uniqueClassesMap.set(a.class_subject.class.id, {
        id: a.class_subject.class.id,
        name: a.class_subject.class.name,
        accSum: 0,
        progSum: 0,
        count: 0,
      });
    }
    if (!uniqueSubjectsMap.has(a.class_subject.subject.id)) {
      uniqueSubjectsMap.set(a.class_subject.subject.id, {
        id: a.class_subject.subject.id,
        name: a.class_subject.subject.name,
        accSum: 0,
        progSum: 0,
        count: 0,
      });
    }
  }

  const uniqueClasses = Array.from(uniqueClassesMap.values()).map((c) => ({
    id: c.id,
    name: c.name,
    accuracy: c.count > 0 ? Math.round(c.accSum / c.count) : 0,
    progress: c.count > 0 ? Math.round(c.progSum / c.count) : 0,
  }));

  const uniqueSubjects = Array.from(uniqueSubjectsMap.values()).map((s) => ({
    id: s.id,
    name: s.name,
    accuracy: s.count > 0 ? Math.round(s.accSum / s.count) : 0,
    progress: s.count > 0 ? Math.round(s.progSum / s.count) : 0,
  }));

  // 3. XP Rank processing (requires fetching names for top/bottom students)
  const allXpStudentIds = Array.from(new Set([
    ...topStudentsData.map(s => s.student_id),
    ...underperformingAggregation.map(s => s.student_id)
  ]));

  const studentDetails = await prisma.user.findMany({
    where: { id: { in: allXpStudentIds } },
    select: { id: true, name: true }
  });
  const studentNameMap = new Map(studentDetails.map(u => [u.id, u.name]));

  const topStudents = topStudentsData.map((s) => {
    let className = "All Classes";
    let subjectName = "All Subjects";

    if (filterClassId) {
      const match = assignedRaw.find(a => a.class_subject.class.id === filterClassId);
      className = match?.class_subject.class.name || `Class ${filterClassId}`;
    }

    if (filterSubjectId) {
      const match = assignedRaw.find(a => a.class_subject.subject.id === filterSubjectId);
      subjectName = match?.class_subject.subject.name || `Subject ${filterSubjectId}`;
    }

    return {
      id: s.student_id,
      name: studentNameMap.get(s.student_id) || "Unknown",
      totalXp: s._sum.xp || 0,
      className,
      subjectName,
    };
  });

  const underperformingStudents = underperformingAggregation.map((s) => {
    let className = "All Classes";
    let subjectName = "All Subjects";

    if (filterClassId) {
      const match = assignedRaw.find(a => a.class_subject.class.id === filterClassId);
      className = match?.class_subject.class.name || `Class ${filterClassId}`;
    }

    if (filterSubjectId) {
      const match = assignedRaw.find(a => a.class_subject.subject.id === filterSubjectId);
      subjectName = match?.class_subject.subject.name || `Subject ${filterSubjectId}`;
    }

    return {
      id: s.student_id,
      name: studentNameMap.get(s.student_id) || "Unknown",
      totalXp: s._sum.xp || 0,
      className,
      subjectName,
    };
  });

  // --- Recent Activity ---
  const recentActivity = recentActivityData.map((r) => ({
    id: `${r.student_id}-${r.page_id}-${r.completed_at?.getTime() || 0}`,
    studentName: r.student.name,
    action: "completed",
    target: r.page.topic.title,
    timestamp: r.completed_at,
  }));

  // --- Weak Topics ---
  const validTopics = topicAccuracyPerTopic.filter((t) => t._avg.accuracy != null && Math.round(Number(t._avg.accuracy)) < 80);
  validTopics.sort((a, b) => Number(a._avg.accuracy) - Number(b._avg.accuracy));
  const bottom5Topics = validTopics.slice(0, 5);

  const bottomTopicIds = bottom5Topics.map((t) => t.topic_id);
  const topicDetails = await prisma.topic.findMany({
    where: { id: { in: bottomTopicIds } },
    select: { id: true, title: true },
  });
  const topicMap = new Map(topicDetails.map((t) => [t.id, t.title]));

  const weakTopics = bottom5Topics.map((wt) => {
    const cs = assignedSubjects.find((a) => a.class_subject_id === wt.class_subject_id);
    return {
      id: wt.topic_id,
      title: topicMap.get(wt.topic_id) || `Topic ${wt.topic_id}`,
      accuracy: Math.round(Number(wt._avg.accuracy)),
      className: cs?.class.name || "Unknown Class",
      subjectName: cs?.subject.name || "Unknown Subject",
    };
  });

  return {
    teacherName,
    totalEnrolledStudents: totalStudents,
    assignedSubjects,
    uniqueClasses,
    uniqueSubjects,
    activeStudentsToday,
    topStudents,
    underperformingStudents,
    weakTopics,
    recentActivity,
    overallAccuracy,
  };
}
