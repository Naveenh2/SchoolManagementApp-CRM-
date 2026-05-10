"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

const chartConfig = {
  accuracy: {
    label: "Accuracy %",
    color: "var(--success)", // Green matching student dashboard
  },
  progress: {
    label: "Progress %",
    color: "var(--chart-4)",
  },
} satisfies ChartConfig;

export interface PerformanceData {
  name: string;
  accuracy: number;
  progress: number;
}

interface PerformanceChartProps {
  title: string;
  description: string;
  data: PerformanceData[];
}

export function PerformanceChart({ title, description, data }: PerformanceChartProps) {
  if (!data || data.length === 0) {
    return (
      <Card className="h-full flex flex-col items-center justify-center p-12 bg-muted/30 border-dashed border-2 shadow-none border-border">
        <p className="text-muted-foreground font-medium text-sm">No data available for {title.toLowerCase()}.</p>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col h-full border-border shadow-sm overflow-hidden">
      <CardHeader className="pb-4 bg-muted/50 border-b border-border">
        <CardTitle className="text-lg font-bold text-foreground tracking-tight">{title}</CardTitle>
        <CardDescription className="text-muted-foreground font-medium">{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 p-4 sm:p-6 pb-2 min-h-[300px]">
        <ChartContainer config={chartConfig} className="h-[280px] w-full mt-2">
          <BarChart accessibilityLayer data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis
              dataKey="name"
              tickLine={false}
              tickMargin={12}
              axisLine={false}
              tick={{ fontSize: 13, fill: "var(--muted-foreground)", fontWeight: 500 }}
              tickFormatter={(value) => (value.length > 20 ? `${value.substring(0, 20)}...` : value)}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
              domain={[0, 100]}
              tickFormatter={(value) => `${value}%`}
            />
            <ChartTooltip
              cursor={{ fill: "color-mix(in srgb, var(--foreground) 6%, transparent)" }}
              content={<ChartTooltipContent indicator="dot" />}
            />
            <ChartLegend content={<ChartLegendContent />} className="justify-end -my-2" />
            <Bar dataKey="accuracy" fill="var(--color-accuracy)" radius={[4, 4, 0, 0]} maxBarSize={45} />
            <Bar dataKey="progress" fill="var(--color-progress)" radius={[4, 4, 0, 0]} maxBarSize={45} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
