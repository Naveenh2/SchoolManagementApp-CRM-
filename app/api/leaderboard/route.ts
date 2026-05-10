import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { syncStudentBadges } from "@/lib/badges";

export async function GET(request: Request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json(
        { leaderboard: [], currentUserData: null, allBadges: [], error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const classSubjectId = searchParams.get("classSubjectId");
    const scope = (searchParams.get("scope") as "class" | "subject") || "subject";
    const search = searchParams.get("search") || "";

    if (!classSubjectId) {
      return NextResponse.json(
        { leaderboard: [], currentUserData: null, allBadges: [], error: "Missing classSubjectId" },
        { status: 400 }
      );
    }

    const classSubjectIdInt = parseInt(classSubjectId, 10);

    // Sync badges before fetching current user data
    await syncStudentBadges(authUser.userId, classSubjectIdInt);

    // Find the classId from the classSubjectId to define the "class-level" scope
    const parentClassSubject = await prisma.classSubject.findUnique({
      where: { id: classSubjectIdInt },
      select: { class_id: true }
    });

    if (!parentClassSubject) {
      return NextResponse.json({ error: "Invalid classSubjectId" }, { status: 400 });
    }

    const classId = parentClassSubject.class_id;
    const allBadges = await prisma.badge.findMany();

    // 1. Get the current user's full subject enrollment set for cohort matching
    const myEnrollments = await prisma.userClassSubject.findMany({
      where: { user_id: authUser.userId },
      select: { class_subject_id: true }
    });
    const mySubjectIds = myEnrollments.map(e => e.class_subject_id).sort();

    // 2. Fetch all students in THIS school and THIS grade
    const studentsInCohort = await prisma.user.findMany({
      where: {
        role: "student",
        school_id: authUser.schoolId,
        user_class_subject: {
          some: {
            class_subject: { class_id: classId }
          }
        },
        ...(search && {
          name: { contains: search, mode: "insensitive" },
        }),
      },
      select: {
        id: true,
        name: true,
        school_id: true,
        student_gamification_state: {
          select: {
            total_xp: true,
            current_streak: true,
            longest_streak: true,
            last_active_date: true,
          },
        },
        // We need ALL enrollments to verify "Exact Cohort" (identical subject matching)
        user_class_subject: {
          select: { class_subject_id: true }
        },
        student_class_subject_xp: {
          where: { class_subject_id: classSubjectIdInt },
          select: { xp: true },
          take: 1,
        },
      },
    });

    interface StudentWithEnrollments {
      id: number;
      name: string;
      school_id: number;
      student_gamification_state: {
        total_xp: number;
        current_streak: number;
        longest_streak: number;
        last_active_date: Date | null;
      }[];
      user_class_subject: {
        class_subject_id: number;
      }[];
      student_class_subject_xp: {
        xp: number;
      }[];
    }

    // 3. Filter by Cohort (Same School + Exact Same Subject Set)
    const filteredStudents = (studentsInCohort as unknown as StudentWithEnrollments[]).filter((s) => {
      const theirSubjectIds = s.user_class_subject.map((e) => e.class_subject_id).sort();
      
      // Exact Match check: Does their set of subjects match mine exactly?
      const isExactMatch = (
        theirSubjectIds.length === mySubjectIds.length &&
        theirSubjectIds.every((id, idx) => id === mySubjectIds[idx])
      );

      // If scope is "subject", they also must be in THIS specific subject (already covered by exact match if I am in it)
      // But we check it explicitly just in case.
      if (scope === "subject") {
        const isInThisSubject = theirSubjectIds.includes(classSubjectIdInt);
        return isExactMatch && isInThisSubject;
      }

      return isExactMatch;
    });

    const leaderboardData = filteredStudents
      .map((student) => {
        const gamification = student.student_gamification_state[0];
        const subjectXpRow = student.student_class_subject_xp[0];
        const isClassScope = scope === "class";
        
        return {
          student_id: student.id,
          school_id: student.school_id,
          total_xp: isClassScope ? (gamification?.total_xp ?? 0) : (subjectXpRow?.xp ?? 0),
          current_streak: gamification?.current_streak ?? 0,
          longest_streak: gamification?.longest_streak ?? 0,
          last_active_date: gamification?.last_active_date?.toISOString() ?? null,
          user: {
            id: student.id,
            name: student.name,
          },
        };
      })
      .sort((a, b) => b.total_xp - a.total_xp);

    const rankedLeaderboard = leaderboardData.map((entry, index) => ({
      ...entry,
      rank: index + 1,
    }));

    const currentUserData = rankedLeaderboard.find((u) => u.user.id === authUser.userId) ?? null;

    // Badges and progress stay subject-level
    if (currentUserData) {
       const myBadges = await prisma.studentBadge.findMany({
         where: { student_id: authUser.userId, class_subject_id: classSubjectIdInt },
         include: { badge: true }
       });
       
       const gamification = await prisma.studentGamificationState.findUnique({
          where: { student_id: authUser.userId }
       });
       
       const badges = myBadges.map(sb => ({
         badgeId: sb.badge.id,
         name: sb.badge.name,
         category: sb.badge.category,
         tier: sb.badge.tier,
         earnedAt: sb.earned_at.toISOString(),
         description: sb.badge.description,
         xpReward: sb.badge.xp_reward
       }));

       const topicProgress = await prisma.studentTopicProgress.findMany({
         where: { student_id: authUser.userId, class_subject_id: classSubjectIdInt }
       });
       const completedTopics = topicProgress.filter(t => t.accuracy !== null && Number(t.accuracy) > 0);
       const avgScore = completedTopics.length > 0 ? (completedTopics.reduce((acc, t) => acc + Number(t.accuracy), 0) / completedTopics.length) : 0;
       
       const revisions = await prisma.studentTopicRevision.findMany({
         where: { student_id: authUser.userId }
       });

       const extendedCurrentUserData = {
         ...currentUserData,
         badges,
         progress: {
           topicsCompleted: completedTopics.length,
           avgScore: avgScore,
           streakDays: gamification?.current_streak ?? 0, // already in currentUserData
           consecutiveFullScores: completedTopics.filter(t => Number(t.accuracy) >= 100).length,
           revisionSum: revisions.reduce((acc, r) => acc + r.revision_counter, 0)
         }
       };

       return NextResponse.json({ leaderboard: rankedLeaderboard, currentUserData: extendedCurrentUserData, allBadges });
    }

    return NextResponse.json({ leaderboard: rankedLeaderboard, currentUserData, allBadges });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch leaderboard";
    logger.error({ err: error }, `Leaderboard API Error: ${message}`);
    return NextResponse.json(
      { leaderboard: [], currentUserData: null, allBadges: [], error: message },
      { status: 500 }
    );
  }
}
