import { prisma } from "@/lib/prisma";
import { accuracyToFraction } from "@/lib/gamification/xpEngine";
import { TOPIC_QUIZ_PASS_FRACTION } from "@/lib/learning/topic-quiz-threshold";

/**
 * Student-facing topic progress (header + sidebar).
 *
 * **Quiz slot model** (same formula everywhere it applies):
 * - Use when `Topic.hasQuiz` **or** when the topic has active practice questions but `hasQuiz` is false
 *   (legacy “blend” topics).
 * - `progress = (pagesRead + quizSlotDone) / (publishedPageCount + 1) × 100`
 * - `quizSlotDone` = at least one quiz submission AND accuracy ≥ TOPIC_QUIZ_PASS_FRACTION.
 *
 * **Read-only topics** (no active questions and not `hasQuiz`): reading % only.
 */
export type TopicProgressSnapshot = {
  publishedPageCount: number;
  completedPublishedPageCount: number;
  activeQuestionCount: number;
  quizSubmissionCount: number;
  /** 0–1 (normalize with accuracyToFraction when building the snapshot). */
  accuracyFraction: number | null;
  /** Set on Topic in DB — enables +1 “page” for quiz in progress math. */
  hasQuiz: boolean;
};

/**
 * Loads counts from the DB (same sources as completion checks) so the header % matches
 * {@link computeTopicDisplayPercent}, including the extra quiz slot when `Topic.hasQuiz` is true.
 */
export async function fetchTopicProgressSnapshot(
  topicId: number,
  studentId: number,
): Promise<TopicProgressSnapshot> {
  const [topic, completedPublished, publishedCount, questionCount, progress] = await Promise.all([
    prisma.topic.findUnique({
      where: { id: topicId },
      select: { hasQuiz: true },
    }),
    prisma.studentPageProgress.count({
      where: {
        student_id: studentId,
        is_completed: true,
        page: { topic_id: topicId, is_published: true },
      },
    }),
    prisma.page.count({ where: { topic_id: topicId, is_published: true } }),
    prisma.question.count({ where: { topic_id: topicId, is_active: true } }),
    prisma.studentTopicProgress.findUnique({
      where: {
        student_id_topic_id: { student_id: studentId, topic_id: topicId },
      },
      select: { quiz_submission_count: true, accuracy: true },
    }),
  ]);

  return {
    publishedPageCount: publishedCount,
    completedPublishedPageCount: completedPublished,
    activeQuestionCount: questionCount,
    quizSubmissionCount: progress?.quiz_submission_count ?? 0,
    accuracyFraction: progress?.accuracy != null ? accuracyToFraction(progress.accuracy) : null,
    hasQuiz: topic?.hasQuiz ?? false,
  };
}

/**
 * Same data as {@link fetchTopicProgressSnapshot} for many topics in a few queries (sidebar / chapter list).
 */
export async function fetchTopicProgressSnapshotsForTopics(
  topicIds: number[],
  studentId: number,
): Promise<Map<number, TopicProgressSnapshot>> {
  const map = new Map<number, TopicProgressSnapshot>();
  if (topicIds.length === 0) return map;

  const uniqueIds = [...new Set(topicIds)];

  const [
    topics,
    publishedPages,
    questionCounts,
    studentProgress,
    completedPageRows,
  ] = await Promise.all([
    prisma.topic.findMany({
      where: { id: { in: uniqueIds } },
      select: { id: true, hasQuiz: true },
    }),
    prisma.page.groupBy({
      by: ["topic_id"],
      where: { topic_id: { in: uniqueIds }, is_published: true },
      _count: { _all: true },
    }),
    prisma.question.groupBy({
      by: ["topic_id"],
      where: { topic_id: { in: uniqueIds }, is_active: true },
      _count: { _all: true },
    }),
    prisma.studentTopicProgress.findMany({
      where: { student_id: studentId, topic_id: { in: uniqueIds } },
      select: { topic_id: true, quiz_submission_count: true, accuracy: true },
    }),
    prisma.studentPageProgress.findMany({
      where: {
        student_id: studentId,
        is_completed: true,
        page: { topic_id: { in: uniqueIds }, is_published: true },
      },
      select: { page: { select: { topic_id: true } } },
    }),
  ]);

  const publishedByTopic = new Map<number, number>();
  for (const row of publishedPages) {
    publishedByTopic.set(row.topic_id, row._count._all);
  }

  const questionsByTopic = new Map<number, number>();
  for (const row of questionCounts) {
    questionsByTopic.set(row.topic_id, row._count._all);
  }

  const stpByTopic = new Map<
    number,
    { quiz_submission_count: number; accuracy: Parameters<typeof accuracyToFraction>[0] }
  >();
  for (const r of studentProgress) {
    stpByTopic.set(r.topic_id, {
      quiz_submission_count: r.quiz_submission_count,
      accuracy: r.accuracy,
    });
  }

  const completedByTopic = new Map<number, number>();
  for (const r of completedPageRows) {
    const tid = r.page.topic_id;
    completedByTopic.set(tid, (completedByTopic.get(tid) ?? 0) + 1);
  }

  const topicMeta = new Map(topics.map((t) => [t.id, t]));

  for (const id of uniqueIds) {
    const meta = topicMeta.get(id);
    const stp = stpByTopic.get(id);
    map.set(id, {
      publishedPageCount: publishedByTopic.get(id) ?? 0,
      completedPublishedPageCount: completedByTopic.get(id) ?? 0,
      activeQuestionCount: questionsByTopic.get(id) ?? 0,
      quizSubmissionCount: stp?.quiz_submission_count ?? 0,
      accuracyFraction: stp?.accuracy != null ? accuracyToFraction(stp.accuracy) : null,
      hasQuiz: meta?.hasQuiz ?? false,
    });
  }

  return map;
}

/** Extra “slot” after published pages: practice quiz passed (submission + accuracy threshold). */
function quizVirtualSlotComplete(s: TopicProgressSnapshot): boolean {
  const frac = s.accuracyFraction ?? 0;
  return s.quizSubmissionCount > 0 && frac >= TOPIC_QUIZ_PASS_FRACTION;
}

/** 
 * Same slot math as `Topic.hasQuiz`. 
 * We now strictly obey `hasQuiz` even if activeQuestionCount > 0, 
 * so admins can disable quizzes without deleting all questions.
 */
function usesQuizSlotModel(s: TopicProgressSnapshot): boolean {
  return s.hasQuiz;
}

export function computeTopicDisplayPercent(s: TopicProgressSnapshot): number {
  if (usesQuizSlotModel(s)) {
    const totalSlots = s.publishedPageCount + 1;
    if (totalSlots <= 0) return 100;
    const completed =
      s.completedPublishedPageCount + (quizVirtualSlotComplete(s) ? 1 : 0);
    return Math.min(100, Math.round((100 * completed) / totalSlots));
  }

  const { publishedPageCount, completedPublishedPageCount } = s;

  return publishedPageCount === 0
    ? 0
    : Math.min(
        100,
        Math.round((100 * completedPublishedPageCount) / publishedPageCount),
      );
}

/** Topic is “done” for badges: all slots filled (reading + quiz slot when applicable). */
export function isTopicFullyCompleted(s: TopicProgressSnapshot): boolean {
  if (usesQuizSlotModel(s)) {
    const totalSlots = s.publishedPageCount + 1;
    if (totalSlots <= 0) return true;
    const completed =
      s.completedPublishedPageCount + (quizVirtualSlotComplete(s) ? 1 : 0);
    return completed >= totalSlots;
  }

  const readingDone =
    s.publishedPageCount === 0 ||
    s.completedPublishedPageCount >= s.publishedPageCount;
  return readingDone;
}

export function needsAttentionForTopic(s: TopicProgressSnapshot): boolean {
  if (usesQuizSlotModel(s)) {
    const readingDone =
      s.publishedPageCount === 0 ||
      s.completedPublishedPageCount >= s.publishedPageCount;
    if (!readingDone) return false;
    if (s.quizSubmissionCount === 0) return true;
    return (s.accuracyFraction ?? 0) < TOPIC_QUIZ_PASS_FRACTION;
  }

  return false;
}

/** Fallback when a topic id is missing from a bulk map (stale nav, deleted topic). */
export const EMPTY_TOPIC_PROGRESS_SNAPSHOT: TopicProgressSnapshot = {
  publishedPageCount: 0,
  completedPublishedPageCount: 0,
  activeQuestionCount: 0,
  quizSubmissionCount: 0,
  accuracyFraction: null,
  hasQuiz: false,
};

/** Sidebar, chapter lists, dashboards — same rules as learning + chapter routes. */
export type TopicDisplayProgressStatus = "not_started" | "in_progress" | "completed";

export function topicDisplayProgressFromSnapshot(snapshot: TopicProgressSnapshot): {
  progressPercent: number;
  progressStatus: TopicDisplayProgressStatus;
} {
  const progressPercent = computeTopicDisplayPercent(snapshot);
  let progressStatus: TopicDisplayProgressStatus = "not_started";
  if (isTopicFullyCompleted(snapshot)) {
    progressStatus = "completed";
  } else if (progressPercent > 0) {
    progressStatus = "in_progress";
  }
  return { progressPercent, progressStatus };
}
