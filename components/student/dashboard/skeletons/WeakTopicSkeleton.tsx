"use client";

import { Skeleton } from "@/components/ui/skeleton";

export function WeakTopicSkeleton() {
  return (
    <div className="relative w-full h-48 sm:h-56 md:h-64">
      {/* Card — mirrors WeakTopicsCard: rounded-2xl sm:rounded-3xl border-2 border-b-8 bg-warning/10 border-warning */}
      <div className="rounded-2xl sm:rounded-3xl border-2 border-b-8 border-warning bg-warning/10 shadow-sm h-full w-full">
        <div className="flex flex-col items-center justify-center h-full pb-6 sm:pb-10 px-4 sm:px-6 gap-3">
          {/* Topic title — mirrors line-clamp-2 title lines */}
          <div className="flex flex-col items-center gap-2 w-full">
            <Skeleton className="h-5 sm:h-6 md:h-7 w-3/5 max-w-full" />
            <Skeleton className="h-5 sm:h-6 md:h-7 w-2/5 max-w-full" />
          </div>

          {/* Accuracy line */}
          <Skeleton className="h-5 sm:h-6 w-32 sm:w-36" />
        </div>
      </div>

      {/* Progress indicator — mirrors WeakTopicsCard overlay */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 px-3 py-1.5 bg-card/70 backdrop-blur rounded-xl border border-border z-10">
        <Skeleton className="h-2 w-6 rounded-full bg-foreground/40" />
        <Skeleton className="h-2 w-2 rounded-full bg-muted-foreground/50" />
        <Skeleton className="h-2 w-2 rounded-full bg-muted-foreground/50" />
      </div>
    </div>
  );
}
