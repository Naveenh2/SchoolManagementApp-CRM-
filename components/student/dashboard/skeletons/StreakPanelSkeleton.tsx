"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export default function StreakPanelSkeleton() {
  return (
    <div className="h-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 p-4 sm:p-5 md:p-6 rounded-2xl border border-b-8 border-border">
      {/* Flame + streak count — mirrors: flex items-center gap-2 sm:gap-5 shrink-0 min-w-0 */}
      <div className="flex items-center gap-2 sm:gap-5 shrink-0 min-w-0">
        {/* Flame icon placeholder — mirrors: w-6 h-6 sm:w-7 sm:h-7 md:w-10 md:h-10 */}
        <Skeleton className="w-6 h-6 sm:w-7 sm:h-7 md:w-10 md:h-10 shrink-0 rounded-md" />

        {/* Two text lines — mirrors the two <h2> elements */}
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 sm:h-5 md:h-6 w-36 sm:w-44 md:w-52" />
          <Skeleton className="h-4 sm:h-5 md:h-6 w-28 sm:w-36 md:w-44" />
        </div>
      </div>

      {/* Day bubbles — mirrors: flex justify-between sm:justify-end gap-1 sm:gap-2 md:gap-3 w-full sm:w-auto overflow-hidden */}
      <div className="flex justify-between sm:justify-end gap-1 sm:gap-2 md:gap-3 w-full sm:w-auto overflow-hidden">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <Skeleton
            key={i}
            className={cn(
              "flex-1 sm:flex-none",
              "max-w-10 sm:max-w-none",
              "aspect-square sm:aspect-auto sm:w-9 sm:h-9 md:w-10 md:h-10",
              "rounded-full",
            )}
          />
        ))}
      </div>
    </div>
  );
}