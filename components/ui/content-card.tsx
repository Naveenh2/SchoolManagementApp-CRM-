"use client";

import * as React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrash, faEllipsisVertical } from "@fortawesome/free-solid-svg-icons";
import { Button } from "@/components/ui/button";
import { cn,formatDate } from "@/lib/utils";


export type ContentCardProps = {
  /** Icon shown in the header (e.g. comment, highlighter) */
  icon?: React.ReactNode;
  /** Primary label (e.g. author name, "Highlight") */
  title?: string;
  /** Timestamp for footer status (e.g. highlight/comment date) */
  createdAt?: Date;
  /** Optional text label used when rendering the timestamp */
  createdAtLabel?: string;

  subtitle?: string;
  /** Main content shown in the warning-tinted box */
  content: string;
  comment?: string;
  /** Called when the card body is clicked (e.g. scroll to location) */
  onClick?: () => void;
  /** Called when trash icon is clicked */
  onDelete?: () => void;
  /** Called when menu icon is clicked. If omitted, menu is hidden. */
  onMenuClick?: () => void;
  /** Whether delete is in progress (disables trash button) */
  isDeleting?: boolean;
  /** Optional className for the root card */
  className?: string;
};

/**
 * Generic card for highlights, comments, or similar content.
 * Layout: header (icon + title/subtitle) with trash + optional menu on the right;
 * content in a warning-themed box below.
 */
export function ContentCard({
  icon,
  title,
  subtitle,
  createdAt,
  createdAtLabel,
  content,
  comment,
  onClick,
  onDelete,
  onMenuClick,
  isDeleting = false,
  className,
}: ContentCardProps) {
  const handleCardClick = (e: React.MouseEvent) => {
    if (onClick && !(e.target as HTMLElement).closest("[data-content-card-actions]")) {
      onClick();
    }
  };

  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={handleCardClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={cn(
        "rounded-xl border border-border bg-card border-b-4",
        "flex flex-col overflow-hidden",
        onClick && "cursor-pointer transition-colors hover:bg-muted/50",
        className,
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-4 pt-4">
        <div className="flex items-start gap-3 min-w-0">
          {icon && <span className="mt-0.5 shrink-0 text-muted-foreground">{icon}</span>}
          <div className="min-w-0">
            <p className="font-semibold text-foreground truncate">{title}</p>
            <p className="text-sm text-muted-foreground truncate">{subtitle}</p>
          </div>
        </div>
        <div data-content-card-actions className="flex items-center gap-1 shrink-0">
          {createdAt && (
            <span className="text-xs text-muted-foreground mr-2">
              {createdAtLabel ?? "Highlighted on"}: {formatDate(createdAt)}
            </span>
          )}
          {onDelete && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Delete"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              disabled={isDeleting}
              className={cn(
                "text-muted-foreground",
                "hover:text-destructive hover:bg-destructive/10",
              )}
            >
              <FontAwesomeIcon icon={faTrash} className="w-3.5 h-3.5" />
            </Button>
          )}
          {onMenuClick && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="More options"
              onClick={(e) => {
                e.stopPropagation();
                onMenuClick();
              }}
              className="text-muted-foreground"
            >
              <FontAwesomeIcon icon={faEllipsisVertical} className="w-1.5 h-1.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Content box with warning background */}
      <div className="px-4 pb-4 pt-3">
        <div className="rounded-lg bg-warning/70 border border-border px-3 py-2.5">
          <p className="text-sm text-foreground line-clamp-4">&ldquo;{content}&rdquo;</p>
        </div>
          <p className="text-sm text-foreground line-clamp-4">{comment}</p>
      </div>
    </div>
  );
}
