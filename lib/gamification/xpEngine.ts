import { revalidatePath, revalidateTag } from "next/cache";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { longTx, type ActivityType } from "./xp.constants";
import type { UpdateAccuracyParams } from "./xp.types";
import { getCachedXpRules, xpPoints } from "./xpRules";
import { TOPIC_QUIZ_PASS_FRACTION } from "@/lib/learning/topic-quiz-threshold";
import {
  addGamificationCalendarDays,
  gamificationCalendarDateKey,
  gamificationDateKeyFromDbDate,
  getGamificationCalendarDayRange,
} from "./gamification-calendar";

type Tx = Prisma.TransactionClient;

/**
 * Credits learning XP: increments `StudentTopicProgress.topic_xp` and `StudentGamificationState.total_xp`.
 * Leaderboard (`StudentClassSubjectXp`) is updated only by the daily rollup job.
 */
export async function creditLearningPayout(
  tx: Tx,
  params: { studentId: number; topicId: number; classSubjectId: number; delta: number },
): Promise<{ topicXp: number; totalXp: number }> {
  const { studentId, topicId, classSubjectId, delta } = params;
  if (delta === 0) {
    const tp = await tx.studentTopicProgress.findUnique({
      where: {
        student_id_topic_id: { student_id: studentId, topic_id: topicId },
      },
    });
    const gs = await tx.studentGamificationState.findUnique({
      where: { student_id: studentId },
    });
    return { topicXp: tp?.topic_xp ?? 0, totalXp: gs?.total_xp ?? 0 };
  }

  await tx.studentTopicProgress.upsert({
    where: {
      student_id_topic_id: { student_id: studentId, topic_id: topicId },
    },
    update: {
      topic_xp: { increment: delta },
      class_subject_id: classSubjectId,
    },
    create: {
      student_id: studentId,
      topic_id: topicId,
      class_subject_id: classSubjectId,
      topic_xp: Math.max(0, delta),
      last_activity_at: new Date(),
    },
  });

  if (delta < 0) {
    const tp = await tx.studentTopicProgress.findUnique({
      where: {
        student_id_topic_id: { student_id: studentId, topic_id: topicId },
      },
    });
    if (tp && tp.topic_xp < 0) {
      await tx.studentTopicProgress.update({
        where: {
          student_id_topic_id: { student_id: studentId, topic_id: topicId },
        },
        data: { topic_xp: 0 },
      });
    }
  }

  await tx.studentGamificationState.upsert({
    where: { student_id: studentId },
    update: { total_xp: { increment: delta } },
    create: {
      student_id: studentId,
      total_xp: Math.max(0, delta),
      current_streak: 0,
      longest_streak: 0,
    },
  });

  if (delta < 0) {
    const g = await tx.studentGamificationState.findUnique({
      where: { student_id: studentId },
    });
    if (g && g.total_xp < 0) {
      await tx.studentGamificationState.update({
        where: { student_id: studentId },
        data: { total_xp: 0 },
      });
    }
  }

  const tp = await tx.studentTopicProgress.findUnique({
    where: {
      student_id_topic_id: { student_id: studentId, topic_id: topicId },
    },
  });
  const gs = await tx.studentGamificationState.findUnique({
    where: { student_id: studentId },
  });
  return { topicXp: tp?.topic_xp ?? 0, totalXp: gs?.total_xp ?? 0 };
}

function revalidateLeaderboardPaths() {
  revalidatePath("/student/leaderboard");
  revalidatePath("/student/learn/leaderboard");
  // Next.js 16+: second arg must be "max" or a profile from experimental.cacheLife — not "tag".
  revalidateTag("student-subject-xp", "max");
  revalidateTag("student-global", "max");
}

function startOfLocalDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/**
 * Called when a revision session is completed (REVISION_COMPLETE XP path).
 * Increments `revisions_done` for today, then may award topic marathon (every 3rd revision today)
 * and six-day marathon (6+ consecutive gamification calendar days with ≥1 revision; repeats at 12, 18, …).
 */
async function incrementRevisionsDoneAndMaybeMarathons(
  tx: Tx,
  params: {
    studentId: number;
    today: Date;
    classSubjectId: number;
    topicId: number;
    rules: Record<string, number>;
  },
): Promise<{ extraXp: number }> {
  const { studentId, today, classSubjectId, topicId, rules } = params;

  const row = await tx.studentDailyActivity.upsert({
    where: {
      student_id_activity_date: { student_id: studentId, activity_date: today },
    },
    create: {
      student_id: studentId,
      activity_date: today,
      revisions_done: 1,
    },
    update: { revisions_done: { increment: 1 } },
    select: { revisions_done: true },
  });

  let extraXp = 0;

  if (row.revisions_done > 0 && row.revisions_done % 3 === 0) {
    const marathonXp = xpPoints(rules, "topic_marathon");
    await tx.studentXpLog.create({
      data: {
        student_id: studentId,
        activity_type: "topic_marathon",
        xp_points: marathonXp,
        class_subject_id: classSubjectId,
      },
    });
    await creditLearningPayout(tx, {
      studentId,
      topicId,
      classSubjectId,
      delta: marathonXp,
    });
    await tx.studentDailyActivity.updateMany({
      where: { student_id: studentId, activity_date: today },
      data: {
        xp_earned: { increment: marathonXp },
        topic_marathon_count: { increment: 1 },
      },
    });
    extraXp += marathonXp;
  }

  const rangeStart = addGamificationCalendarDays(today, -200);
  const activeRows = await tx.studentDailyActivity.findMany({
    where: {
      student_id: studentId,
      activity_date: { gte: rangeStart, lte: today },
      revisions_done: { gte: 1 },
    },
    select: { activity_date: true },
  });
  const activeKeys = new Set(
    activeRows.map((r) => gamificationDateKeyFromDbDate(new Date(r.activity_date))),
  );

  let streak = 0;
  for (let i = 0; i < 400; i++) {
    const d = addGamificationCalendarDays(today, -i);
    if (activeKeys.has(gamificationCalendarDateKey(d))) streak += 1;
    else break;
  }

  if (streak >= 6 && streak % 6 === 0) {
    const ref = gamificationCalendarDateKey(today);
    const existing = await tx.studentXpLog.findFirst({
      where: {
        student_id: studentId,
        activity_type: "six_day_marathon",
        reference_id: ref,
      },
    });
    if (!existing) {
      const xp = xpPoints(rules, "six_day_marathon");
      await tx.studentXpLog.create({
        data: {
          student_id: studentId,
          activity_type: "six_day_marathon",
          xp_points: xp,
          reference_id: ref,
          class_subject_id: classSubjectId,
        },
      });
      await creditLearningPayout(tx, {
        studentId,
        topicId,
        classSubjectId,
        delta: xp,
      });
      await tx.studentDailyActivity.updateMany({
        where: { student_id: studentId, activity_date: today },
        data: { xp_earned: { increment: xp } },
      });
      extraXp += xp;
    }
  }

  return { extraXp };
}

/**
 * Award XP using rows in `XpRule`. Idempotent per (student, ruleActivityType, referenceId).
 * Individual page reads do not use this — they only update progress; topic completion uses xpEngine paths.
 */
export async function awardLearningXpFromRule(params: {
  studentId: number;
  topicId: number;
  classSubjectId: number;
  /** Must match `XpRule.activity_type`. */
  ruleActivityType: string;
  referenceId: number;
}): Promise<{ awarded: boolean; xp: number }> {
  const { studentId, topicId, classSubjectId, ruleActivityType, referenceId } = params;

  const rules = await getCachedXpRules();
  const amount = rules[ruleActivityType];
  if (amount === undefined || amount === 0) {
    return { awarded: false, xp: 0 };
  }

  const dup = await prisma.studentXpLog.findFirst({
    where: {
      student_id: studentId,
      activity_type: ruleActivityType,
      reference_id: referenceId,
    },
  });
  if (dup) return { awarded: false, xp: 0 };

  const today = startOfLocalDay(new Date());

  await prisma.$transaction(
    async (tx) => {
      await tx.studentXpLog.create({
        data: {
          student_id: studentId,
          activity_type: ruleActivityType,
          xp_points: amount,
          reference_id: referenceId,
          class_subject_id: classSubjectId,
        },
      });
      await creditLearningPayout(tx, {
        studentId,
        topicId,
        classSubjectId,
        delta: amount,
      });
      await tx.studentDailyActivity.upsert({
        where: {
          student_id_activity_date: { student_id: studentId, activity_date: today },
        },
        update: { xp_earned: { increment: amount } },
        create: {
          student_id: studentId,
          activity_date: today,
          xp_earned: amount,
        },
      });
    },
    longTx,
  );

  revalidateLeaderboardPaths();
  return { awarded: true, xp: amount };
}

/**
 * Same as {@link awardLearningXpFromRule} but at most once per gamification calendar day per
 * (student, ruleActivityType, scopeId). Uses the same day boundary as revision scheduling
 * ({@link getGamificationCalendarDayRange}).
 */
export async function awardLearningXpFromRuleOncePerLocalDay(params: {
  studentId: number;
  topicId: number;
  classSubjectId: number;
  ruleActivityType: string;
  /** Stored as `reference_id` (e.g. topicId for “flashcards today”) */
  scopeId: number;
}): Promise<{ awarded: boolean; xp: number }> {
  const { studentId, topicId, classSubjectId, ruleActivityType, scopeId } = params;

  const rules = await getCachedXpRules();
  const amount = rules[ruleActivityType];
  if (amount === undefined || amount === 0) {
    return { awarded: false, xp: 0 };
  }

  const { dayStart, dayEnd } = getGamificationCalendarDayRange(new Date());
  const dup = await prisma.studentXpLog.findFirst({
    where: {
      student_id: studentId,
      activity_type: ruleActivityType,
      reference_id: scopeId,
      created_at: { gte: dayStart, lt: dayEnd },
    },
  });
  if (dup) return { awarded: false, xp: 0 };

  await prisma.$transaction(
    async (tx) => {
      await tx.studentXpLog.create({
        data: {
          student_id: studentId,
          activity_type: ruleActivityType,
          xp_points: amount,
          reference_id: scopeId,
          class_subject_id: classSubjectId,
        },
      });
      await creditLearningPayout(tx, {
        studentId,
        topicId,
        classSubjectId,
        delta: amount,
      });
      await tx.studentDailyActivity.upsert({
        where: {
          student_id_activity_date: { student_id: studentId, activity_date: dayStart },
        },
        update: { xp_earned: { increment: amount } },
        create: {
          student_id: studentId,
          activity_date: dayStart,
          xp_earned: amount,
        },
      });
      if (ruleActivityType === "REVISION_COMPLETE") {
        await incrementRevisionsDoneAndMaybeMarathons(tx, {
          studentId,
          today: dayStart,
          classSubjectId,
          topicId,
          rules,
        });
      }
    },
    longTx,
  );

  revalidateLeaderboardPaths();
  return { awarded: true, xp: amount };
}

/** Normalize stored accuracy to 0–1 (handles both 0.8 and 80). */
export function accuracyToFraction(
  accuracy: number | { toNumber: () => number } | null | undefined,
): number {
  if (accuracy == null) return 0;
  const n = typeof accuracy === "number" ? accuracy : accuracy.toNumber();
  if (Number.isNaN(n)) return 0;
  return n > 1 ? n / 100 : n;
}

export async function getClassSubjectIdForTopic(topicId: number): Promise<number | null> {
  const row = await prisma.topic.findUnique({
    where: { id: topicId },
    select: { chapter: { select: { book: { select: { class_subject_id: true } } } } },
  });
  return row?.chapter.book.class_subject_id ?? null;
}

/** Live SUM(topic_xp) for this class subject (UI). Leaderboard uses rolled-up StudentClassSubjectXp. */
export async function getLiveSubjectLearningXp(
  studentId: number,
  classSubjectId: number,
): Promise<number> {
  const agg = await prisma.studentTopicProgress.aggregate({
    where: { student_id: studentId, class_subject_id: classSubjectId },
    _sum: { topic_xp: true },
  });
  return agg._sum.topic_xp ?? 0;
}

/** @deprecated Use getLiveSubjectLearningXp — kept for call-site compatibility */
export function getSubjectXpForStudent(
  studentId: number,
  classSubjectId: number,
): Promise<number> {
  return getLiveSubjectLearningXp(studentId, classSubjectId);
}

// --- 3 consecutive MCQ correct bonus ---

async function checkThreeConsecutiveMcq(
  tx: Tx,
  studentId: number,
  activityType: ActivityType,
  today: Date,
  classSubjectId: number,
  topicId: number,
  rules: Record<string, number>,
) {
  if (activityType !== "mcq_correct") return;

  const lastThree = await tx.studentXpLog.findMany({
    where: {
      student_id: studentId,
      activity_type: "mcq_correct",
      class_subject_id: classSubjectId,
    },
    orderBy: { created_at: "desc" },
    take: 4,
  });

  if (lastThree.slice(0, 3).length < 3) return;

  const existing = await tx.studentXpLog.findFirst({
    where: {
      student_id: studentId,
      activity_type: "three_consecutive_100",
      class_subject_id: classSubjectId,
    },
  });

  if (existing) return;

  const bonusXp = xpPoints(rules, "three_consecutive_100");

  await tx.studentXpLog.create({
    data: {
      student_id: studentId,
      activity_type: "three_consecutive_100",
      xp_points: bonusXp,
      class_subject_id: classSubjectId,
    },
  });

  await creditLearningPayout(tx, {
    studentId,
    topicId,
    classSubjectId,
    delta: bonusXp,
  });

  await tx.studentDailyActivity.updateMany({
    where: { student_id: studentId, activity_date: today },
    data: { xp_earned: { increment: bonusXp } },
  });
}

export type AddXpResponse =
  | { success: true; xpEarned: number; totalXp: number; logId: number }
  | { success: false; message: string };

export async function addXpActivity(
  studentId: number,
  activityType: ActivityType,
  topicId: number,
  referenceId?: number,
  classSubjectId?: number,
  simulatedDate?: string,
): Promise<AddXpResponse> {
  if (classSubjectId === undefined) {
    return {
      success: false,
      message: "classSubjectId is required for learning XP awards",
    };
  }

  const rules = await getCachedXpRules();
  if (!Object.hasOwn(rules, activityType)) {
    return { success: false, message: "Unknown activity type" };
  }
  const xp = xpPoints(rules, activityType);

  if (referenceId !== undefined) {
    const existing = await prisma.studentXpLog.findFirst({
      where: {
        student_id: studentId,
        activity_type: activityType,
        reference_id: referenceId,
      },
    });

    if (existing) {
      return { success: false, message: "XP already awarded for this activity" };
    }
  }

  const todayBase = simulatedDate ? new Date(simulatedDate) : new Date();
  const today = startOfLocalDay(todayBase);

  const result = await prisma.$transaction(
    async (tx) => {
      const xpLog = await tx.studentXpLog.create({
        data: {
          student_id: studentId,
          activity_type: activityType,
          xp_points: xp,
          reference_id: referenceId ?? null,
          class_subject_id: classSubjectId,
        },
      });

      const { totalXp: newTotalXp } = await creditLearningPayout(tx, {
        studentId,
        topicId,
        classSubjectId,
        delta: xp,
      });

      await tx.studentDailyActivity.upsert({
        where: {
          student_id_activity_date: { student_id: studentId, activity_date: today },
        },
        update: { xp_earned: { increment: xp } },
        create: {
          student_id: studentId,
          activity_date: today,
          xp_earned: xp,
        },
      });

      await checkThreeConsecutiveMcq(
        tx,
        studentId,
        activityType,
        today,
        classSubjectId,
        topicId,
        rules,
      );

      return { xpLog, totalXp: newTotalXp };
    },
    longTx,
  );

  revalidateLeaderboardPaths();

  return {
    success: true,
    xpEarned: xp,
    totalXp: result.totalXp,
    logId: result.xpLog.id,
  };
}

async function awardTopicCompletionTx(
  tx: Tx,
  studentId: number,
  topicId: number,
  classSubjectId: number,
  today: Date,
  rules: Record<string, number>,
): Promise<number> {
  const existing = await tx.studentXpLog.findFirst({
    where: {
      student_id: studentId,
      activity_type: "topic_completion",
      reference_id: topicId,
    },
  });
  if (existing) return 0;

  const xp = xpPoints(rules, "topic_completion");

  await tx.studentXpLog.create({
    data: {
      student_id: studentId,
      activity_type: "topic_completion",
      xp_points: xp,
      reference_id: topicId,
      class_subject_id: classSubjectId,
    },
  });

  await tx.studentDailyActivity.upsert({
    where: {
      student_id_activity_date: { student_id: studentId, activity_date: today },
    },
    update: {
      topics_done: { increment: 1 },
      xp_earned: { increment: xp },
    },
    create: {
      student_id: studentId,
      activity_date: today,
      topics_done: 1,
      xp_earned: xp,
    },
  });

  await creditLearningPayout(tx, {
    studentId,
    topicId,
    classSubjectId,
    delta: xp,
  });

  return xp;
}

/**
 * Same `topic_completion` + daily task marathons as the quiz path when **all** published pages
 * in the topic are complete. Skips topics with `hasQuiz` (completion XP comes from `applyPostQuizXp`).
 * Per-page marks are progress-only; this awards **once** per topic
 * (deduped with the quiz pass-threshold path via `StudentXpLog` `topic_completion` + `reference_id` = topicId).
 */
export async function tryAwardTopicCompletionWhenAllPagesRead(params: {
  studentId: number;
  topicId: number;
  classSubjectId: number;
}): Promise<{ xp: number }> {
  const { studentId, topicId, classSubjectId } = params;

  const already = await prisma.studentXpLog.findFirst({
    where: {
      student_id: studentId,
      activity_type: "topic_completion",
      reference_id: topicId,
    },
  });
  if (already) return { xp: 0 };

  const totalPages = await prisma.page.count({
    where: { topic_id: topicId, is_published: true },
  });
  if (totalPages === 0) return { xp: 0 };

  const completedPages = await prisma.studentPageProgress.count({
    where: {
      student_id: studentId,
      is_completed: true,
      page: { topic_id: topicId, is_published: true },
    },
  });

  if (completedPages < totalPages) return { xp: 0 };

  const topicMeta = await prisma.topic.findUnique({
    where: { id: topicId },
    select: { hasQuiz: true },
  });
  /** Quiz topics: `topic_completion` XP only when quiz crosses pass threshold (`applyPostQuizXp`). */
  if (topicMeta?.hasQuiz) return { xp: 0 };

  const today = startOfLocalDay(new Date());
  const rules = await getCachedXpRules();

  const xpTotal = await prisma.$transaction(
    async (tx) => {
      return awardTopicCompletionTx(
        tx,
        studentId,
        topicId,
        classSubjectId,
        today,
        rules,
      );
    },
    longTx,
  );

  if (xpTotal > 0) {
    revalidateLeaderboardPaths();
  }
  return { xp: xpTotal };
}

/**
 * Quiz session XP: replace previous credited session amount on this topic.
 * Net delta = newSessionXp - quiz_session_xp_applied → same delta on topic_xp and StudentGamificationState.total_xp.
 */
async function recordMcqSessionTx(
  tx: Tx,
  studentId: number,
  topicId: number,
  classSubjectId: number,
  correctCount: number,
  totalCount: number,
  today: Date,
  rules: Record<string, number>,
): Promise<void> {
  if (totalCount === 0) return;

  const wrong = totalCount - correctCount;
  const newSessionXp =
    correctCount * xpPoints(rules, "mcq_correct") +
    wrong * xpPoints(rules, "mcq_wrong");

  const row = await tx.studentTopicProgress.findUnique({
    where: {
      student_id_topic_id: { student_id: studentId, topic_id: topicId },
    },
  });

  const previouslyApplied = row?.quiz_session_xp_applied ?? 0;
  const netSession = newSessionXp - previouslyApplied;

  if (netSession !== 0) {
    await creditLearningPayout(tx, {
      studentId,
      topicId,
      classSubjectId,
      delta: netSession,
    });
  }

  await tx.studentTopicProgress.update({
    where: {
      student_id_topic_id: { student_id: studentId, topic_id: topicId },
    },
    data: { quiz_session_xp_applied: newSessionXp },
  });

  await tx.studentXpLog.create({
    data: {
      student_id: studentId,
      activity_type: "mcq_session",
      xp_points: netSession,
      reference_id: topicId,
      class_subject_id: classSubjectId,
    },
  });

  await tx.studentDailyActivity.upsert({
    where: {
      student_id_activity_date: { student_id: studentId, activity_date: today },
    },
    update: {
      quizzes_completed: { increment: 1 },
      xp_earned: { increment: netSession },
    },
    create: {
      student_id: studentId,
      activity_date: today,
      quizzes_completed: 1,
      xp_earned: netSession,
    },
  });

}

/**
 * +20pp accuracy vs **pre-save** accuracy on this submission (retakes can earn again).
 * Caller should skip the first quiz submission for this topic (`isFirstQuizSubmission`).
 */
async function awardImprovement20Tx(
  tx: Tx,
  studentId: number,
  topicId: number,
  classSubjectId: number,
  prevFrac: number,
  newFrac: number,
  today: Date,
  rules: Record<string, number>,
): Promise<void> {
  if (newFrac <= prevFrac || newFrac - prevFrac < 0.2) return;

  const xp = xpPoints(rules, "improvement_20");
  await tx.studentXpLog.create({
    data: {
      student_id: studentId,
      activity_type: "improvement_20",
      xp_points: xp,
      reference_id: topicId,
      class_subject_id: classSubjectId,
    },
  });

  await creditLearningPayout(tx, {
    studentId,
    topicId,
    classSubjectId,
    delta: xp,
  });

  await tx.studentDailyActivity.upsert({
    where: {
      student_id_activity_date: { student_id: studentId, activity_date: today },
    },
    update: { xp_earned: { increment: xp } },
    create: {
      student_id: studentId,
      activity_date: today,
      xp_earned: xp,
    },
  });
}

/**
 * Run inside an existing transaction after `StudentTopicProgress` has been updated (accuracy).
 * `isFirstQuizSubmission` must reflect `quiz_submission_count === 0` before this run (not "no topic row").
 */
export async function applyPostQuizXp(
  tx: Tx,
  params: {
    studentId: number;
    topicId: number;
    classSubjectId: number;
    correctCount: number;
    totalCount: number;
    prevAccuracyFraction: number | null;
    newAccuracyFraction: number;
    isFirstQuizSubmission: boolean;
    /** Merged `XpRule` map from `getCachedXpRules`; load once outside the transaction. */
    xpRules: Record<string, number>;
  },
): Promise<void> {
  const {
    studentId,
    topicId,
    classSubjectId,
    correctCount,
    totalCount,
    prevAccuracyFraction,
    newAccuracyFraction,
    isFirstQuizSubmission,
    xpRules,
  } = params;

  const today = startOfLocalDay(new Date());

  await recordMcqSessionTx(
    tx,
    studentId,
    topicId,
    classSubjectId,
    correctCount,
    totalCount,
    today,
    xpRules,
  );

  if (!isFirstQuizSubmission) {
    await awardImprovement20Tx(
      tx,
      studentId,
      topicId,
      classSubjectId,
      prevAccuracyFraction ?? 0,
      newAccuracyFraction,
      today,
      xpRules,
    );
  }

  const prev = prevAccuracyFraction ?? 0;
  if (
    newAccuracyFraction >= TOPIC_QUIZ_PASS_FRACTION &&
    prev < TOPIC_QUIZ_PASS_FRACTION
  ) {
    await awardTopicCompletionTx(
      tx,
      studentId,
      topicId,
      classSubjectId,
      today,
      xpRules,
    );
  }

  await tx.studentTopicProgress.update({
    where: {
      student_id_topic_id: { student_id: studentId, topic_id: topicId },
    },
    data: { quiz_submission_count: { increment: 1 } },
  });
}

export async function updateTopicAccuracy(
  params: UpdateAccuracyParams & { simulatedDate?: string },
): Promise<AddXpResponse> {
  const { studentId, topicId, accuracy, classSubjectId, simulatedDate } = params;

  if (classSubjectId === undefined) {
    return { success: false, message: "classSubjectId is required for learning XP" };
  }

  const todayBase = simulatedDate ? new Date(simulatedDate) : new Date();
  const today = startOfLocalDay(todayBase);

  const topicProgress = await prisma.studentTopicProgress.findUnique({
    where: {
      student_id_topic_id: { student_id: studentId, topic_id: topicId },
    },
  });

  const prev = topicProgress?.accuracy
    ? accuracyToFraction(topicProgress.accuracy)
    : 0;

  if (accuracy <= prev) {
    return { success: false, message: "No improvement detected" };
  }

  const rules = await getCachedXpRules();

  const result = await prisma.$transaction(
    async (tx) => {
      let xpEarned = 0;

      const imp = accuracy - prev;
      if (imp >= 0.2) {
        const xp = xpPoints(rules, "improvement_20");
        await tx.studentXpLog.create({
          data: {
            student_id: studentId,
            activity_type: "improvement_20",
            xp_points: xp,
            reference_id: topicId,
            class_subject_id: classSubjectId,
          },
        });
        xpEarned += xp;
      }

      if (xpEarned > 0) {
        await creditLearningPayout(tx, {
          studentId,
          topicId,
          classSubjectId,
          delta: xpEarned,
        });

        await tx.studentDailyActivity.upsert({
          where: {
            student_id_activity_date: { student_id: studentId, activity_date: today },
          },
          update: { xp_earned: { increment: xpEarned } },
          create: {
            student_id: studentId,
            activity_date: today,
            xp_earned: xpEarned,
          },
        });
      }

      const gs = await tx.studentGamificationState.findUnique({
        where: { student_id: studentId },
      });

      return { xpEarned, totalXp: gs?.total_xp ?? 0 };
    },
    longTx,
  );

  if (result.xpEarned <= 0) {
    return { success: false, message: "No improvement detected" };
  }

  revalidateLeaderboardPaths();
  return {
    success: true,
    xpEarned: result.xpEarned,
    totalXp: result.totalXp,
    logId: 0,
  };
}

export async function handleWrongMcq(
  studentId: number,
  topicId: number,
  classSubjectId?: number,
  simulatedDate?: string,
): Promise<void> {
  if (classSubjectId === undefined) return;

  const todayBase = simulatedDate ? new Date(simulatedDate) : new Date();
  const today = startOfLocalDay(todayBase);

  const rules = await getCachedXpRules();
  const penalty = Math.abs(xpPoints(rules, "mcq_wrong"));

  await prisma.$transaction(
    async (tx) => {
      await tx.studentXpLog.create({
        data: {
          student_id: studentId,
          activity_type: "mcq_wrong",
          xp_points: -penalty,
          class_subject_id: classSubjectId,
        },
      });

      await creditLearningPayout(tx, {
        studentId,
        topicId,
        classSubjectId,
        delta: -penalty,
      });

      await tx.studentDailyActivity.upsert({
        where: {
          student_id_activity_date: { student_id: studentId, activity_date: today },
        },
        update: { xp_earned: { decrement: penalty } },
        create: {
          student_id: studentId,
          activity_date: today,
          xp_earned: -penalty,
        },
      });
    },
    longTx,
  );

  revalidateLeaderboardPaths();
}
