"use client";

import { Badge } from "@/components/ui/core-badge";
import type { TopicDisplayProgressStatus } from "@/lib/learning/topic-display-progress";

/** Aligns with {@link topicDisplayProgressFromSnapshot} / learning route sidebar. */
export type TopicProgress = TopicDisplayProgressStatus;

export type Topic = {
  id: number;
  title: string;
  progress: TopicProgress;
  progressPercent?: number; // 0-100
  icon_key?: string | null;
};

type TopicProgressBadgeProps = {
  topic: Topic;
};

/**
 * Renders topic progress as a badge or progress bar.
 * Single responsibility: display only.
 */
export function TopicProgressBadge({ topic }: TopicProgressBadgeProps) {
  if (topic.progress === "not_started") {
    return (
      <Badge
        variant="secondary"
        className="bg-muted text-muted-foreground hover:bg-grey-200 border-0 text-[10px] px-2 py-0.5 font-bold uppercase tracking-wider"
      >
        Not Started
      </Badge>
    );
  }

  if (topic.progress === "completed") {
    return (
      <Badge
        variant="secondary"
        className="bg-success/20 text-success hover:bg-success/30 border-0 text-[10px] px-2 py-0.5 font-bold uppercase tracking-wider"
      >
        Completed
      </Badge>
    );
  }

  // In progress
  const percent = topic.progressPercent ?? 0;
  return (
    <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
      <div className="h-full bg-success rounded-full" style={{ width: `${percent}%` }} />
    </div>
  );
}
