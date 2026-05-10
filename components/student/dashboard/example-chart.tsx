"use client";

import {
  ChartContainer,
  type ChartConfig,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

const chartConfig = {
  accuracy: {
    label: "Accuracy %",
    theme: {
      light: "var(--success)",
      dark: "var(--success)",
    },
  },
  progress: {
    label: "Progress %",
    theme: {
      light: "var(--chart-4)",
      dark: "var(--chart-4)",
    },
  },
} satisfies ChartConfig;

const chartContainerClassName = cn(
  "h-full w-full",
  "[&_.recharts-cartesian-grid_line]:stroke-border/50",
  "[&_.recharts-xAxis_.recharts-cartesian-axis-tick_text]:text-sm [&_.recharts-xAxis_.recharts-cartesian-axis-tick_text]:font-medium",
  "[&_.recharts-yAxis_.recharts-cartesian-axis-tick_text]:text-xs",
);

export function ChartExample({
  subjectWiseAccuracyAndProgress,
}: {
  subjectWiseAccuracyAndProgress: { subject: string; accuracy: number; progress: number }[];
}) {
  const chartData = subjectWiseAccuracyAndProgress.map((item) => ({
    subject: item.subject,
    accuracy: item.accuracy,
    progress: item.progress,
  }));

  if (!chartData || chartData.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-muted-foreground font-medium text-sm">No subject data available yet.</p>
      </div>
    );
  }

  return (
    <ChartContainer config={chartConfig} className={chartContainerClassName}>
      <BarChart
        accessibilityLayer
        data={chartData}
        margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
      >
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey="subject"
          tickLine={false}
          tickMargin={12}
          axisLine={false}
          tickFormatter={(value) =>
            value.length > 20 ? `${value.substring(0, 20)}...` : value
          }
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          domain={[0, 100]}
          tickFormatter={(value) => `${value}%`}
        />
        <ChartTooltip
          cursor={{
            className: "fill-muted/60",
          }}
          content={<ChartTooltipContent indicator="dot" />}
        />
        <ChartLegend content={<ChartLegendContent />} className="justify-end -my-2" />
        <Bar dataKey="accuracy" fill="var(--color-accuracy)" radius={[4, 4, 0, 0]} maxBarSize={45} />
        <Bar dataKey="progress" fill="var(--color-progress)" radius={[4, 4, 0, 0]} maxBarSize={45} />
      </BarChart>
    </ChartContainer>
  );
}
