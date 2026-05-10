"use client";

import { Zap } from "lucide-react";

import { cn } from "@/lib/utils";

export interface LeaderboardData {
  student_id: number;
  school_id: number;
  /** Subject-scoped XP for the leaderboard’s class (ranking). */
  total_xp: number;
  current_streak: number;
  longest_streak: number;
  last_active_date: string | null;
  rank: number;
  user: {
    id: number;
    name: string;
  };
}

interface LeaderboardListProps {
  users: LeaderboardData[];
  highlightedUser?: LeaderboardData | null;
}

export default function LeaderboardList({ users, highlightedUser }: LeaderboardListProps) {
  if (users.length === 0) {
    return (
      <div className="py-8 text-center text-muted-foreground text-sm">
        No students found.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {users.map((user) => {
        const isHighlighted = highlightedUser?.student_id === user.student_id;
        const initial = user.user.name.charAt(0).toUpperCase();
        const displayName = isHighlighted ? "You" : user.user.name;

        return (
          <div
            key={user.student_id}
            className={cn(
              "flex items-center justify-between rounded-xl border px-4 py-3 transition-colors",
              isHighlighted
                ? "border-primary bg-sidebar-accent"
                : "border-border bg-card hover:bg-muted",
            )}
          >
            <div className="flex flex-1 items-center gap-3">
              {/* Rank number */}
              <span className="min-w-[28px] text-sm font-medium text-muted-foreground">
                {user.rank}.
              </span>

              {/* Avatar */}
              <div
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                  isHighlighted
                    ? "bg-primary text-primary-foreground"
                    : "bg-primary/10 text-primary",
                )}
              >
                {initial}
              </div>

              {/* Name */}
              <span
                className={cn(
                  "font-medium",
                  isHighlighted ? "text-primary" : "text-foreground",
                )}
              >
                {displayName}
              </span>
            </div>

            {/* XP */}
            <div className="flex items-center gap-1">
              <Zap className="h-4 w-4 fill-chart-5 text-chart-5" />
              <span
                className={cn(
                  "text-sm font-bold",
                  isHighlighted ? "text-primary" : "text-chart-5",
                )}
              >
                {user.total_xp}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
