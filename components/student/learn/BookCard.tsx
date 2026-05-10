import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface BookCardProps {
  id: number;
  title: string;
  subjectName: string;
  progress: number;
  status: "ON_TRACK" | "AT_RISK";
  imageUrl: string;
}

export function BookCard({
  id,
  title,
  subjectName,
  progress,
  status,
  imageUrl
}: BookCardProps) {
  const statusLabel = status === "ON_TRACK" ? "ON TRACK" : "AT RISK";
  const isOnTrack = status === "ON_TRACK";

  const circleRadius = 22;
  const circumference = 2 * Math.PI * circleRadius;
  const clampedProgress = Math.max(0, Math.min(100, progress));
  const offset = circumference * (1 - clampedProgress / 100);

  return (
    <Link href={`/student/learn/learning?bookId=${id}`} className="block">
      <Card className="relative h-[280px] w-full overflow-hidden rounded-xl border border-border bg-card shadow-sm transition hover:shadow-md">
        <div className="h-[180px] w-full overflow-hidden">
          <img
            src={imageUrl}
            alt={title}
            className="h-full w-full object-cover rounded-t-xl"
          />
        </div>

        <CardContent className="relative h-[100px] space-y-2 p-4">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.15em]">
              {subjectName}
            </span>
            <span className="text-muted-foreground">•</span>
            <Badge
              className={cn(
                "rounded-full border-0 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.15em]",
                isOnTrack
                  ? "bg-success/15 text-success"
                  : "bg-destructive/15 text-destructive"
              )}
            >
              {statusLabel}
            </Badge>
          </div>

          <h3 className="line-clamp-2 pr-16 text-base font-semibold text-card-foreground">
            {title}
          </h3>

          <div className="absolute bottom-4 right-4 size-12">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 56 56">
              <circle
                cx="28"
                cy="28"
                r={circleRadius}
                stroke="currentColor"
                strokeWidth="4"
                fill="transparent"
                className="text-muted-foreground/20"
              />
              <circle
                cx="28"
                cy="28"
                r={circleRadius}
                stroke="currentColor"
                strokeWidth="4"
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                strokeLinecap="round"
                className={cn(
                  "transition-all duration-500",
                  isOnTrack ? "text-success" : "text-destructive"
                )}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-foreground">
              {clampedProgress}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

