"use server";

/**
 * practice.actions.ts
 *
 * Server actions exclusively for the Practice page (/student/practice).
 * These are intentionally separate from progress.actions.ts so that:
 *  - XP gamification logic (in progress.actions.ts) is not triggered by practice sessions.
 *  - WrongQuestionPool tracking can be enabled/disabled independently per call-site.
 *
 * The topic/learning page quiz uses progress.actions.ts (which will gain XP logic in the XP branch).
 */

import { Role } from "@prisma/client";
import { auth } from "@/auth";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

/**
 * savePracticeSession
 *
 * Called at the end of a practice quiz (or on early quit) to:
 *  1. Upsert cumulative accuracy per topic into StudentTopicProgress.
 *  2. Optionally update the WrongQuestionPool (enabled by default for practice).
 *
 * Does NOT trigger XP / gamification events — those are handled separately
 * by the XP branch's saveQuizAccuracy when it is used in the topic quiz context.
 */
export async function savePracticeSession({
  studentId,
  results,
  questionResults,
  trackWrongPool = true,
}: {
  studentId: number;
  results: {
    topicId: number;
    classSubjectId?: number;
    correctCount: number;
    totalCount: number;
  }[];
  questionResults?: {
    questionId: string;
    topicId: number;
    isCorrect: boolean;
    isFromWrongPool: boolean;
  }[];
  /**
   * Whether to update the WrongQuestionPool.
   * Default: true for practice (the whole point of the pool is practice personalization).
   * Set to false if you want to detach pool tracking without changing the core logic.
   */
  trackWrongPool?: boolean;
}) {
  const session = await auth();
  if (!session) throw new Error("Unauthorized");
  if (session.user.role !== Role.student) throw new Error("Forbidden");

  return processQuizResultCore({
    studentId,
    results,
    questionResults: trackWrongPool ? questionResults : undefined,
  });
}


export async function processQuizResultCore({
  studentId,
  results,
  questionResults,
}: {
  studentId: number;
  results: {
    topicId: number;
    classSubjectId?: number;
    correctCount: number;
    totalCount: number;
  }[];
  questionResults?: {
    questionId: string;
    topicId: number;
    isCorrect: boolean;
    isFromWrongPool?: boolean;
  }[];
}) {

  const studentIdNum = typeof studentId === "string" ? parseInt(studentId, 10) : studentId;
  const now = new Date();
  logger.info({ studentIdNum, results }, "Saving quiz accuracy");
  // Run updates in sequence or parallel (using transaction is safer if we want all-or-nothing)
  const outcomes = await Promise.all(
    results.map(async ({ topicId, classSubjectId: providedCsId, correctCount, totalCount }) => {
      // 1. Resolve class_subject_id
      let classSubjectId = providedCsId;
      if (!classSubjectId) {
        const topicDetails = await prisma.topic.findUnique({
          where: { id: topicId },
          include: {
            chapter: {
              include: {
                book: { select: { class_subject_id: true } }
              }
            }
          }
        });
        classSubjectId = topicDetails?.chapter?.book?.class_subject_id;
      }

      if (!classSubjectId) return { topicId, success: false, error: "Class subject not found" };

      // 2. Perform Atomic Upsert for counts
      const updated = await prisma.studentTopicProgress.upsert({
        where: {
          student_id_topic_id: { student_id: studentIdNum, topic_id: topicId },
        },
        update: {
          totalCorrect: { increment: correctCount },
          totalAttempted: { increment: totalCount },
          last_activity_at: now,
        },
        create: {
          student_id: studentIdNum,
          topic_id: topicId,
          class_subject_id: classSubjectId,
          totalCorrect: correctCount,
          totalAttempted: totalCount,
          accuracy: totalCount > 0 ? parseFloat(((correctCount / totalCount) * 100).toFixed(2)) : 0,
          last_activity_at: now,
        },
      });

      // 3. Recalculate and update accuracy based on the guaranteed DB counts
      const finalAccuracy = updated.totalAttempted > 0
        ? parseFloat(((updated.totalCorrect / updated.totalAttempted) * 100).toFixed(2))
        : 0;

      // accuracy is a Decimal in DB, so convert to number for comparison
      const currentAccuracy = updated.accuracy ? Number(updated.accuracy) : 0;

      if (currentAccuracy !== finalAccuracy) {
        await prisma.studentTopicProgress.update({
          where: {
            student_id_topic_id: { student_id: studentIdNum, topic_id: topicId },
          },
          data: { accuracy: finalAccuracy },
        });
      }

      return { topicId, success: true, accuracy: finalAccuracy };
    })
  );

  // Process Wrong Question Pool updates
  if (questionResults && questionResults.length > 0) {
    logger.info({ questionResults }, "Saving wrong question pool");

    // Identify which question IDs are already in the student's pool to ensure 
    // accuracy is tracked even for "regular" questions that were correctly answered.
    const allQuestionIds = questionResults.map(qr => qr.questionId);
    const existingPoolEntries = await prisma.wrongQuestionPool.findMany({
      where: {
        studentId: studentIdNum,
        questionId: { in: allQuestionIds },
      },
      select: { questionId: true },
    });
    const existingPoolSet = new Set(existingPoolEntries.map(e => e.questionId));

    // Process questions that are either wrong OR already exist in the pool
    await Promise.all(
      questionResults.map(async (qr) => {
        const isInPool = existingPoolSet.has(qr.questionId);
        
        // Skip correct regular questions that aren't in the pool yet
        if (qr.isCorrect && !isInPool) {
          return; // Ignore correct answers for non-pool questions
        }

        // Atomic Upsert using raw SQL. Computes accuracy safely in 1 query instead of 2.
        await prisma.$executeRaw`
          INSERT INTO "WrongQuestionPool" ("studentId", "topicId", "questionId", "totalAttempted", "totalCorrect", "accuracy", "createdAt", "updatedAt")
          VALUES (${studentIdNum}, ${qr.topicId}, ${qr.questionId}, 1, ${qr.isCorrect ? 1 : 0}, ${qr.isCorrect ? 1.0 : 0.0}, NOW(), NOW())
          ON CONFLICT ("studentId", "questionId") DO UPDATE SET
            "totalAttempted" = "WrongQuestionPool"."totalAttempted" + 1,
            "totalCorrect"   = "WrongQuestionPool"."totalCorrect" + ${qr.isCorrect ? 1 : 0},
            "accuracy"       = ("WrongQuestionPool"."totalCorrect" + ${qr.isCorrect ? 1 : 0})::float / ("WrongQuestionPool"."totalAttempted" + 1),
            "updatedAt"      = NOW()
        `;
      })
    );

    // After all updates, clean up any records that reached the 70% accuracy threshold
    // We can use a targeted deletion for better performance.
    const cleanedIds = questionResults
      .filter(qr => qr.isCorrect && (qr.isFromWrongPool || existingPoolSet.has(qr.questionId)))
      .map(qr => qr.questionId);

    if (cleanedIds.length > 0) {
      await prisma.wrongQuestionPool.deleteMany({
        where: {
          studentId: studentIdNum,
          questionId: { in: cleanedIds },
          accuracy: { gte: 0.7 },
        },
      });
    }
  }

  return { success: true, outcomes };
}