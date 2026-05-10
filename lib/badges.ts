import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { fetchTopicProgressSnapshotsForTopics, isTopicFullyCompleted } from "@/lib/learning/topic-display-progress";

export const BADGE_THRESHOLDS = {
  TOPIC: {
    BRONZE: 1,
    SILVER: 5,
    GOLD: 10,
    DIAMOND: 25,
  },
  ACCURACY: {
    BRONZE: 80, // 80%+ avg
    SILVER: 90, // 90%+ avg
    GOLD: 3,   // 3 perfect scores (100%)
    DIAMOND: 5, // 5 perfect scores (100%)
  },
  CONSISTENCY: {
    BRONZE: 3,  // 3 day streak
    SILVER: 7,  // 7 day streak
    GOLD: 30,  // 30 day streak
    DIAMOND: 100, // 100 day streak
  }
};

/**
 * Calculates a subject-specific streak by looking at the consecutive days
 * of active learning from the StudentXpLog.
 */
async function getSubjectStreak(studentId: number, classSubjectId: number): Promise<number> {
  const activities = await prisma.studentXpLog.findMany({
    where: {
      student_id: studentId,
      class_subject_id: classSubjectId,
    },
    select: { created_at: true },
    orderBy: { created_at: 'desc' },
  });

  if (activities.length === 0) return 0;

  // Use a Set to get unique activity dates (normalized to YYYY-MM-DD)
  const uniqueDates = new Set(
    activities.map(a => new Date(a.created_at).toISOString().split('T')[0])
  );
  
  const sortedDates = Array.from(uniqueDates).sort().reverse();
  
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  
  // A streak is only active if the student did something today OR yesterday
  if (sortedDates[0] !== today && sortedDates[0] !== yesterday) return 0;

  let streak = 0;
  let curr = new Date(sortedDates[0]);

  for (const dateStr of sortedDates) {
    const d = new Date(dateStr);
    const diff = Math.floor((curr.getTime() - d.getTime()) / 86400000);
    
    if (diff <= 1) {
      streak++;
      curr = d;
    } else {
      break;
    }
  }

  return streak;
}

/**
 * Checks if a student is eligible for any badges they don't already have,
 * and awards them if they are.
 * 
 * ALL badges (TOPIC, ACCURACY, CONSISTENCY) are now SUBJECT-SPECIFIC.
 */
export async function syncStudentBadges(studentId: number, classSubjectId: number) {
  try {
    // 1. Get existing badges for this student in THIS subject
    const earnedBadges = await prisma.studentBadge.findMany({
      where: { 
        student_id: studentId,
        class_subject_id: classSubjectId
      },
      include: { badge: true }
    });
    
    const earnedBadgeKeys = new Set(
      earnedBadges.map(eb => `${eb.badge.category}-${eb.badge.tier}`)
    );

    // 2. Fetch topics for CURRENT subject
    const subjectTopics = await prisma.topic.findMany({
      where: { 
        chapter: { 
          book: { 
            class_subject_id: classSubjectId 
          } 
        } 
      },
      select: { id: true }
    });

    const snapshotsMap = await fetchTopicProgressSnapshotsForTopics(
      subjectTopics.map(t => t.id), 
      studentId
    );
    const snapshots = Array.from(snapshotsMap.values());

    // --- A. TOPIC MASTERY & ACCURACY ---
    const completedSnapshots = snapshots.filter(s => isTopicFullyCompleted(s));
    const completedCount = completedSnapshots.length;

    // Accuracy across completed topics in this subject
    const avgAccuracy = completedCount > 0 
      ? (completedSnapshots.reduce((acc, s) => acc + (s.accuracyFraction || 0) * 100, 0) / completedCount) 
      : 0;
    
    const perfectScores = completedSnapshots.filter(s => (s.accuracyFraction || 0) * 100 >= 100).length;

    // --- B. CONSISTENCY (Subject Activity Streak) ---
    const subjectStreak = await getSubjectStreak(studentId, classSubjectId);

    // 3. Determine Awards
    const allBadgeDefs = await prisma.badge.findMany();
    const awardList: any[] = [];

    for (const badge of allBadgeDefs) {
      const key = `${badge.category}-${badge.tier}`;
      if (earnedBadgeKeys.has(key)) continue;

      let eligible = false;
      
      if (badge.category === 'TOPIC') {
        const threshold = (BADGE_THRESHOLDS.TOPIC as any)[badge.tier] || 999;
        if (completedCount >= threshold) eligible = true;
      } 
      else if (badge.category === 'ACCURACY') {
        const avgPct = avgAccuracy;
        if (badge.tier === 'BRONZE' && avgPct >= 80 && completedCount >= 10) eligible = true;
        if (badge.tier === 'SILVER' && avgPct >= 90 && completedCount >= 30) eligible = true;
        if (badge.tier === 'GOLD' && avgPct >= 95 && completedCount >= 50) eligible = true;
        if (badge.tier === 'DIAMOND' && avgPct >= 100 && completedCount >= 100) eligible = true;
      }
      else if (badge.category === 'CONSISTENCY') {
        const threshold = (BADGE_THRESHOLDS.CONSISTENCY as any)[badge.tier] || 999;
        if (subjectStreak >= threshold) eligible = true;
      }

      if (eligible) {
        awardList.push({
          student_id: studentId,
          badge_id: badge.id,
          class_subject_id: classSubjectId,
          earned_at: new Date()
        });
        continue;
      }

      // --- C. SPECIAL ACHIEVEMENTS (Advanced Badges) ---
      
      if (badge.name === 'Subject Finisher') {
        if (completedCount > 0 && completedCount === subjectTopics.length) eligible = true;
      }
      else if (badge.name === 'Revision Champion') {
        const revData = await prisma.studentTopicRevision.aggregate({
          where: { student_id: studentId, topic: { chapter: { book: { class_subject_id: classSubjectId } } } },
          _sum: { revision_counter: true }
        });
        if ((revData._sum.revision_counter || 0) >= 5) eligible = true;
      }
      else if (badge.name === 'Hat-Trick Hero') {
        const lastThree = await prisma.studentTopicProgress.findMany({
          where: { student_id: studentId, class_subject_id: classSubjectId },
          orderBy: { last_activity_at: 'desc' },
          take: 3
        });
        if (lastThree.length === 3 && lastThree.every(p => Number(p.accuracy || 0) >= 100)) eligible = true;
      }
      else if (badge.name === 'Topic Marathoner') {
        const today = new Date();
        today.setHours(0,0,0,0);
        const todayCompletions = await prisma.studentTopicProgress.count({
          where: { 
            student_id: studentId, 
            class_subject_id: classSubjectId,
            last_activity_at: { gte: today }
          }
        });
        if (todayCompletions >= 3) eligible = true;
      }
      else if (badge.name === 'Ultimate Class Topper') {
        // Find Rank 1 in this Subject
        const subjectXpRank = await prisma.studentXpLog.groupBy({
          by: ['student_id'],
          where: { class_subject_id: classSubjectId },
          _sum: { xp_points: true },
          orderBy: { _sum: { xp_points: 'desc' } },
          take: 1
        });
        if (subjectXpRank.length > 0 && subjectXpRank[0].student_id === studentId) eligible = true;
      }

      if (eligible) {
        awardList.push({
          student_id: studentId,
          badge_id: badge.id,
          class_subject_id: classSubjectId,
          earned_at: new Date()
        });
      }
    }

    if (awardList.length > 0) {
      await prisma.studentBadge.createMany({
        data: awardList,
        skipDuplicates: true
      });
      logger.info({ studentId, subjectId: classSubjectId, awards: awardList.length }, "Awarded subject badges");
    }
    
    return awardList.length;
  } catch (error) {
    logger.error({ err: error, studentId, classSubjectId }, "Error syncing student badges");
    return 0;
  }
}
