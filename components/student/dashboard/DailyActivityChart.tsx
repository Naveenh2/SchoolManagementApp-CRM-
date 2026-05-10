"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

type DayData = {
  date: string;
  label: string;
  topics: number;
  tasks: number;
  mcq: number;
  xp: number;
};

const COLORS = {
  topics: { stroke: "var(--chart-1)", fill: "url(#topicsGrad)" },
  tasks: { stroke: "var(--success)", fill: "url(#tasksGrad)" },
  mcq: { stroke: "var(--chart-4)", fill: "url(#mcqGrad)" },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const xp = payload[0]?.payload?.xp ?? 0;

  return (
    <div className="bg-card/95 backdrop-blur-sm border border-border rounded-xl shadow-xl px-4 py-3 text-xs min-w-[140px]">
      <p className="font-semibold text-muted-foreground mb-2 text-[11px]">{label}</p>
      {payload.map((entry: { name: string; value: number; color: string }) => (
        <div key={entry.name} className="flex items-center justify-between gap-4 mb-1">
          <span className="flex items-center gap-1.5 text-muted-foreground capitalize">
            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: entry.color }} />
            {entry.name === "mcq"
              ? "MCQs"
              : entry.name === "tasks"
                ? "Revisions"
                : entry.name.charAt(0).toUpperCase() + entry.name.slice(1)}
          </span>
          <span className="font-bold text-foreground">{entry.value}</span>
        </div>
      ))}
      <div className="border-t border-border mt-2 pt-2 flex items-center justify-between">
        <span className="text-muted-foreground text-[10px]">XP Earned</span>
        <span className="font-bold text-primary text-[11px]">+{xp} XP</span>
      </div>
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomLegend({ payload }: any) {
  const labels: Record<string, string> = { topics: "Topics", tasks: "Revisions", mcq: "MCQs" };
  return (
    <div className="flex items-center justify-end gap-4 pb-1">
      {payload?.map((entry: { value: string; color: string }) => (
        <span key={entry.value} className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-medium">
          <span className="w-2.5 h-2.5 rounded-full" style={{ background: entry.color }} />
          {labels[entry.value] ?? entry.value}
        </span>
      ))}
    </div>
  );
}

const hasActivity = (data: DayData[]) =>
  data.some((d) => d.topics > 0 || d.tasks > 0 || d.mcq > 0);

export function DailyActivityChart({ data }: { data: DayData[] }) {
  if (!hasActivity(data)) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-2">
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
          <svg className="w-6 h-6 text-primary/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        </div>
        <p className="text-muted-foreground text-sm font-medium">No activity recorded yet.</p>
        <p className="text-muted-foreground/70 text-xs">Start learning to see your progress here!</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
        <defs>
          <linearGradient id="topicsGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.25} />
            <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="tasksGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="var(--success)" stopOpacity={0.22} />
            <stop offset="95%" stopColor="var(--success)" stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="mcqGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--chart-4)" stopOpacity={0.22} />
            <stop offset="95%" stopColor="var(--chart-4)" stopOpacity={0.02} />
          </linearGradient>
        </defs>

        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" />

        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 10, fill: "var(--muted-foreground)", fontWeight: 500 }}
          interval={1}
          tickMargin={8}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
          allowDecimals={false}
          tickMargin={4}
        />

        <Tooltip content={<CustomTooltip />} cursor={{ stroke: "var(--border)", strokeWidth: 1.5 }} />
        <Legend content={<CustomLegend />} verticalAlign="top" />

        <Area
          type="monotone"
          dataKey="topics"
          stroke={COLORS.topics.stroke}
          strokeWidth={2}
          fill={COLORS.topics.fill}
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0, fill: COLORS.topics.stroke }}
        />
        <Area
          type="monotone"
          dataKey="tasks"
          stroke={COLORS.tasks.stroke}
          strokeWidth={2}
          fill={COLORS.tasks.fill}
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0, fill: COLORS.tasks.stroke }}
        />
        <Area
          type="monotone"
          dataKey="mcq"
          stroke={COLORS.mcq.stroke}
          strokeWidth={2}
          fill={COLORS.mcq.fill}
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0, fill: COLORS.mcq.stroke }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
