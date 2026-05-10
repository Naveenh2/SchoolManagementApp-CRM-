"use client";

import { Bell, RefreshCw, Zap } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { ContentHeaderPrimaryProps } from "@/types/content-header.types";

type HeaderPrimaryActionsProps = ContentHeaderPrimaryProps;

export function HeaderPrimaryActions({
  xp = 0,
  progressPercent,
  onRefresh,
}: HeaderPrimaryActionsProps): React.ReactElement {
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      {xp > 0 && (
        <div className="hidden md:flex items-center gap-1.5 text-sm text-muted-foreground">
          <Zap className="size-4 text-amber-500" />
          <span className="font-medium">{xp.toLocaleString()} XP</span>
        </div>
      )}

      {progressPercent != null && (
        <div
          className="hidden sm:flex size-8 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground"
          title={`${progressPercent}% progress`}
        >
          {progressPercent}%
        </div>
      )}

      {onRefresh && (
        <Button
          variant="ghost"
          size="icon"
          className="hidden sm:flex"
          onClick={onRefresh}
          aria-label="Refresh"
        >
          <RefreshCw className="size-4" />
        </Button>
      )}

      <Button variant="ghost" size="icon" className="md:hidden" aria-label="Notifications">
        <Bell className="size-5" />
      </Button>
    </div>
  );
}
