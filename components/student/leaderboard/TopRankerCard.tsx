"use client";

import { Card } from "@/components/ui/card";
import { Zap } from "lucide-react";
import type { LeaderboardData } from "./LeaderboardList";

interface TopRankerCardProps {
  user: LeaderboardData;
  rank: 1 | 2 | 3;
  isFirst?: boolean;
  isCurrentUser?: boolean;
}

const rankConfig = {
  1: { label: "1st", badgeClassName: "bg-primary text-primary-foreground" },
  2: { label: "2nd", badgeClassName: "bg-chart-2 text-accent-foreground" },
  3: { label: "3rd", badgeClassName: "bg-grey-400 text-primary-foreground" },
} as const;

export default function TopRankerCard({
  user,
  rank,
  isFirst = false,
  isCurrentUser = false,
}: TopRankerCardProps) {
  const config = rankConfig[rank];
  const initial = user.user.name.charAt(0).toUpperCase();

  return (
    <Card
      className={`flex flex-col items-center gap-4 border-border shadow-sm transition-all hover:shadow-md
        ${isFirst ? "py-10 px-8 min-h-[220px]" : "py-8 px-6 min-h-[200px]"}
        ${isCurrentUser ? "ring-2 ring-primary" : ""}
      `}
    >
      {/* Avatar with rank badge underneath */}
      <div className="flex flex-col items-center gap-2">
        <div
          className={`${isFirst ? "w-20 h-20 text-3xl" : "w-16 h-16 text-2xl"} rounded-full flex items-center justify-center font-bold bg-sidebar-accent text-primary`}
        >
          {initial}
        </div>
        {/* Rank badge overlapping bottom of avatar */}
        <span
          className={`-mt-4 text-xs font-bold px-3 py-1 rounded-full ${config.badgeClassName}`}
        >
          {config.label}
        </span>
      </div>

      {/* Name */}
      <p className={`${isFirst ? "text-xl" : "text-base"} font-bold text-foreground text-center leading-tight`}>
        {user.user.name}
        {isCurrentUser && (
          <span className="block text-xs text-primary font-semibold mt-0.5">(You)</span>
        )}
      </p>

      {/* XP */}
      <div className="flex items-center gap-1">
        <Zap className="w-4 h-4 text-chart-5 fill-chart-5" />
        <span className={`font-bold ${isFirst ? "text-base" : "text-sm"} text-chart-5`}>
          {user.total_xp}
        </span>
      </div>
    </Card>
  );
}
