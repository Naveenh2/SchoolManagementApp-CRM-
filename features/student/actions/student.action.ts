"use server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function getStudentAccuracyAndProgress(studentId: number) {
  const [accuracy, progress] = await Promise.all([
    prisma.studentTopicProgress.aggregate({
      where: {
        student_id: studentId,
      },
      _avg: { accuracy: true },
    }),

    (async () => {
      const completed = await prisma.studentPageProgress.count({
        where: {
          student_id: studentId,
          is_completed: true,
        },
      });

      const total = await prisma.studentPageProgress.count({
        where: {
          student_id: studentId,
        },
      });

      return { completed, total };
    })(),
  ]);

  const avgAccuracy = accuracy._avg.accuracy ? Number(accuracy._avg.accuracy) : 0;

  return {
    overallAccuracy: Math.round(avgAccuracy),
    overallProgress:
      progress.total === 0 ? 0 : Math.round((progress.completed / progress.total) * 100),
  };
}
export async function getStudentXpAndStreak(studentId: number) {
  const gamificationState = await prisma.studentGamificationState.findUnique({
    where: {
      student_id: studentId,
    },
    select: {
      total_xp: true,
      current_streak: true,
      last_active_date: true,
      streak_freeze: true,
      longest_streak: true,
      pending_missing_days: true,
      recoverable_streak: true,
    },
  });

  const totalXp = gamificationState?.total_xp ?? 0;

  return {
    /** `StudentGamificationState.total_xp` (login + learning payouts). */
    totalXp,
    globalXp: totalXp,
    currentStreak: gamificationState?.current_streak ?? 0,
    lastActiveDate: gamificationState?.last_active_date ?? null,
    streakFreeze: gamificationState?.streak_freeze ?? 1,
    longestStreak: gamificationState?.longest_streak ?? 1,
    pendingMissingDays: gamificationState?.pending_missing_days ?? 0,
    recoverableStreak: gamificationState?.recoverable_streak ?? 0,
  };
}

export async function getWeakTopics(studentId: number) {
  const lowestTopics = await prisma.studentTopicProgress.findMany({
    where: {
      student_id: studentId,
      accuracy: {
        lt: 80,
      },
    },
    orderBy: {
      accuracy: "asc",
    },
    take: 3,
    include: {
      topic: true,
    },
  });

  return lowestTopics
    .map((t) => ({
      ...t,
      accuracy: t.accuracy ? Math.round(Number(t.accuracy)) : 0,
    }))
    .filter((t) => t.accuracy < 80);
}

export type RevisionTopic = {
  topic: {
    title: string;
    id: number;
    chapter_id: number;
    order_no: number | null;
    summary: string | null;
    curr_version: number;
  };
} & {
  id: number;
  student_id: number;
  topic_id: number;
  current_interval_in_days: number;
  last_revision_at: Date;
  next_revision_at: Date;
  revision_counter: number;
};

export async function getRevisionTopics(studentId: number): Promise<RevisionTopic[]> {
  const revisionTopics = await prisma.studentTopicRevision.findMany({
    where: {
      student_id: studentId,
      next_revision_at: {
        lte: new Date(),
      },
    },
    include: {
      topic: true,
    },
  });

  return revisionTopics;
}

export async function getSubjectWiseAccuracyAndProgress(studentId: number) {
  const [subjects, topicProgress, completedPages, pages] = await Promise.all([
    // Subjects assigned to student
    prisma.userClassSubject.findMany({
      where: {
        user_id: studentId,
      },
      select: {
        class_subject_id: true,
        class_subject: {
          select: {
            subject: {
              select: { name: true },
            },
          },
        },
      },
    }),

    // Topic accuracy
    prisma.studentTopicProgress.findMany({
      where: {
        student_id: studentId,
      },
      select: {
        class_subject_id: true,
        accuracy: true,
      },
    }),

    // Completed pages
    prisma.studentPageProgress.findMany({
      where: {
        student_id: studentId,
        is_completed: true,
      },
      select: {
        class_subject_id: true,
      },
    }),

    // Total pages (via relation)
    prisma.page.findMany({
      select: {
        topic: {
          select: {
            chapter: {
              select: {
            book: {
              select: {
                class_subject_id: true,
                  },
                },
              },
            },
          },
        },
      },
    }),
  ]);

  // ---------- Accuracy Map ----------
  const accuracyMap: Record<number, { total: number; count: number }> = {};

  topicProgress.forEach((row) => {
    const csId = row.class_subject_id;

    if (!accuracyMap[csId]) {
      accuracyMap[csId] = { total: 0, count: 0 };
    }

    const accuracy = row.accuracy === null || row.accuracy === undefined ? 0 : Number(row.accuracy);

    accuracyMap[csId].total += accuracy;
    accuracyMap[csId].count += 1;
  });

  // ---------- Completed Pages Map ----------
  const completedPagesMap: Record<number, number> = {};

  completedPages.forEach((row) => {
    const csId = row.class_subject_id;
    completedPagesMap[csId] = (completedPagesMap[csId] ?? 0) + 1;
  });

  // ---------- Total Pages Map ----------
  const totalPagesMap: Record<number, number> = {};

  pages.forEach((row) => {
    const csId = row.topic.chapter.book.class_subject_id;
    totalPagesMap[csId] = (totalPagesMap[csId] ?? 0) + 1;
  });

  // ---------- Final Result ----------
  const result = subjects.map((sub) => {
    const csId = sub.class_subject_id;

    const accuracyEntry = accuracyMap[csId];
    const totalPages = totalPagesMap[csId] ?? 0;
    const completed = completedPagesMap[csId] ?? 0;

    const accuracy =
      accuracyEntry && accuracyEntry.count > 0
        ? Math.round(accuracyEntry.total / accuracyEntry.count)
        : 0;

    const progress = totalPages === 0 ? 0 : Math.round((completed / totalPages) * 100);

    return {
      subject: sub.class_subject.subject.name,
      accuracy,
      progress,
    };
  });

  return result;
}

export async function getDailyActivityData(studentId: number) {
  const now = new Date();
  // Create UTC date strictly representing today's local date to align with DB @db.Date
  const todayUTC = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

  const fourteenDaysAgoUTC = new Date(todayUTC);
  fourteenDaysAgoUTC.setUTCDate(fourteenDaysAgoUTC.getUTCDate() - 13); // 14 days inclusive

  const rows = await prisma.studentDailyActivity.findMany({
    where: {
      student_id: studentId,
      activity_date: {
        gte: fourteenDaysAgoUTC,
        lte: todayUTC,
      },
    },
    select: {
      activity_date: true,
      topics_done: true,
      revisions_done: true,
      quizzes_completed: true,
      xp_earned: true,
    },
    orderBy: { activity_date: "asc" },
  });

  // Prisma returns @db.Date as UTC midnight.
  // Using .toISOString().slice(0, 10) correctly yields 'YYYY-MM-DD' that matches exactly.
  const rowMap = new Map(
    rows.map((r) => [r.activity_date.toISOString().slice(0, 10), r])
  );

  const result: {
    date: string;
    label: string;
    topics: number;
    tasks: number;
    mcq: number;
    xp: number;
  }[] = [];

  for (let i = 0; i < 14; i++) {
    const d = new Date(fourteenDaysAgoUTC);
    d.setUTCDate(d.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    const row = rowMap.get(key);

    // Provide localized label ensuring it interprets the exact 'YYYY-MM-DD' block locally
    const labelDate = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

    result.push({
      date: key,
      label: labelDate.toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
      topics: row?.topics_done ?? 0,
      tasks: row?.revisions_done ?? 0,
      mcq: row?.quizzes_completed ?? 0,
      xp: row?.xp_earned ?? 0,
    });
  }

  return result;
}

export async function getSubjectXpDistribution(studentId: number) {
  const subjectXps = await prisma.studentClassSubjectXp.findMany({
    where: { student_id: studentId },
    include: {
      class_subject: {
        include: {
          subject: true,
        },
      },
    },
    orderBy: { xp: "desc" },
  });

  const totalXp = subjectXps.reduce((acc, curr) => acc + curr.xp, 0);

  return subjectXps
    .filter((s) => s.xp > 0)
    .map((s) => ({
      subject: s.class_subject.subject.name,
      xp: s.xp,
      percentage: totalXp > 0 ? Math.round((s.xp / totalXp) * 100) : 0,
    }));
}

/**
 * Fetches books, chapters, and topics that have been 100% completed by the student.
 * AND ensures the topics have at least one active practice question available.
 */
export async function getCompletedBooksAndTopics() {
  const session = await getAuthUser();
  if (!session) throw new Error("Unauthorized");
  const { userId: studentId } = session;

  /**
   * Performance Strategy: Consolidated Nested Fetch
   * Reduces database round-trips from 3 to 1 by using a deeply nested query.
   * This handles the hierarchy, completion filtering, and question data in one hit.
   */

  // Completion Filter - Shared logic
  const topicFilter = {
    questions: { some: { is_active: true } },
    page: {
      some: { is_published: true }, // Topic must have published content
      none: {
        is_published: true,
        page_progress: {
          none: { student_id: studentId, is_completed: true },
        },
      },
    },
  };

  const rawBooks = await prisma.book.findMany({
    where: {
      chapters: {
        some: {
          topics: {
            some: topicFilter,
          },
        },
      },
    },
    include: {
      chapters: {
        where: {
          topics: {
            some: topicFilter,
          },
        },
        include: {
          topics: {
            where: topicFilter,
            include: {
              questions: {
                where: { is_active: true },
                select: { type: true },
              },
            },
          },
        },
      },
    },
    orderBy: { order_no: "asc" },
  });

  // Map to the required frontend structure with in-memory counting
  const enrichedBooks = rawBooks.map((book) => ({
    id: book.id,
    title: book.title,
    class_subject_id: book.class_subject_id,
    chapters: book.chapters.map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      topics: chapter.topics.map((topic) => {
        // Count question types from the fetched list
        const counts: Record<string, number> = { MCQ: 0, MSQ: 0, TRUE_FALSE: 0 };
        topic.questions.forEach((q) => {
          if (q.type in counts) counts[q.type]++;
        });
        
        const total = topic.questions.length;
        
        return {
          id: topic.id,
          title: topic.title,
          questionCounts: counts,
          _count: { questions: total }, // Keep for frontend compatibility
        };
      }),
    })),
  }));

  return enrichedBooks;
}

export async function getStudentAvatar(studentId: number) {
  const user = await prisma.user.findUnique({
    where: { id: studentId },
    select: { name: true, avatar_id: true, avatar: { select: { imageUrl: true } } },
  });
  return { avatarUrl: user?.avatar?.imageUrl ?? null, avatarId: user?.avatar_id ?? null, name: user?.name ?? "" };
}