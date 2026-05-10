"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface StatCardSkeletonProps {
  variant?: "first" | "default";
}

export function StatCardSkeleton({ variant = "default" }: StatCardSkeletonProps) {
  const isFirst = variant === "first";

  return (
    <div
      className={cn(
        "p-4 sm:p-6 md:p-8 rounded-2xl border-2 border-b-8 border-border shadow-none bg-card flex-1",
        isFirst ? "flex flex-row items-center gap-3 sm:gap-2" : "flex flex-col gap-2",
      )}
    >
      {/* Icon — mirrors: w-6 sm:w-7 md:w-8 h-6 sm:h-7 md:h-8 */}
      <Skeleton className="w-6 sm:w-7 md:w-8 h-6 sm:h-7 md:h-8 shrink-0" />

      <div className={cn(!isFirst && "flex flex-col", "gap-1")}>
        {/* Value — mirrors: text-xl sm:text-2xl md:text-3xl font-extrabold */}
        <Skeleton className="h-7 sm:h-8 md:h-9 w-16 sm:w-20" />
        {/* Label — mirrors: text-xs sm:text-sm md:text-base */}
        <Skeleton className="h-3 sm:h-4 md:h-5 w-24 sm:w-28 md:w-32" />
      </div>
    </div>
  );
}