import {
  getStudentAccuracyAndProgress,
  getStudentXpAndStreak,
  getWeakTopics,
  getRevisionTopics,
  getSubjectWiseAccuracyAndProgress,
  getDailyActivityData,
  getSubjectXpDistribution,
} from "@/features/student/actions/student.action";
import { fetchUserById } from "@/lib/admin/data";
import { getAuthUser } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { logger } from "@/lib/logger";
import { triggerGamificationEvent } from "@/lib/gamification/gamification";
import { Suspense } from "react";
import StreakPanelSkeleton from "@/components/student/dashboard/skeletons/StreakPanelSkeleton";
import StreakFreezePanelSkeleton from "@/components/student/dashboard/skeletons/StreakFreezePanelSkeletion";
import TrophiesPanelSkeleton from "@/components/student/dashboard/skeletons/TrophiesPanelSkeleton";
import { StatCardSkeleton } from "@/components/student/dashboard/skeletons/StatCardSkeleton";
import { RevisionBackSkeleton } from "@/components/student/dashboard/skeletons/RevisionBackSkeleton";
import { WeakTopicSkeleton } from "@/components/student/dashboard/skeletons/WeakTopicSkeleton";
import { SubjectPerformanceChartSkeleton } from "@/components/student/dashboard/skeletons/SubjectPerformanceChartSkeleton";
import { DailyActivityChartSkeleton } from "@/components/student/dashboard/skeletons/DailyActivityChartSkeleton";
import { SubjectXpPieChartSkeleton } from "@/components/student/dashboard/skeletons/SubjectXpPieChartSkeleton";
import { TourStep } from "@/components/tour/TourStep";

import {
  AsyncStreakPanel,
  AsyncFreezesPanel,
  AsyncTrophiesPanel,
  AsyncStatCardProgress,
  AsyncStatCardAccuracy,
  AsyncStatCardXp,
  AsyncTodayRevisions,
  AsyncTodayRevisionsCount,
  AsyncBacklogs,
  AsyncBacklogsCount,
  AsyncWeakTopics,
  AsyncSubjectPerformance,
  AsyncDailyActivityChart,
  AsyncSubjectXpPieChart,
} from "@/components/student/dashboard/DashboardWrappers";

export default async function DashboardPage() {
  const session = await getAuthUser();
  if (!session) redirect("/login");

  const user = await fetchUserById(session.userId);

  // Idempotent login check to safely grant daily XP and update records (including recovery data)
  await triggerGamificationEvent("LOGIN", {
    userId: session.userId
  });
  
  // Start fetching data concurrently without awaiting them immediately
  const streakPromise = getStudentXpAndStreak(session.userId);
  const accuracyPromise = getStudentAccuracyAndProgress(session.userId);
  const subjectWisePromise = getSubjectWiseAccuracyAndProgress(session.userId);
  const weakTopicsPromise = getWeakTopics(session.userId);
  const revisionPromise = getRevisionTopics(session.userId);
  const dailyActivityPromise = getDailyActivityData(session.userId);
  const subjectXpDistributionPromise = getSubjectXpDistribution(session.userId);

  const userName = user?.name ?? "User";
  logger.info(`Dashboard accessed by user: ${userName}`);

  return (
    <div className="h-full min-h-0 w-full overflow-x-hidden overflow-y-auto focus:outline-none focus-visible:outline-none">
      <div className="px-4 py-6 sm:px-6 sm:py-8 md:px-8 lg:px-10 xl:px-12 max-w-7xl mx-auto">
        {/* Page Header */}
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-6 sm:mb-8 tracking-tight truncate">
          Welcome {userName},
        </h1>

        {/* ── Top Panel Row ── */}
        <div className="grid grid-cols-2 lg:flex lg:flex-row items-stretch gap-4 sm:gap-6 mb-6 sm:mb-8 w-full">
          {/* Streak */}
          <TourStep target="Streak" placement="bottom" rounded="rounded-3xl" className="col-span-2 lg:col-span-1 w-full lg:flex-[3] min-w-0">
            <Suspense fallback={<StreakPanelSkeleton />}>
              <AsyncStreakPanel promise={streakPromise} />
            </Suspense>
          </TourStep>

          {/* Freezes */}
          <TourStep target="Freezes" placement="bottom" rounded="rounded-3xl" className="col-span-1 w-full lg:flex-1 min-w-0">
            <Suspense fallback={<StreakFreezePanelSkeleton />}>
              <AsyncFreezesPanel promise={streakPromise} />
            </Suspense>
          </TourStep>

          {/* Trophies */}
          <TourStep target="Trophies" placement="bottom" rounded="rounded-3xl" className="col-span-1 w-full lg:flex-1 min-w-0">
             <Suspense fallback={<TrophiesPanelSkeleton />}>
              <AsyncTrophiesPanel promise={streakPromise} />
            </Suspense>
          </TourStep>
        </div>

        {/* ── Row 3: Daily Activity & Subject XP ── */}
          <div className="flex flex-col lg:flex-row gap-8 lg:gap-10 w-full items-start">
            {/* Daily Activity */}
            <section className="flex-1 flex flex-col min-w-0 w-full">
              <div className="flex items-center justify-between mb-3 sm:mb-4">
                <h2 className="text-sm sm:text-base font-bold text-foreground">
                  Daily Activity
                </h2>
                <span className="text-xs text-muted-foreground font-medium">Last 14 days</span>
              </div>
              <div className="w-full h-56 sm:h-64 md:h-72 bg-card border border-border rounded-2xl sm:rounded-3xl px-3 sm:px-5 pt-4 pb-3 shadow-sm overflow-hidden">
                <Suspense fallback={<DailyActivityChartSkeleton />}>
                  <AsyncDailyActivityChart promise={dailyActivityPromise} />
                </Suspense>
              </div>
            </section>

            {/* Subject XP Pie Chart */}
            <section className="w-full lg:w-80 xl:w-96 lg:shrink-0 flex flex-col min-w-0">
              <div className="flex items-center justify-between mb-3 sm:mb-4">
                 <h2 className="text-sm sm:text-base font-bold text-foreground">
                    Subject Focus
                 </h2>
              </div>
              <div className="w-full h-56 sm:h-64 md:h-72 bg-card border border-border rounded-2xl sm:rounded-3xl px-3 sm:px-5 pt-4 pb-3 shadow-sm overflow-hidden">
                 <Suspense fallback={<SubjectXpPieChartSkeleton />}>
                    <AsyncSubjectXpPieChart promise={subjectXpDistributionPromise} />
                 </Suspense>
              </div>
            </section>
          </div>

        {/* ── Main Content Area ── */}
        <div className="flex flex-col gap-8 lg:gap-10 w-full my-8">
          {/* ── Row 1: Statistics & Revisions ── */}
          <div className="flex flex-col lg:flex-row gap-8 lg:gap-10 w-full items-stretch">
            {/* Statistics */}
            <TourStep target="Statistics" placement="right" rounded="rounded-3xl" className="w-full lg:w-80 xl:w-96 lg:shrink-0 flex flex-col">
              <h2 className="text-sm sm:text-base font-bold text-foreground mb-3 sm:mb-4">
                Statistics
              </h2>

              <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-3 sm:mb-4">
                <Suspense fallback={<StatCardSkeleton variant="default"/>}>
                  <AsyncStatCardProgress promise={accuracyPromise} />
                </Suspense>
                
                <Suspense fallback={<StatCardSkeleton variant="default" />}>  
                  <AsyncStatCardAccuracy promise={accuracyPromise} />
                </Suspense>
              </div>

              <div className="flex-1 flex flex-col">
                <Suspense fallback={<StatCardSkeleton variant="first" />}>
                  <AsyncStatCardXp promise={streakPromise} />
                </Suspense>
              </div>
            </TourStep>

            {/* Today's Revisions + Backlogs */}
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 flex-1 min-w-0">
              {/* Today's Revisions */}
               <section className="flex-1 flex flex-col min-w-0">
                 <h2 className="text-sm sm:text-base font-bold text-foreground mb-3 sm:mb-4 flex items-center gap-2">
                   <span className="truncate">Today&apos;s Revisions</span>
                   <span className="shrink-0 text-xs px-2 py-0.5 bg-muted text-muted-foreground rounded-full font-semibold">
                     <Suspense fallback={<div className="w-3 h-3 rounded-full bg-muted-foreground/30 animate-pulse my-0.5" />}>
                       <AsyncTodayRevisionsCount promise={revisionPromise} />
                     </Suspense>
                   </span>
                 </h2>
                 <div className="flex-1">
                  <Suspense fallback={<RevisionBackSkeleton />}>
                   <AsyncTodayRevisions promise={revisionPromise} />
                  </Suspense>
                 </div>
               </section>

               {/* Backlogs */}
               <section className="flex-1 flex flex-col min-w-0">
                 <h2 className="text-sm sm:text-base font-bold text-foreground mb-3 sm:mb-4 flex items-center gap-2">
                   <span className="truncate">Backlogs</span>
                   <span className="shrink-0 text-xs px-2 py-0.5 bg-muted text-muted-foreground rounded-full font-semibold">
                     <Suspense fallback={<div className="w-3 h-3 rounded-full bg-muted-foreground/30 animate-pulse my-0.5" />}>
                       <AsyncBacklogsCount promise={revisionPromise} />
                     </Suspense>
                   </span>
                 </h2>
                 <div className="flex-1">
                  <Suspense fallback={<RevisionBackSkeleton />}>
                   <AsyncBacklogs promise={revisionPromise} />
                  </Suspense>
                 </div>
               </section>
            </div>
          </div>

          {/* ── Row 2: Weak Topics & Subject-wise Performance ── */}
          <div className="flex flex-col lg:flex-row gap-8 lg:gap-10 w-full items-start">
            {/* Weak Topics */}
            <section className="w-full lg:w-80 xl:w-96 lg:shrink-0 flex flex-col min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-foreground mb-3 sm:mb-4">
                Weak Topics
              </h2>
              <div className="w-full min-w-0">
                <Suspense fallback={<WeakTopicSkeleton />}>
                  <AsyncWeakTopics promise={weakTopicsPromise} />
                </Suspense>
              </div>
            </section>

            {/* Subject-wise Performance Chart */}
            <section className="flex-1 flex flex-col min-w-0 w-full">
              <h2 className="text-sm sm:text-base font-bold text-foreground mb-3 sm:mb-4">
                Subject-wise Performance
              </h2>
              <TourStep target="SubjectPerformance" placement="top" rounded="rounded-3xl" className="w-full">
                <div className="w-full h-48 sm:h-56 md:h-64 lg:h-72 bg-card border border-border rounded-2xl sm:rounded-3xl p-3 sm:p-4 md:p-6 shadow-sm overflow-hidden">
                  <Suspense fallback={<SubjectPerformanceChartSkeleton />}>
                    <AsyncSubjectPerformance promise={subjectWisePromise} />
                  </Suspense>
                </div>
              </TourStep>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
