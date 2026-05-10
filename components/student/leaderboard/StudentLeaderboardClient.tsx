"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import LeaderboardContent from "@/components/student/leaderboard/LeaderboardContent";
import type { LeaderboardData } from "@/components/student/leaderboard/LeaderboardList";
import type { BadgeTier, BadgeCategory } from "@prisma/client";

interface AllBadgeDef {
  id: number;
  name: string;
  category: BadgeCategory;
  tier: BadgeTier;
  description: string;
  xp_reward: number;
}

interface StudentProgress {
  topicsCompleted: number;
  avgScore: number;
  streakDays: number;
  consecutiveFullScores: number;
  revisionSum?: number;
}

interface EarnedBadge {
  badgeId: number;
  name: string;
  category: BadgeCategory;
  tier: BadgeTier;
  earnedAt: string;
  description?: string;
  xpReward?: number;
  isEarned?: boolean;
  requirement?: string;
}

interface LeaderboardResponse {
  leaderboard: LeaderboardData[];
  currentUserData: LeaderboardData | null;
  allBadges?: AllBadgeDef[];
}

function LoadingSpinner() {
  return (
    <div className="flex flex-1 items-center justify-center min-h-[400px]">
      <div className="flex flex-col items-center gap-3">
        <div className="size-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <span className="text-muted-foreground text-sm">Loading leaderboard…</span>
      </div>
    </div>
  );
}

function MissingClassSubjectMessage() {
  return (
    <div className="flex flex-1 items-center justify-center min-h-[400px] px-6">
      <div className="max-w-md text-center space-y-4">
        <h1 className="text-2xl font-bold text-foreground">Class leaderboard</h1>
        <p className="text-sm text-muted-foreground">
          Open the leaderboard from a book you&apos;re studying, or add{" "}
          <code className="rounded bg-muted px-1 text-xs text-foreground">?classSubjectId=…</code>{" "}
          to the URL.
        </p>
        <Link
          href="/student/learn/subject"
          className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
          Go to My Books
        </Link>
      </div>
    </div>
  );
}

export type StudentLeaderboardClientProps = {
  /**
   * When the URL has no `classSubjectId`, use this (default `"1"` for legacy `/student/leaderboard`).
   */
  fallbackClassSubjectId?: string;
  /**
   * Leaderboard scope: 'class' (Grade-level total XP) or 'subject' (Specific subject XP).
   */
  scope?: "class" | "subject";
  /**
   * If true, require `classSubjectId` in the query string (learn flow).
   */
  requireClassSubjectIdInUrl?: boolean;
};

function StudentLeaderboardInner({
  fallbackClassSubjectId = "1",
  requireClassSubjectIdInUrl = false,
  scope = "subject",
}: StudentLeaderboardClientProps) {
  const searchParams = useSearchParams();
  const param = searchParams.get("classSubjectId");
  const missingClassSubject =
    requireClassSubjectIdInUrl && (param === null || param === "");
  const classSubjectId = missingClassSubject ? "" : (param ?? fallbackClassSubjectId);

  const [searchQuery, setSearchQuery] = useState("");
  const [data, setData] = useState<LeaderboardResponse>({
    leaderboard: [],
    currentUserData: null,
  });
  const [loading, setLoading] = useState(() => !missingClassSubject);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (missingClassSubject) {
      setLoading(false);
      return;
    }

    const fetchLeaderboard = async () => {
      try {
        setLoading(true);
        setError(null);
        const params = new URLSearchParams({ classSubjectId, scope });
        const res = await fetch(`/api/leaderboard?${params}`);
        if (res.status === 401) throw new Error("Please sign in to view the leaderboard.");
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        const result: LeaderboardResponse = await res.json();
        setData(result ?? { leaderboard: [], currentUserData: null });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load leaderboard");
        setData({ leaderboard: [], currentUserData: null });
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [classSubjectId, missingClassSubject, scope]);

  if (missingClassSubject) return <MissingClassSubjectMessage />;
  if (loading) return <LoadingSpinner />;
  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-[400px]">
        <div className="text-sm text-destructive">{error}</div>
      </div>
    );
  }

  return (
    <div className="h-full w-full overflow-y-auto">
      <LeaderboardContent
        leaderboard={data.leaderboard}
        currentUserData={data.currentUserData}
        allBadges={data.allBadges || []}
        earnedBadges={(data.currentUserData as any)?.badges || []}
        progress={(data.currentUserData as any)?.progress}
        onSearch={setSearchQuery}
        searchQuery={searchQuery}
      />
    </div>
  );
}

export function StudentLeaderboardClient(props: StudentLeaderboardClientProps) {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <StudentLeaderboardInner {...props} />
    </Suspense>
  );
}
