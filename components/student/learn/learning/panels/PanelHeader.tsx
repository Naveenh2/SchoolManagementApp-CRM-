"use client";

import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { LearningToolsDrawerCloseButton } from "./learning-tools-panel-layout-context";

type PanelHeaderProps = {
  icon?: React.ReactNode;
  title: string;
  variant?: "chat" | "flashcards" | "notes" | "discussion" | "edit";
  className?: string;
  onBack?: () => void;
  /** Extra actions before the optional drawer close (desktop: ignored if no close). */
  headerEnd?: React.ReactNode;
};

const VARIANT_STYLES: Record<
  NonNullable<PanelHeaderProps["variant"]>,
  string
> = {
  chat: "border-b border-border",
  flashcards: "border-b border-border bg-muted",
  notes: "border-b border-border bg-muted",
  discussion: "border-b border-border bg-muted",
  edit: "border-b border-border  bg-grey-300",
};

const TITLE_STYLES: Record<NonNullable<PanelHeaderProps["variant"]>, string> = {
  chat: "text-foreground",
  flashcards: "text-foreground",
  notes: "text-foreground",
  discussion: "text-foreground",
  edit: "text-foreground",
};

export function PanelHeader({
  icon,
  title,
  variant = "chat",
  className,
  onBack,
  headerEnd,
}: PanelHeaderProps): React.ReactElement {
  return (
    <div
      className={cn(
        "flex items-center gap-3 px-3 py-2",
        VARIANT_STYLES[variant],
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {onBack ? (
          <Button
            variant="ghost"
            size="icon"
            className="-ml-2 h-8 w-8 text-slate-500 hover:bg-slate-100/50"
            onClick={onBack}
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
        ) : null}
        {icon}
        <span className={cn("min-w-0 truncate font-semibold", TITLE_STYLES[variant])}>
          {title}
        </span>
      </div>
      {headerEnd ? (
        <div className="flex shrink-0 items-center gap-1">{headerEnd}</div>
      ) : null}
      <LearningToolsDrawerCloseButton />
    </div>
  );
}
