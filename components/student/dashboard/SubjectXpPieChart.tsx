"use client";

import type { ReactNode } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, type TooltipProps } from "recharts";

type SubjectXpData = {
  subject: string;
  xp: number;
  percentage: number;
};

/** Theme chart palette — see `app/globals.css` (`--chart-1` … `--chart-5`) */
const PIE_FILL_VARS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

function pieFill(index: number): string {
  return PIE_FILL_VARS[index % PIE_FILL_VARS.length];
}

type PieTooltipPayload = {
  payload?: SubjectXpData & { fill?: string };
  color?: string;
};

function CustomTooltip({
  active,
  payload,
}: Pick<TooltipProps<number, string>, "active" | "payload">): ReactNode {
  if (!active || !payload?.length) return null;
  const first = payload[0] as PieTooltipPayload;
  const data = first.payload;
  if (!data) return null;
  const swatch = data.fill ?? first.color;

  return (
    <div className="min-w-[140px] rounded-xl border border-border bg-card/95 px-4 py-3 text-xs shadow-xl backdrop-blur-sm">
      <div className="mb-2 flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={swatch ? { background: swatch } : undefined}
        />
        <p className="text-[12px] font-semibold text-foreground">{data.subject}</p>
      </div>
      <div className="flex flex-col gap-1 pl-4">
        <div className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground">Total XP</span>
          <span className="font-bold text-foreground">{data.xp}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground">Share</span>
          <span className="font-bold text-foreground">{data.percentage}%</span>
        </div>
      </div>
    </div>
  );
}

type LegendEntry = {
  value?: string;
  color?: string;
};

function CustomLegend({ payload }: { payload?: LegendEntry[] }): ReactNode {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-2">
      {payload?.map((entry, index) => (
        <span
          key={`item-${index}`}
          className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground"
        >
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: entry.color }} />
          {entry.value}
        </span>
      ))}
    </div>
  );
}

export function SubjectXpPieChart({ data }: { data: SubjectXpData[] }): ReactNode {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-chart-4/10">
          <svg className="h-6 w-6 text-chart-4/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z"
            />
          </svg>
        </div>
        <p className="text-sm font-medium text-muted-foreground">No subject XP yet.</p>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col pt-2">
      <ResponsiveContainer width="100%" height="100%" minHeight={150}>
        <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius="60%"
            outerRadius="80%"
            paddingAngle={3}
            dataKey="xp"
            nameKey="subject"
            stroke="none"
            isAnimationActive={true}
          >
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={pieFill(index)} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend content={<CustomLegend />} verticalAlign="bottom" />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
