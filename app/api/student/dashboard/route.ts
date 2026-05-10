import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import jwt from "jsonwebtoken";
import { logger } from "@/lib/logger";

interface JwtPayload {
  userId: number;
  schoolId: number;
  role: string;
}

function getTokenFromRequest(req: NextRequest): JwtPayload | null {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7);
  try {
    return jwt.verify(token, process.env.AUTH_SECRET!) as JwtPayload;
  } catch {
    return null;
  }
}

// XP-based level system
function computeLevel(xp: number) {
  const thresholds = [
    { level: 1, title: "Beginner", nextTitle: "Knowledge Seeker", required: 100 },
    { level: 2, title: "Knowledge Seeker", nextTitle: "Smart Learner", required: 500 },
    { level: 3, title: "Smart Learner", nextTitle: "Scholar", required: 1500 },
    { level: 4, title: "Scholar", nextTitle: "Expert", required: 3000 },
    { level: 5, title: "Expert", nextTitle: "Master", required: 6000 },
    { level: 6, title: "Master", nextTitle: "Legend", required: 10000 },
    { level: 7, title: "Legend", nextTitle: null, required: null },
  ];
  for (let i = thresholds.length - 1; i >= 0; i--) {
    if (xp >= (i === 0 ? 0 : thresholds[i - 1].required!)) {
      const t = thresholds[i];
      return {
        level: t.level,
        title: t.title,
        nextTitle: t.nextTitle,
        requiredForNext: t.required ? t.required - xp : null,
      };
    }
  }
  return { level: 1, title: "Beginner", nextTitle: "Knowledge Seeker", requiredForNext: 100 - xp };
}

const SUBJECT_COLORS = ["#7C3AED", "#F59E0B", "#10B981", "#3B82F6", "#EF4444", "#8B5CF6"];

export async function GET(req: NextRequest) {
  const payload = getTokenFromRequest(req);
  if (!payload) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const studentId = payload.userId;

  try {
    const now = new Date();
    const todayUTC = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const yesterdayUTC = new Date(todayUTC);
    yesterdayUTC.setUTCDate(yesterdayUTC.getUTCDate() - 1);
    const fourteenDaysAgoUTC = new Date(todayUTC);
    fourteenDaysAgoUTC.setUTCDate(fourteenDaysAgoUTC.getUTCDate() - 13);

    const [
      user,
      gamification,
      accuracy,
      progress,
      subjectXp,
      todayRevisions,
      backlogs,
      weakTopics,
      subjectWise,
      dailyActivity,
    ] = await Promise.all([
      // 1. User
      prisma.user.findUnique({
        where: { id: studentId },
        select: { name: true, login_id: true },
      }),

      // 2. Gamification state
      prisma.studentGamificationState.findUnique({
        where: { student_id: studentId },
        select: { total_xp: true, current_streak: true, longest_streak: true, streak_freeze: true, last_active_date: true },
      }),

      // 3. Average accuracy
      prisma.studentTopicProgress.aggregate({
        where: { student_id: studentId },
        _avg: { accuracy: true },
      }),

      // 4. Page progress (for overall progress %)
      (async () => {
        const [completed, total] = await Promise.all([
          prisma.studentPageProgress.count({ where: { student_id: studentId, is_completed: true } }),
          prisma.studentPageProgress.count({ where: { student_id: studentId } }),
        ]);
        return { completed, total };
      })(),

      // 5. Subject XP breakdown (pie chart)
      prisma.studentClassSubjectXp.findMany({
        where: { student_id: studentId },
        include: { class_subject: { include: { subject: { select: { name: true } } } } },
        orderBy: { xp: "desc" },
        take: 6,
      }),

      // 6. Today's revisions (next_revision_at == today exactly)
      prisma.studentTopicRevision.findMany({
        where: { student_id: studentId, next_revision_at: todayUTC },
        include: {
          topic: {
            include: {
              chapter: {
                include: { book: { include: { class_subject: { include: { subject: { select: { name: true } } } } } } },
              },
            },
          },
        },
        orderBy: { next_revision_at: "asc" },
      }),

      // 7. Backlogs (overdue: next_revision_at < today)
      prisma.studentTopicRevision.findMany({
        where: { student_id: studentId, next_revision_at: { lt: todayUTC } },
        include: {
          topic: {
            include: {
              chapter: {
                include: { book: { include: { class_subject: { include: { subject: { select: { name: true } } } } } } },
              },
            },
          },
        },
        orderBy: { next_revision_at: "asc" },
      }),

      // 8. Weak topics (accuracy < 80)
      prisma.studentTopicProgress.findMany({
        where: { student_id: studentId, accuracy: { lt: 80 } },
        orderBy: { accuracy: "asc" },
        take: 5,
        include: { topic: true },
      }),

      // 9. Subject-wise accuracy & progress
      (async () => {
        const subjects = await prisma.userClassSubject.findMany({
          where: { user_id: studentId },
          select: { class_subject_id: true, class_subject: { select: { subject: { select: { name: true } } } } },
        });
        const topicProgress = await prisma.studentTopicProgress.findMany({
          where: { student_id: studentId },
          select: { class_subject_id: true, accuracy: true },
        });
        const completedPages = await prisma.studentPageProgress.findMany({
          where: { student_id: studentId, is_completed: true },
          select: { class_subject_id: true },
        });
        const totalPages = await prisma.page.findMany({
          select: { topic: { select: { chapter: { select: { book: { select: { class_subject_id: true } } } } } } },
        });

        const accMap: Record<number, { total: number; count: number }> = {};
        topicProgress.forEach((r) => {
          if (!accMap[r.class_subject_id]) accMap[r.class_subject_id] = { total: 0, count: 0 };
          accMap[r.class_subject_id].total += r.accuracy ? Number(r.accuracy) : 0;
          accMap[r.class_subject_id].count += 1;
        });
        const completedMap: Record<number, number> = {};
        completedPages.forEach((r) => { completedMap[r.class_subject_id] = (completedMap[r.class_subject_id] ?? 0) + 1; });
        const totalMap: Record<number, number> = {};
        totalPages.forEach((r) => {
          const csId = r.topic.chapter.book.class_subject_id;
          totalMap[csId] = (totalMap[csId] ?? 0) + 1;
        });

        return subjects.map((s) => {
          const csId = s.class_subject_id;
          const acc = accMap[csId];
          const total = totalMap[csId] ?? 0;
          const done = completedMap[csId] ?? 0;
          return {
            subject: s.class_subject.subject.name,
            accuracy: acc && acc.count > 0 ? Math.round(acc.total / acc.count) : 0,
            progress: total === 0 ? 0 : Math.round((done / total) * 100),
          };
        });
      })(),

      // 10. Daily activity (last 14 days)
      prisma.studentDailyActivity.findMany({
        where: { student_id: studentId, activity_date: { gte: fourteenDaysAgoUTC, lte: todayUTC } },
        select: { activity_date: true, topics_done: true, revisions_done: true, quizzes_completed: true, xp_earned: true },
        orderBy: { activity_date: "asc" },
      }),
    ]);

    // Build 14-day activity array
    const rowMap = new Map(dailyActivity.map((r) => [r.activity_date.toISOString().slice(0, 10), r]));
    const activityData = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(fourteenDaysAgoUTC);
      d.setUTCDate(d.getUTCDate() + i);
      const key = d.toISOString().slice(0, 10);
      const row = rowMap.get(key);
      const labelDate = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
      return {
        date: key,
        label: labelDate.toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
        topics: row?.topics_done ?? 0,
        revisions: row?.revisions_done ?? 0,
        quizzes: row?.quizzes_completed ?? 0,
        xp: row?.xp_earned ?? 0,
      };
    });

    const totalXp = gamification?.total_xp ?? 0;
    const levelInfo = computeLevel(totalXp);
    const overallProgress = progress.total === 0 ? 0 : Math.round((progress.completed / progress.total) * 100);
    const overallAccuracy = Math.round(Number(accuracy._avg.accuracy ?? 0));

    // Build week calendar (last 7 days, Mon-Sun)
    const weekDays: { label: string; date: string; active: boolean }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(todayUTC);
      d.setUTCDate(d.getUTCDate() - i);
      const key = d.toISOString().slice(0, 10);
      weekDays.push({
        label: d.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }).slice(0, 2),
        date: key,
        active: rowMap.has(key) && (rowMap.get(key)!.topics_done > 0 || rowMap.get(key)!.revisions_done > 0),
      });
    }

    logger.info(`[Mobile Dashboard] Fetched successfully for student ${studentId}`);

    return NextResponse.json({
      ok: true,
      data: {
        student: {
          name: user?.name ?? "Student",
          loginId: user?.login_id ?? "",
          xp: totalXp,
          streak: gamification?.current_streak ?? 0,
          longestStreak: gamification?.longest_streak ?? 0,
          streakFreeze: gamification?.streak_freeze ?? 0,
          lastActiveDate: gamification?.last_active_date?.toISOString() ?? null,
        },
        level: levelInfo,
        stats: {
          overallProgress,
          overallAccuracy,
          totalXp,
        },
        weekDays,
        activityData,
        subjectFocus: subjectXp.map((s, i) => ({
          subject: s.class_subject.subject.name,
          xp: s.xp,
          color: SUBJECT_COLORS[i % SUBJECT_COLORS.length],
        })),
        subjectPerformance: subjectWise,
        todayRevisions: todayRevisions.map((r) => ({
          id: r.id,
          title: r.topic.title,
          subjectName: r.topic.chapter.book.class_subject.subject.name,
          revisionCount: r.revision_counter,
          nextRevisionDate: r.next_revision_at.toISOString(),
        })),
        backlogs: backlogs.map((r) => ({
          id: r.id,
          title: r.topic.title,
          subjectName: r.topic.chapter.book.class_subject.subject.name,
          revisionCount: r.revision_counter,
          dueDate: r.next_revision_at.toISOString(),
          overdueSince: r.next_revision_at.toISOString(),
        })),
        weakTopics: weakTopics.map((t) => ({
          id: t.topic_id,
          title: t.topic.title,
          accuracy: t.accuracy ? Math.round(Number(t.accuracy)) : 0,
        })),
      },
    });
  } catch (error) {
    logger.error("[Mobile Dashboard] Error:", error as any);
    return NextResponse.json({ ok: false, error: "Failed to load dashboard data" }, { status: 500 });
  }
}