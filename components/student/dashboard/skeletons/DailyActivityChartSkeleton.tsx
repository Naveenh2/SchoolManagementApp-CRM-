"use client";

const LEGEND_BAR_WIDTHS = ["w-[52px]", "w-[40px]", "w-[44px]"] as const;

const BAR_HEIGHTS_PCT = [
  30, 45, 60, 38, 70, 55, 42, 80, 65, 50, 35, 75, 90, 60,
] as const;

export function DailyActivityChartSkeleton() {
  return (
    <div className="w-full h-full flex flex-col p-2 gap-3">
      {/* Legend stubs */}
      <div className="flex items-center justify-end gap-4">
        {LEGEND_BAR_WIDTHS.map((widthClass, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-muted animate-pulse" />
            <div className={`h-2.5 bg-muted rounded animate-pulse ${widthClass}`} />
          </div>
        ))}
      </div>

      {/* Chart body */}
      <div className="flex-1 flex items-end gap-1 relative px-1">
        {/* Y-axis stubs */}
        <div className="absolute inset-0 flex flex-col justify-between pb-5 pointer-events-none">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="w-full border-t border-dashed border-border" />
          ))}
        </div>

        {/* "Wave" bars mimicking area peaks */}
        {Array.from({ length: 14 }).map((_, i) => {
          const h = BAR_HEIGHTS_PCT[i] ?? 50;
          return (
            <div
              key={i}
              className="flex-1 flex flex-col justify-end items-center gap-1 h-full"
            >
              <div
                className="w-full bg-linear-to-t from-muted to-muted/50 rounded-t animate-pulse"
                style={{ height: `${h}%` }}
              />
            </div>
          );
        })}
      </div>

      {/* X-axis label stubs */}
      <div className="flex gap-1">
        {Array.from({ length: 14 }).map((_, i) => (
          <div key={i} className="flex-1 flex justify-center">
            <div className="h-2 w-5 bg-muted rounded animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}
