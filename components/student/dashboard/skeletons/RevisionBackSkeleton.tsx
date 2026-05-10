"use client";

export function RevisionBackSkeleton() {
  return (
    <div className="relative w-full min-h-56 sm:min-h-64 md:min-h-72 flex flex-col justify-center">
      {/* Card Stack — 3 stacked placeholders mimicking diff=0,1,2 (see TodayRevisions) */}
      <div className="relative w-full z-10 min-h-52 sm:min-h-60 md:min-h-64">
        {/* diff=2 (back card) */}
        <div className="absolute top-0 left-0 w-full z-[8] translate-y-5 scale-[0.92] opacity-70">
          <div className="relative p-4 sm:p-5 md:p-6 rounded-2xl sm:rounded-3xl border-2 border-b-8 border-border bg-muted/80 flex flex-col min-h-48 sm:min-h-52" />
        </div>

        {/* diff=1 (middle card) */}
        <div className="absolute top-0 left-0 w-full z-[9] translate-y-2.5 scale-[0.96] opacity-[0.85]">
          <div className="relative p-4 sm:p-5 md:p-6 rounded-2xl sm:rounded-3xl border-2 border-b-8 border-border bg-muted flex flex-col min-h-48 sm:min-h-52" />
        </div>

        {/* diff=0 (front/current card) */}
        <div className="relative w-full z-10">
          <div className="relative p-4 sm:p-5 md:p-6 rounded-2xl sm:rounded-3xl border-2 border-b-8 border-primary shadow-lg bg-primary/10 flex flex-col gap-3 sm:gap-4">
            <div className="h-3 sm:h-4 w-20 sm:w-24 rounded bg-muted animate-pulse" />

            <div className="flex flex-col gap-2 h-14 sm:h-16">
              <div className="h-5 sm:h-6 md:h-7 w-4/5 rounded bg-muted animate-pulse" />
              <div className="h-5 sm:h-6 md:h-7 w-3/5 rounded bg-muted animate-pulse" />
            </div>

            <div className="flex justify-between gap-2 flex-wrap">
              <div className="h-3 sm:h-4 w-36 sm:w-44 rounded bg-muted animate-pulse" />
              <div className="h-3 sm:h-4 w-28 sm:w-36 rounded bg-muted animate-pulse" />
            </div>

            <div className="flex items-center justify-center mt-auto">
              <div className="h-9 sm:h-12 w-full rounded-xl sm:rounded-2xl bg-muted animate-pulse" />
            </div>
          </div>
        </div>
      </div>

      {/* Pagination dots — mirrors TodayRevisions */}
      <div className="flex items-center justify-center gap-1.5 sm:gap-2 mt-6 sm:mt-8 z-20">
        <div className="w-5 sm:w-6 h-2 rounded-full bg-primary animate-pulse" />
        <div className="w-2 h-2 rounded-full bg-muted-foreground/30 animate-pulse" />
        <div className="w-2 h-2 rounded-full bg-muted-foreground/30 animate-pulse" />
      </div>
    </div>
  );
}
