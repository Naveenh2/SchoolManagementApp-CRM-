import { prisma } from "@/lib/prisma";
import { getGamificationCalendarDayRange } from "@/lib/gamification/gamification-calendar";

/**
 * True if the student has measurable learning activity on this topic **today** (gamification
 * calendar day — see `gamification-calendar.ts`, aligned with `scheduleRevisionAction`).
 * Used to gate `REVISION_COMPLETE` XP (with completion eligibility) and to reset
 * `postponed_counter` in `scheduleRevisionAction` when true.
 *
 * Signals (any suffices):
 * - Re-marked at least one published page in this topic today (`StudentPageProgress.revision_completed_at`).
 * - Topic progress touched today, usually from quiz save (`StudentTopicProgress.last_activity_at`).
 */
export async function hasTopicWorkEvidenceToday(
  studentId: number,
  topicId: number,
  now: Date = new Date(),
): Promise<boolean> {
  const { dayStart, dayEnd } = getGamificationCalendarDayRange(now);

  const [pageHit, topicHit] = await Promise.all([
    prisma.studentPageProgress.findFirst({
      where: {
        student_id: studentId,
        revision_completed_at: { gte: dayStart, lt: dayEnd },
        page: { topic_id: topicId, is_published: true },
      },
      select: { page_id: true },
    }),
    prisma.studentTopicProgress.findUnique({
      where: {
        student_id_topic_id: { student_id: studentId, topic_id: topicId },
      },
      select: { last_activity_at: true },
    }),
  ]);

  if (pageHit) return true;

  const lastactivity = topicHit?.last_activity_at;
  if (lastactivity == null) return false;
  return lastactivity >= dayStart && lastactivity < dayEnd;
}
