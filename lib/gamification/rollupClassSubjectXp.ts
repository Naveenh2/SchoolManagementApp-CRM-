import { prisma } from "@/lib/prisma";

/**
 * Rebuilds `StudentClassSubjectXp` from `SUM(StudentTopicProgress.topic_xp)` per (student, class_subject).
 * Run once per 24h (e.g. Vercel cron → `/api/cron/rollup-class-subject-xp`).
 */
export async function rollupClassSubjectXpFromTopicProgress(): Promise<{
  aggregateRows: number;
}> {
  const aggregates = await prisma.studentTopicProgress.groupBy({
    by: ["student_id", "class_subject_id"],
    _sum: { topic_xp: true },
  });

  await prisma.$transaction(async (tx) => {
    await tx.studentClassSubjectXp.deleteMany({});
    if (aggregates.length === 0) return;
    await tx.studentClassSubjectXp.createMany({
      data: aggregates.map((a) => ({
        student_id: a.student_id,
        class_subject_id: a.class_subject_id,
        xp: a._sum.topic_xp ?? 0,
      })),
    });
  });

  return { aggregateRows: aggregates.length };
}
