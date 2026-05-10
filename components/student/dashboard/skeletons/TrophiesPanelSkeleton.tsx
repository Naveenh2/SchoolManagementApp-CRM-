"use client";

import { Skeleton } from "@/components/ui/skeleton";

export default function TrophiesPanelSkeleton() {
  return (
    <div className="flex h-full min-w-0 w-full flex-col justify-center gap-2 rounded-2xl border-2 border-border border-b-8 bg-card p-4 shadow-sm sm:rounded-3xl sm:p-5 md:p-6">
      {/* Icon + level label + title — mirrors TrophiesPanel layout */}
      <div className="flex min-w-0 items-center gap-3">
        <Skeleton className="hidden h-8 w-8 shrink-0 rounded-lg lg:block" />

        <div className="flex min-w-0 flex-col gap-1.5">
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-4 w-32 sm:h-5 sm:w-40" />
        </div>
      </div>

      {/* Next level hint — mirrors the !isMaxLevel block */}
      <div className="flex items-center justify-between gap-2 rounded">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3 w-36 sm:w-44" />
          <Skeleton className="h-3 w-28 sm:w-36" />
        </div>
      </div>
    </div>
  );
}
