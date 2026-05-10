"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StreakFreezeDialog } from "@/components/student/dashboard/StreakFreezeDialog";

interface FreezesPanelProps {
  streakFreeze: number;
  missingDays?: number;
  totalXp?: number;
  currentStreak?: number;
  longestStreak?: number;
  pendingMissingDays?: number;
  recoverableStreak?: number;
}

export function FreezesPanel({
  streakFreeze,
  missingDays = 0,
  totalXp = 0,
  currentStreak = 0,
  longestStreak = 0,
  pendingMissingDays = 0,
  recoverableStreak = 0,
}: FreezesPanelProps) {
  const [dialogOpen, setDialogOpen] = useState(false);

  // Recovery detection logic
  // Priority 1: Persistent data for today from DB columns (populated at login/dashboard visit)
  // Priority 2: Live missing days if they are positive
  // Priority 3: Auto-detect if a streak was just reset today (missingDays is 0 but streak is 1)
  const hasLostStreakToday = (missingDays === 0 || missingDays === 1) && currentStreak === 1 && longestStreak > 1;
  const effectiveMissingDays = pendingMissingDays > 0 
    ? pendingMissingDays 
    : (missingDays > 0 ? missingDays : (hasLostStreakToday ? 1 : 0));
  
  const effectivePreviousStreak = recoverableStreak > 0 
    ? recoverableStreak 
    : currentStreak;

  const showButton = effectiveMissingDays > 0;


  return (
    <>
      <Card className="h-full flex flex-col items-center justify-center gap-2 p-4 sm:p-5 md:p-6 rounded-2xl sm:rounded-3xl border-2 border-b-8 border-border shadow-sm relative">
        <div className="flex items-center gap-2">
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="shrink-0 w-6 h-6 sm:w-7 sm:h-7"
            aria-hidden={true}
          >
            <path
              d="M12 2L2 7L12 12L22 7L12 2Z"
              className="fill-primary/90"
            />
            <path
              d="M2 7V17L12 22V12L2 7Z"
              className="fill-primary"
            />
            <path
              d="M22 7V17L12 22V12L22 7Z"
              className="fill-primary/70"
            />
          </svg>
          <span className="text-xl sm:text-2xl font-bold text-foreground">{streakFreeze}</span>
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground font-medium text-center leading-snug">
          Streak Freezes Remaining
        </p>

        {showButton && (
          <Button
            type="button"
            variant="default"
            size="sm"
            className="mt-2 rounded-lg text-xs sm:text-sm font-semibold"
            onClick={() => setDialogOpen(true)}
          >
            Review Streak
          </Button>
        )}
      </Card>

      {dialogOpen && (
        <StreakFreezeDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          missingDays={effectiveMissingDays}
          currentStreak={effectivePreviousStreak}
          longestStreak={longestStreak}
          streakFreezes={streakFreeze}
          totalXp={totalXp}
        />
      )}
    </>
  );
}
