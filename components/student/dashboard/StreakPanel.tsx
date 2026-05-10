"use client";

import { Card } from "@/components/ui/card";
import { Flame } from "lucide-react";
import { calculateMissingDays } from "@/lib/gamification/streak";

interface StreakPanelProps {
  currentStreak?: number;
  lastActiveDate?: Date | null;
  longestStreak?: number;
}

export function StreakPanel({
  currentStreak = 1,
  lastActiveDate,
  longestStreak = 1,
}: StreakPanelProps) {

  const generateDays = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const days = [];
    const dayLabels = ["M", "T", "W", "Th", "F", "Sa", "Su"];

    let lastActiveDateObj: Date | null = null;

    if (lastActiveDate) {
      lastActiveDateObj = new Date(lastActiveDate);
      lastActiveDateObj.setHours(0, 0, 0, 0);
    }

    const missingDays = calculateMissingDays(lastActiveDateObj, today);

    let streakEndDate: Date | null = null;

    if (lastActiveDateObj) {
      if (missingDays === 0) {
        // continuous streak → include today
        streakEndDate = new Date(today);
      } else {
        //  streak broken
        streakEndDate = new Date(lastActiveDateObj);
      }
    }

    const streakStartDate = streakEndDate
      ? new Date(
          streakEndDate.getTime() -
            (currentStreak - 1) * 24 * 60 * 60 * 1000
        )
      : null;

    for (let i = 6; i >= 0; i--) {
      const currentDate = new Date(today);
      currentDate.setDate(today.getDate() - i);

      let status: "completed" | "missed" | "upcoming" = "upcoming";

      if (currentDate > today) {
        status = "upcoming";
      } else if (streakStartDate && streakEndDate) {
        if (
          currentDate >= streakStartDate &&
          currentDate <= streakEndDate
        ) {
          status = "completed";
        } else {
          status = "missed";
        }
      } else if (currentDate < today) {
        status = "missed";
      }

      days.push({
        label:
          dayLabels[
            currentDate.getDay() === 0
              ? 6
              : currentDate.getDay() - 1
          ],
        status,
      });
    }


    return days;
  };

  const days = generateDays();

  return (
    <Card className="h-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 p-4 sm:p-5 md:p-6 rounded-2xl border border-b-8 border-border">
      {/* Flame + streak count */}
      <div className="flex items-center gap-2 sm:gap-5 shrink-0 min-w-0">
        <Flame className="w-6 h-6 sm:w-7 sm:h-7 md:w-10 md:h-10 text-chart-4 fill-chart-4 shrink-0" />
        <div className="flex flex-col">
          <h2 className="text-base sm:text-xl font-bold text-foreground whitespace-nowrap">
            Current streak: {currentStreak}
          </h2>
          <h2 className="text-base sm:text-xl font-bold text-foreground whitespace-nowrap">
            Max streak: {longestStreak}
          </h2>
        </div>
      </div>

      {/* Day bubbles */}
      <div className="flex justify-between sm:justify-end gap-1 sm:gap-2 md:gap-3 w-full sm:w-auto overflow-hidden">
        {days.map((day, i) => (
          <div
            key={i}
            className={[
              "flex-1 sm:flex-none",
              "max-w-10 sm:max-w-none",
              "aspect-square sm:aspect-auto sm:w-9 sm:h-9 md:w-10 md:h-10",
              "flex items-center justify-center rounded-full",
              "text-xs sm:text-sm font-bold select-none",
              day.status === "completed"
                ? "bg-primary text-primary-foreground"
                : day.status === "missed"
                  ? "border-2 border-dashed border-border text-muted-foreground/50"
                  : "border-2 border-primary text-primary",
            ].join(" ")}
          >
            {day.label}
          </div>
        ))}
      </div>
    </Card>
  );
}