"use server";

import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth/auth";
import { revalidatePath } from "next/cache";
import {
  accuracyToFraction,
  awardLearningXpFromRuleOncePerLocalDay,
  getClassSubjectIdForTopic,
} from "@/lib/gamification/xpEngine";
import { TOPIC_QUIZ_PASS_FRACTION } from "@/lib/learning/topic-quiz-threshold";
import { hasTopicWorkEvidenceToday } from "@/lib/learning/revision-xp-evidence";
import {
  addGamificationCalendarDays,
  gamificationCalendarDayUtc,
} from "@/lib/gamification/gamification-calendar";

export type ScheduleRevisionResult =
  | { success: true; xpAwarded: number; postponedCounter: number }
  | { success: false; error: string };

/**
 * Schedules (or updates) a revision for the current student on a specific topic.
 *
 * **Postponed counter:** Reset to 0 whenever `hasTopicWorkEvidenceToday` is true (same gamification
 * day), independent of XP eligibility — so “mark complete” today still unlocks full intervals even
 * if `last_revision_at` is already today.
 *
 * **XP:** `REVISION_COMPLETE` at most once per local day per topic when **both** apply: scheduling
 * qualifies (first ever, or first update on a new calendar day vs `last_revision_at`) **and**
 * same-day work evidence exists.
 */
export async function scheduleRevisionAction(
  topicId: number,
  intervalDays: number,
): Promise<ScheduleRevisionResult> {
  if (!topicId || intervalDays <= 0) {
    return { success: false, error: "Invalid topic or interval." };
  }

  const session = await getAuthUser();
  if (!session) return { success: false, error: "Unauthorized." };
  if (session.role !== Role.student) {
    return { success: false, error: "Only students can schedule revisions." };
  }

  const { userId: studentId } = session;

  const now = new Date();
  const today = gamificationCalendarDayUtc(now);
  const nextDate = addGamificationCalendarDays(today, intervalDays);

  try {
    // Use findFirst + update/create by id so we don't rely on the composite unique name
    // (avoids runtime/client mismatches after schema changes).
    const existing = await prisma.studentTopicRevision.findFirst({
      where: { student_id: studentId, topic_id: topicId },
      select: { 
        id: true, 
        last_revision_at: true, 
        revision_counter: true,
        next_revision_at: true,
        postponed_counter: true
      },
    });

    let shouldIncrement = true;
    if (existing?.last_revision_at) {
      const lastDate = new Date(existing.last_revision_at);
      // Compare UTC timestamps
      if (lastDate.getTime() === today.getTime()) {
        shouldIncrement = false;
      }
    }

    /** Eligible for “revision completed” XP: first-ever schedule, or a new calendar day vs last revision. */
    const completionEligible = !existing || shouldIncrement;
    const hasWorkEvidenceToday = await hasTopicWorkEvidenceToday(studentId, topicId, now);

    let postponedCounterAfter = 0;

    if (existing) {
      const oldNextDate = existing.next_revision_at ? new Date(existing.next_revision_at) : null;
      const nextDateStr = nextDate.toISOString().split("T")[0];
      const oldNextDateStr = oldNextDate ? oldNextDate.toISOString().split("T")[0] : null;

      const isPostpone = Boolean(oldNextDateStr && nextDateStr > oldNextDateStr);

      // If student did real work on this topic today → reset postpone tokens (independent of XP day dedup).
      let newPostponedCounter = existing.postponed_counter;

      if (hasWorkEvidenceToday) {
        newPostponedCounter = 0;
      } else if (isPostpone) {
        // Enforce same constraints as /api/reschedule, plus max interval from today (matches learn UI presets).
        if (existing.postponed_counter === 1) {
          if (intervalDays > 30) {
            return {
              success: false,
              error:
                "For your 2nd reschedule attempt, choose an interval of at most 30 days from today.",
            };
          }
          const deadline = new Date(oldNextDate!.getTime() + 30 * 24 * 60 * 60 * 1000);
          if (nextDate > deadline) {
            return { success: false, error: `For your 2nd reschedule attempt, the new date must be within 30 days of the currently scheduled day (before ${deadline.toLocaleDateString()}).` };
          }
        } else if (existing.postponed_counter === 2) {
          if (intervalDays > 7) {
            return {
              success: false,
              error:
                "For your 3rd reschedule attempt, choose an interval of at most 7 days from today.",
            };
          }
          const deadline = new Date(oldNextDate!.getTime() + 7 * 24 * 60 * 60 * 1000);
          if (nextDate > deadline) {
            return { success: false, error: `For your 3rd reschedule attempt, the new date must be within 7 days of the currently scheduled day (before ${deadline.toLocaleDateString()}).` };
          }
        } else if (existing.postponed_counter >= 3) {
          return { success: false, error: "Maximum 3 reschedules allowed. You must complete this revision to reset the counter." };
        }
        newPostponedCounter++;
      }

      await prisma.studentTopicRevision.update({
        where: { id: existing.id },
        data: {
          current_interval_in_days: intervalDays,
          last_revision_at: today,
          next_revision_at: nextDate,
          postponed_counter: newPostponedCounter,
          ...(shouldIncrement ? { revision_counter: { increment: 1 } } : {}),
        },
      });
      postponedCounterAfter = newPostponedCounter;
    } else {
      await prisma.studentTopicRevision.create({
        data: {
          student_id: studentId,
          topic_id: topicId,
          current_interval_in_days: intervalDays,
          last_revision_at: today,
          next_revision_at: nextDate,
          revision_counter: 1,
          postponed_counter: 0,
        },
      });
      postponedCounterAfter = 0;
    }

    revalidatePath("/student/dashboard");

    let xpAwarded = 0;
    if (completionEligible && hasWorkEvidenceToday) {
      const classSubjectId = await getClassSubjectIdForTopic(topicId);
      if (classSubjectId != null) {
        const { xp } = await awardLearningXpFromRuleOncePerLocalDay({
          studentId,
          topicId,
          classSubjectId,
          ruleActivityType: "REVISION_COMPLETE",
          scopeId: topicId,
        });
        xpAwarded = xp;
      }
    }

    return { success: true, xpAwarded, postponedCounter: postponedCounterAfter };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to schedule revision.";
    return { success: false, error: message };
  }
}

/**
 * Fetches the current revision status for a topic.
 */
export async function getTopicRevisionAction(topicId: number) {
  const session = await getAuthUser();
  if (!session) return null;

  return prisma.studentTopicRevision.findFirst({
    where: {
      student_id: session.userId,
      topic_id: topicId,
    },
    select: {
      current_interval_in_days: true,
      next_revision_at: true,
      postponed_counter: true,
    },
  });
}

/**
 * Checks if all pages in a topic are completed by the student.
 */
export async function getTopicCompletionStatus(topicId: number) {
  const session = await getAuthUser();
  if (!session) return false;

  const [totalPages, completedPages, topic] = await Promise.all([
    prisma.page.count({ where: { topic_id: topicId, is_published: true } }),
    prisma.studentPageProgress.count({
      where: {
        student_id: session.userId,
        is_completed: true,
        page: { topic_id: topicId, is_published: true },
      },
    }),
    prisma.topic.findUnique({
      where: { id: topicId },
      select: { hasQuiz: true },
    }),
  ]);

  const pagesDone = totalPages === completedPages;
  if (!topic?.hasQuiz) {
    return totalPages > 0 && pagesDone;
  }

  const prog = await prisma.studentTopicProgress.findUnique({
    where: {
      student_id_topic_id: { student_id: session.userId, topic_id: topicId },
    },
    select: { quiz_submission_count: true, accuracy: true },
  });
  const accFrac = accuracyToFraction(prog?.accuracy);
  const quizDone =
    (prog?.quiz_submission_count ?? 0) > 0 && accFrac >= TOPIC_QUIZ_PASS_FRACTION;

  if (totalPages === 0) {
    return quizDone;
  }

  return pagesDone && quizDone;
}
