"use client";

import { useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { History, Clock, User } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PageHistoryEntry } from "@/features/tiptap/data/page-history";
import { VersionPreviewSheet } from "./VersionPreviewSheet";

interface VersionHistoryPanelProps {
  history: PageHistoryEntry[];
  /** Called only after user confirms restore in the dialog */
  onSelectVersion?: (entry: PageHistoryEntry) => void;
  activeVersionNumber?: number | null;
  isRestoring?: boolean;
}

export function VersionHistoryPanel({
  history,
  onSelectVersion,
  activeVersionNumber,
  isRestoring = false,
}: VersionHistoryPanelProps) {
  const [previewEntry, setPreviewEntry] = useState<PageHistoryEntry | null>(null);

  function closePreview() { setPreviewEntry(null); }

  return (
    <>
      {/* Sidebar panel */}
      <div className="flex h-full flex-col rounded-lg border bg-card">
        <div className="shrink-0 border-b px-4 py-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold">Version History</h3>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {history.length === 0
              ? "No published versions yet"
              : `${history.length} version${history.length > 1 ? "s" : ""} stored (max 3)`}
          </p>
        </div>

        {history.length === 0 ? (
          <div className="px-4 py-6 text-center text-sm text-muted-foreground">
            Publish the page to create the first version snapshot.
          </div>
        ) : (
          <ScrollArea className="flex-1">
            <div className="divide-y">
              {history.map((entry, index) => {
                const isActive = activeVersionNumber === entry.version_number;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    disabled={isRestoring}
                    onClick={() => setPreviewEntry(entry)}
                    className={cn(
                      "w-full px-4 py-3 text-left transition-colors disabled:opacity-50",
                      isActive
                        ? "bg-primary/5 ring-1 ring-inset ring-primary/20"
                        : "hover:bg-muted/40",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className={cn("text-sm font-semibold", isActive ? "text-primary" : "text-foreground")}>
                        Version {entry.version_number}
                      </span>
                      {index === 0 && (
                        <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                          Latest
                        </Badge>
                      )}
                      {isActive && (
                        <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-col gap-0.5 text-[11px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(entry.created_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      <span className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {entry.created_by_name}
                      </span>
                    </div>

                    {entry.content_text && (
                      <p className="mt-1.5 line-clamp-2 text-[11px] text-muted-foreground/70">
                        {entry.content_text.slice(0, 80)}
                        {entry.content_text.length > 80 ? "…" : ""}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </div>

      <VersionPreviewSheet
        entry={previewEntry}
        onClose={closePreview}
        onRestore={(entry) => {
          closePreview();
          onSelectVersion?.(entry);
        }}
        isRestoring={isRestoring}
      />
    </>
  );
}
