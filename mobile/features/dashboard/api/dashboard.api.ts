import client from '@core/api/client';

export interface WeekDay { label: string; date: string; active: boolean; }
export interface ActivityDay { date: string; label: string; topics: number; revisions: number; quizzes: number; xp: number; }
export interface SubjectFocus { subject: string; xp: number; color: string; }
export interface SubjectPerformance { subject: string; accuracy: number; progress: number; }
export interface RevisionItem { id: number; title: string; subjectName: string; revisionCount: number; nextRevisionDate: string; }
export interface BacklogItem { id: number; title: string; subjectName: string; revisionCount: number; dueDate: string; overdueSince: string; }
export interface WeakTopic { id: number; title: string; accuracy: number; }

export interface DashboardData {
  student: {
    name: string;
    loginId: string;
    xp: number;
    streak: number;
    longestStreak: number;
    streakFreeze: number;
    lastActiveDate: string | null;
    // Streak recovery fields (from web FreezesPanel)
    missingDays?: number;
    pendingMissingDays?: number;
    recoverableStreak?: number;
  };
  level: {
    level: number;
    title: string;
    nextTitle: string | null;
    requiredForNext: number | null;
  };
  stats: {
    overallProgress: number;
    overallAccuracy: number;
    totalXp: number;
  };
  weekDays: WeekDay[];
  activityData: ActivityDay[];
  subjectFocus: SubjectFocus[];
  subjectPerformance: SubjectPerformance[];
  todayRevisions: RevisionItem[];
  backlogs: BacklogItem[];
  weakTopics: WeakTopic[];
}

export async function getDashboardData(): Promise<DashboardData> {
  const response = await client.get<{ ok: boolean; data: DashboardData }>('/student/dashboard');
  return response.data.data;
}

export interface ApplyStreakFreezePayload {
  missingDays: number;
  freezesUsed: number;
  xpSpent: number;
  previousStreak?: number;
}

export interface ApplyStreakFreezeResult {
  current_streak: number;
  longest_streak: number;
  streak_freeze: number;
  total_xp: number;
}

export async function applyStreakFreeze(payload: ApplyStreakFreezePayload): Promise<ApplyStreakFreezeResult> {
  const response = await client.post<{ ok: boolean; data: ApplyStreakFreezeResult }>('/student/streak-freeze/apply', payload);
  return response.data.data;
}
