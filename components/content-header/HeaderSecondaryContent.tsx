"use client";

import { ArrowLeft, Star } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ContentHeaderContentProps } from "@/types/content-header.types";

type HeaderSecondaryContentProps = ContentHeaderContentProps;

function hasSecondaryContent(props: HeaderSecondaryContentProps): boolean {
  const {
    title,
    breadcrumbs = [],
    needsAttention,
    progressValue,
    contentXp,
    onBack,
  } = props;
  return (
    title != null ||
    breadcrumbs.length > 0 ||
    needsAttention ||
    progressValue != null ||
    contentXp != null ||
    onBack != null
  );
}

export function HeaderSecondaryContent({
  breadcrumbs = [],
  title,
  needsAttention = false,
  progressValue,
  contentXp,
  isFavorite = false,
  onBack,
  onFavoriteToggle,
}: HeaderSecondaryContentProps): React.ReactElement | null {
  if (!hasSecondaryContent({ breadcrumbs, title, needsAttention, progressValue, contentXp, onBack })) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3 px-4 sm:px-6 py-3 border-t border-border/60">
      <div className="flex flex-1 min-w-0 items-center gap-2 sm:gap-3">
        {onBack && (
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0"
            onClick={onBack}
            aria-label="Go back"
          >
            <ArrowLeft className="size-5" />
          </Button>
        )}

        <div className="flex flex-col min-w-0 flex-1">
          {breadcrumbs.length > 0 && (
            <p className="text-muted-foreground text-xs sm:text-sm truncate">
              {breadcrumbs.join(" / ")}
            </p>
          )}
          {title && (
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="font-semibold text-foreground truncate text-base sm:text-lg">
                {title}
              </h1>
              {onFavoriteToggle && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={onFavoriteToggle}
                  aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
                  className="shrink-0"
                >
                  <Star
                    className={cn("size-4", isFavorite && "fill-amber-400 text-amber-500")}
                  />
                </Button>
              )}
              {needsAttention && (
                <Badge
                  variant="secondary"
                  className="shrink-0 bg-amber-100 text-amber-800 border-amber-200 hidden sm:inline-flex"
                >
                  Needs Attention
                </Badge>
              )}
              {needsAttention && (
                <span
                  className="sm:hidden size-2 rounded-full bg-amber-500 shrink-0"
                  title="Needs Attention"
                  aria-hidden
                />
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {progressValue != null && (
          <div className="hidden sm:flex flex-col items-end gap-0.5">
            <span className="text-muted-foreground text-xs">Progress</span>
            <div className="h-1.5 w-24 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${Math.min(100, Math.max(0, progressValue))}%` }}
              />
            </div>
          </div>
        )}

        {contentXp != null && contentXp > 0 && (
          <Badge className="bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-100">
            {contentXp} XP
          </Badge>
        )}
      </div>
    </div>
  );
}
