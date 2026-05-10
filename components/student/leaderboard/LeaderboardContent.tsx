"use client";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import TopRankerCard from "./TopRankerCard";
import LeaderboardList, { type LeaderboardData } from "./LeaderboardList";
import BadgesPanel from "@/components/student/badges/BadgesPanel";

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

interface LeaderboardContentProps {
  leaderboard: LeaderboardData[];
  currentUserData: LeaderboardData | null;
  onSearch?: (query: string) => void;
  searchQuery?: string;
  // Badge props
  allBadges: AllBadgeDef[];
  earnedBadges: EarnedBadge[];
  progress?: StudentProgress;
}

export default function LeaderboardContent({
  leaderboard,
  currentUserData,
  onSearch,
  searchQuery = "",
  allBadges,
  earnedBadges,
  progress,
}: LeaderboardContentProps) {

  // Top 3 always shows the overall podium regardless of search
  const topThree = leaderboard.slice(0, 3) as (LeaderboardData & { rank: 1 | 2 | 3 })[];

  // Filtered list for the ranked section
  const filteredList = searchQuery
    ? leaderboard.filter((u) =>
        u.user.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : leaderboard;

  return (
    <div className="h-full min-h-0 w-full overflow-y-auto bg-muted px-6 py-8">
      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-foreground">Leaderboard</h1>
      </div>

      {/* ── Podium — 2nd · 1st · 3rd ── */}
      {topThree.length > 0 && (
        <div className="flex justify-center items-end gap-4 mb-8">
          {/* 2nd — left, slightly shorter */}
          <div className="flex-1 max-w-[220px] self-end">
            {topThree[1] && (
              <TopRankerCard
                user={topThree[1]}
                rank={2}
                isFirst={false}
                isCurrentUser={currentUserData?.student_id === topThree[1].student_id}
              />
            )}
          </div>

          {/* 1st — center, taller */}
          <div className="flex-1 max-w-[260px]">
            {topThree[0] && (
              <TopRankerCard
                user={topThree[0]}
                rank={1}
                isFirst={true}
                isCurrentUser={currentUserData?.student_id === topThree[0].student_id}
              />
            )}
          </div>

          {/* 3rd — right, slightly shorter */}
          <div className="flex-1 max-w-[220px] self-end">
            {topThree[2] && (
              <TopRankerCard
                user={topThree[2]}
                rank={3}
                isFirst={false}
                isCurrentUser={currentUserData?.student_id === topThree[2].student_id}
              />
            )}
          </div>
        </div>
      )}

      {/* ── Main Content: Grid for Leaderboard and Badges ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start max-w-[1600px] mx-auto">
        {/* Ranked list card */}
        <div className="lg:col-span-1">
          <Card className="p-6 border border-border bg-card shadow-sm h-full">
            <h2 className="text-lg font-bold text-foreground mb-4">Leaderboards</h2>

            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search for a name on the leaderboard"
                className="pl-10 bg-muted border-border rounded-xl text-sm placeholder:text-muted-foreground focus-visible:ring-ring"
                value={searchQuery}
                onChange={(e) => onSearch?.(e.target.value)}
              />
            </div>

            <LeaderboardList users={filteredList} highlightedUser={currentUserData} />
          </Card>
        </div>

        {/* Badges Panel */}
        <div className="lg:col-span-1 h-full sticky top-8">
          <BadgesPanel
            allBadges={allBadges}
            earnedBadges={earnedBadges}
            progress={progress}
          />
        </div>
      </div>
    </div>
  );
}
