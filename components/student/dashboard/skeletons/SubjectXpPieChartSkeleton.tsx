"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const LEGEND_BAR_WIDTHS = ["w-12", "w-16", "w-[3.25rem]"] as const;

export function SubjectXpPieChartSkeleton() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center pt-2 gap-4">
      <div className="relative flex items-center justify-center">
        <div
          className={cn(
            "h-[170px] w-[170px] rounded-full border-[25px] animate-pulse",
            "border-muted border-t-border border-r-muted/80 border-b-border border-l-muted/80",
          )}
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-2">
        {LEGEND_BAR_WIDTHS.map((widthClass, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <Skeleton className="h-2.5 w-2.5 shrink-0 rounded-full" />
            <Skeleton className={cn("h-2.5", widthClass)} />
          </div>
        ))}
      </div>
    </div>
  );
}
