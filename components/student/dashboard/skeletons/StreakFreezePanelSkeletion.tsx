"use client";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function StreakFreezePanelSkeleton() {
  return (
    <Card className="h-full flex flex-col items-center justify-center gap-2 p-4 sm:p-5 md:p-6 rounded-2xl sm:rounded-3xl border-2 border-b-8 border-border shadow-sm relative">
      {/* Icon + count — mirrors: flex items-center gap-2 */}
      <div className="flex items-center gap-2">
        <Skeleton className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
        <Skeleton className="h-6 sm:h-7 w-6" />
      </div>

      {/* Label — mirrors: text-xs sm:text-sm text-center */}
      <div className="flex flex-col items-center gap-1.5">
        <Skeleton className="h-3 sm:h-3.5 w-28 sm:w-36" />
        <Skeleton className="h-3 sm:h-3.5 w-20 sm:w-24" />
      </div>
    </Card>
  );
}
