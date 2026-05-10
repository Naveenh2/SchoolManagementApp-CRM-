"use client";

export function SubjectPerformanceChartSkeleton() {
  return (
    <section className="flex-1 flex flex-col min-w-0 w-full">
      {/* Section title — mirrors: text-sm sm:text-base font-bold mb-3 sm:mb-4 */}
      <div className="h-4 sm:h-5 w-44 sm:w-52 bg-muted rounded animate-pulse mb-3 sm:mb-4" />

      {/* Chart container — mirrors: h-48 sm:h-56 md:h-64 lg:h-72 border rounded-2xl sm:rounded-3xl p-3 sm:p-4 md:p-6 */}
      <div className="w-full h-48 sm:h-56 md:h-64 lg:h-72 bg-card border border-border rounded-2xl sm:rounded-3xl p-3 sm:p-4 md:p-6 shadow-sm overflow-hidden flex flex-col justify-between">

        {/* Bar chart body */}
        <div className="flex-1 flex items-end gap-2 sm:gap-3 md:gap-4 px-1 pb-2">
          {/* CartesianGrid implied by background; render 5 subject bar-groups */}
          {[0.6, 0.85, 0.45, 0.75, 0.55].map((heightRatio, i) => (
            <div key={i} className="flex-1 flex flex-col items-center justify-end gap-1 h-full">
              <div className="w-full flex items-end justify-center gap-0.5 sm:gap-1 h-[85%]">
                {/* accuracy bar */}
                <div
                  className="flex-1 bg-muted rounded-sm animate-pulse"
                  style={{ height: `${heightRatio * 100}%` }}
                />
                {/* progress bar */}
                <div
                  className="flex-1 bg-muted/60 rounded-sm animate-pulse"
                  style={{ height: `${(heightRatio * 0.7) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* XAxis labels — mirrors: tickFormatter slices to 3 chars */}
        <div className="flex gap-2 sm:gap-3 md:gap-4 px-1 mt-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex-1 flex justify-center">
              <div className="h-2.5 sm:h-3 w-6 sm:w-8 bg-muted rounded animate-pulse" />
            </div>
          ))}
        </div>

        {/* Legend — mirrors: ChartLegend at bottom with two items */}
        <div className="flex items-center justify-center gap-4 pt-2 sm:pt-3">
          <div className="flex items-center gap-1.5">
            <div className="h-2 w-2 rounded-sm bg-muted animate-pulse" />
            <div className="h-2.5 w-12 sm:w-14 bg-muted rounded animate-pulse" />
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2 w-2 rounded-sm bg-muted animate-pulse" />
            <div className="h-2.5 w-12 sm:w-14 bg-muted rounded animate-pulse" />
          </div>
        </div>
      </div>
    </section>
  );
}
