"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { longTx } from "@/lib/gamification/xp.constants";
import { getCachedXpRules } from "@/lib/gamification/xpRules";
import {
  accuracyToFraction,
  applyPostQuizXp,
  getClassSubjectIdForTopic,
} from "@/lib/gamification/xpEngine";

export async function saveQuizAccuracy({
  studentId,
  topicId,
  correctCount,
  totalCount,
}: {
  studentId: number;
  topicId: number;
  correctCount: number;
  totalCount: number;
}) {
  const session = await auth();
  if (!session) {
    throw new Error("Unauthorized");
  }

  if (session.user.role !== Role.student) {
    throw new Error("Forbidden");
  }

  const sessionUser = session.user as { userId?: number };
  if (typeof sessionUser.userId !== "number" || sessionUser.userId !== studentId) {
    throw new Error("Forbidden");
  }

  const rawPct =
    totalCount > 0 ? (correctCount / totalCount) * 100 : 0;
  /** Clamped 0–100 for DECIMAL(5,2); float edge cases can exceed 100 slightly. */
  const accuracy = Math.min(
    100,
    Math.max(0, parseFloat(rawPct.toFixed(2))),
  );

  const studentIdNum =
    typeof studentId === "string" ? parseInt(studentId, 10) : studentId;

  const now = new Date();

  const existing = await prisma.studentTopicProgress.findUnique({
    where: {
      student_id_topic_id: {
        student_id: studentIdNum,
        topic_id: topicId,
      },
    },
  });

  const classSubjectId =
    (await getClassSubjectIdForTopic(topicId)) ??
    existing?.class_subject_id ??
    1;

  const prevAccuracyFraction = existing
    ? accuracyToFraction(existing.accuracy)
    : null;
  /** Row can exist without any quiz (e.g. if you later sync pages → topic); XP rules use this, not row existence. */
  const isFirstQuizSubmission = (existing?.quiz_submission_count ?? 0) === 0;
  /** `accuracy` from quiz is 0–100; engine uses 0–1. */
  const newAccuracyFraction = accuracy / 100;

  const gamificationBefore = await prisma.studentGamificationState.findUnique({
    where: { student_id: studentIdNum },
    select: { total_xp: true },
  });

  const xpRules = await getCachedXpRules();

  await prisma.$transaction(
    async (tx) => {
      await tx.studentTopicProgress.upsert({
        where: {
          student_id_topic_id: {
            student_id: studentIdNum,
            topic_id: topicId,
          },
        },
        update: {
          accuracy,
          totalCorrect: { increment: correctCount },
          totalAttempted: { increment: totalCount },
          last_activity_at: now,
          class_subject_id: classSubjectId,
        },
        create: {
          student_id: studentIdNum,
          topic_id: topicId,
          accuracy,
          totalCorrect: correctCount,
          totalAttempted: totalCount,
          last_activity_at: now,
          class_subject_id: classSubjectId,
        },
      });

      await applyPostQuizXp(tx, {
        studentId: studentIdNum,
        topicId,
        classSubjectId,
        correctCount,
        totalCount,
        prevAccuracyFraction,
        newAccuracyFraction,
        isFirstQuizSubmission,
        xpRules,
      });
    },
    longTx,
  );

  revalidatePath("/student/leaderboard");
  revalidatePath("/student/learn/leaderboard");
  revalidatePath(`/student/learn/learning/${topicId}`);
  revalidatePath("/student/learn/subject");

  const gamificationAfter = await prisma.studentGamificationState.findUnique({
    where: { student_id: studentIdNum },
    select: { total_xp: true },
  });
  const xpEarned =
    (gamificationAfter?.total_xp ?? 0) - (gamificationBefore?.total_xp ?? 0);

  return {
    success: true as const,
    accuracy,
    xpEarned,
    totalXp: gamificationAfter?.total_xp ?? 0,
  };
}
