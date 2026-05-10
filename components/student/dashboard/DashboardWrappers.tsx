import { StreakPanel } from "@/components/student/dashboard/StreakPanel";
import { FreezesPanel } from "@/components/student/dashboard/FreezesPanel";
import { TrophiesPanel } from "@/components/student/dashboard/TrophiesPanel";
import { StatCard } from "@/components/student/dashboard/StatCard";
import { WeakTopicsCard } from "@/components/student/dashboard/WeakTopicsCard";
import { TodayRevisions } from "@/components/student/dashboard/TodayRevisions";
import { Backlogs } from "@/components/student/dashboard/Backlogs";
import { Target, Medal, Zap } from "lucide-react";
import { ChartExample } from "@/components/student/dashboard/example-chart";
import { DailyActivityChart } from "@/components/student/dashboard/DailyActivityChart";
import { SubjectXpPieChart } from "@/components/student/dashboard/SubjectXpPieChart";
import {
  getStudentAccuracyAndProgress,
  getStudentXpAndStreak,
  getWeakTopics,
  getRevisionTopics,
  getSubjectWiseAccuracyAndProgress,
  getDailyActivityData,
  getSubjectXpDistribution,
} from "@/features/student/actions/student.action";
import { calculateMissingDays } from "@/lib/gamification/streak";
import { getStartOfToday } from "@/lib/utils";

function splitRevisions(revisions: Awaited<ReturnType<typeof getRevisionTopics>>) {
  const today = getStartOfToday();

  type RevisionType = Awaited<ReturnType<typeof getRevisionTopics>>[number];
  const todayRevisions: RevisionType[] = [];
  const backlogRevisions: RevisionType[] = [];

  for (const r of revisions) {
    const revisionDate = new Date(r.next_revision_at);
    revisionDate.setHours(0, 0, 0, 0);

    if (revisionDate.getTime() === today.getTime()) {
      todayRevisions.push(r);
    } else if (revisionDate.getTime() < today.getTime()) {
      backlogRevisions.push(r);
    }
  }

  return { todayRevisions, backlogRevisions };
}

export async function AsyncStreakPanel({ promise }: { promise: ReturnType<typeof getStudentXpAndStreak> }) {
  const { currentStreak, longestStreak, lastActiveDate } = await promise;
  return <StreakPanel currentStreak={currentStreak} longestStreak={longestStreak} lastActiveDate={lastActiveDate} />;
}

export async function AsyncFreezesPanel({ promise }: { promise: ReturnType<typeof getStudentXpAndStreak> }) {
  const { totalXp, currentStreak, lastActiveDate, streakFreeze, longestStreak, pendingMissingDays, recoverableStreak } = await promise;
  const missingDays = calculateMissingDays(lastActiveDate, new Date());
  return <FreezesPanel streakFreeze={streakFreeze} missingDays={missingDays} totalXp={totalXp} currentStreak={currentStreak} longestStreak={longestStreak} pendingMissingDays={pendingMissingDays} recoverableStreak={recoverableStreak} />;
}

export async function AsyncTrophiesPanel({ promise }: { promise: ReturnType<typeof getStudentXpAndStreak> }) {
  const { totalXp } = await promise;
  return <TrophiesPanel totalXp={totalXp} />;
}

export async function AsyncStatCardProgress({ promise }: { promise: ReturnType<typeof getStudentAccuracyAndProgress> }) {
  const { overallProgress } = await promise;
  return <StatCard
    icon={<Medal className="w-6 sm:w-7 h-6 sm:h-7 text-chart-4 fill-chart-4" />}
    value={`${overallProgress}%`}
    label="Overall Progress"
    borderColorClass="border-chart-4"
    valueColorClass="text-chart-4"
    variant="default"
  />;
}

export async function AsyncStatCardAccuracy({ promise }: { promise: ReturnType<typeof getStudentAccuracyAndProgress> }) {
  const { overallAccuracy } = await promise;
  return <StatCard
    icon={
      <div className="relative">
        <Target className="w-6 sm:w-7 h-6 sm:h-7 text-destructive" />
        <div className="absolute top-2 left-2 w-2.5 h-2.5 bg-destructive rounded-full" />
      </div>
    }
    value={`${overallAccuracy}%`}
    label="Average Accuracy"
    borderColorClass="border-success"
    valueColorClass="text-success"
    variant="default"
  />;
}

export async function AsyncStatCardXp({ promise }: { promise: ReturnType<typeof getStudentXpAndStreak> }) {
  const { totalXp } = await promise;
  return <StatCard
    icon={<Zap className="w-6 sm:w-7 h-6 sm:h-7 text-chart-5 fill-chart-5" />}
    value={`${totalXp} XP`}
    label="Total XP Earned"
    borderColorClass="border-chart-5"
    valueColorClass="text-chart-5"
    variant="first"
  />;
}

export async function AsyncTodayRevisions({ promise }: { promise: ReturnType<typeof getRevisionTopics> }) {
  const revisions = await promise;
  const { todayRevisions } = splitRevisions(revisions);
  return <TodayRevisions revisions={todayRevisions} />;
}

export async function AsyncTodayRevisionsCount({ promise }: { promise: ReturnType<typeof getRevisionTopics> }) {
  const revisions = await promise;
  const { todayRevisions } = splitRevisions(revisions);
  return <>{todayRevisions.length}</>;
}

export async function AsyncBacklogs({ promise }: { promise: ReturnType<typeof getRevisionTopics> }) {
  const revisions = await promise;
  const { backlogRevisions } = splitRevisions(revisions);
  return <Backlogs revisions={backlogRevisions} />;
}

export async function AsyncBacklogsCount({ promise }: { promise: ReturnType<typeof getRevisionTopics> }) {
  const revisions = await promise;
  const { backlogRevisions } = splitRevisions(revisions);
  return <>{backlogRevisions.length}</>;
}

export async function AsyncWeakTopics({ promise }: { promise: ReturnType<typeof getWeakTopics> }) {
  const weakTopics = await promise;
  return <WeakTopicsCard weakTopics={weakTopics} />;
}

export async function AsyncSubjectPerformance({ promise }: { promise: ReturnType<typeof getSubjectWiseAccuracyAndProgress> }) {
  const subjectWiseAccuracyAndProgress = await promise;
  return <ChartExample subjectWiseAccuracyAndProgress={subjectWiseAccuracyAndProgress} />;
}

export async function AsyncDailyActivityChart({ promise }: { promise: ReturnType<typeof getDailyActivityData> }) {
  const data = await promise;
  return <DailyActivityChart data={data} />;
}

export async function AsyncSubjectXpPieChart({ promise }: { promise: ReturnType<typeof getSubjectXpDistribution> }) {
  const data = await promise;
  return <SubjectXpPieChart data={data} />;
}
