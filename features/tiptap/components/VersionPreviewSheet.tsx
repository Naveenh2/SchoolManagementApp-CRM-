"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Clock, User, TriangleAlert, Maximize2, Minimize2 } from "lucide-react";
import { getReadOnlyExtensions } from "@/lib/tiptap/extensions";
import type { PageHistoryEntry } from "@/features/tiptap/data/page-history";

import "katex/dist/katex.min.css";
import { initialize } from "next/dist/server/lib/render-server";

/** Renders version content in read-only TipTap — same visual output as the live editor. */
function VersionPreview({ content }: { content: JSONContent }) {
  const editor = useEditor({
    extensions: getReadOnlyExtensions(),
    content,
    editable: false,
    immediatelyRender: false,
    editorProps: {
      attributes: { class: "prose prose-slate max-w-none focus:outline-none" },
    },
  });

  useEffect(() => {
    return () => { editor?.destroy(); };
  }, [editor]);

  if (!editor) return null;
  return <EditorContent editor={editor} />;
}

interface VersionPreviewSheetProps {
  entry: PageHistoryEntry | null;
  onClose: () => void;
  onRestore: (entry: PageHistoryEntry) => void;
  isRestoring?: boolean;
}

export function VersionPreviewSheet({
  entry,
  onClose,
  onRestore,
  isRestoring = false,
}: VersionPreviewSheetProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const dragStartY = useRef<number | null>(null);
  // displayEntry persists during the close animation so SheetContent stays
  // mounted and the slide-down transition can play fully.
  const [displayEntry, setDisplayEntry] = useState<PageHistoryEntry | null>(entry);

  useEffect(() => {
    const entryCall = (entry: PageHistoryEntry | null) => {
      if (entry) {
        setDisplayEntry(entry);
        setIsFullscreen(false);
      }
    }
    entryCall(entry);
  }, [entry]);

  function handleDragStart(e: React.PointerEvent) {
    dragStartY.current = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function handleDragMove(e: React.PointerEvent) {
    if (dragStartY.current === null) return;
    const delta = dragStartY.current - e.clientY; // positive = up, negative = down
    if (delta > 60) {
      setIsFullscreen(true);
      dragStartY.current = null;
    } else if (delta < -60) {
      if (isFullscreen) {
        setIsFullscreen(false); // collapse to half first
      } else {
        onClose(); // already half-screen → close
      }
      dragStartY.current = null;
    }
  }

  function handleDragEnd() {
    dragStartY.current = null;
  }

  function handleRestore() {
    if (!entry) return;
    const current = entry;
    onClose();
    onRestore(current);
  }

  return (
    <Sheet open={entry !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      {displayEntry && (
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className={`flex flex-col gap-0 p-0 sm:max-w-none border-0 shadow-2xl transition-all duration-300 ease-in-out ${
            isFullscreen
              ? "h-screen rounded-none"
              : "h-[85vh] rounded-t-xl border-t"
          }`}
        >
          {/* Drag handle — drag up to expand, shows only in half-screen */}
          {!isFullscreen && displayEntry && (
            <div
              className="shrink-0 flex justify-center pt-2 pb-1 cursor-grab active:cursor-grabbing touch-none select-none"
              onPointerDown={handleDragStart}
              onPointerMove={handleDragMove}
              onPointerUp={handleDragEnd}
              onPointerCancel={handleDragEnd}
              onClick={() => setIsFullscreen(true)}
            >
              <div className="h-1 w-10 rounded-full bg-muted-foreground/30" />
            </div>
          )}

          {/* Sticky header bar */}
          <SheetHeader className="shrink-0 flex-col md:flex-row items-stretch md:items-center justify-between gap-4 md:gap-6 border-b px-4 sm:px-6 py-4 bg-background">
            <div className="flex flex-col gap-1.5 text-left min-w-0">
              <SheetTitle className="text-base sm:text-lg font-semibold flex flex-wrap items-center gap-2">
                Version {displayEntry.version_number}
                <Badge variant="secondary" className="text-[10px] font-medium">
                  Read-only
                </Badge>
              </SheetTitle>

              <SheetDescription className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {new Date(displayEntry.created_at).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                <span className="inline-flex items-center gap-1">
                  <User className="h-3 w-3" />
                  {displayEntry.created_by_name}
                </span>
              </SheetDescription>
            </div>

            {/* Warning + actions row */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-400">
                <TriangleAlert className="h-3.5 w-3.5 shrink-0" />
                <span>Restoring this version will overwrite your current unsaved draft.</span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {/* Fullscreen toggle */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setIsFullscreen((v) => !v)}
                  title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                >
                  {isFullscreen
                    ? <Minimize2 className="h-4 w-4" />
                    : <Maximize2 className="h-4 w-4" />
                  }
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onClose}
                  disabled={isRestoring}
                >
                  Close
                </Button>
                <Button
                  size="sm"
                  onClick={handleRestore}
                  disabled={isRestoring}
                >
                  {isRestoring ? "Restoring…" : "Restore to Editor"}
                </Button>
              </div>
            </div>
          </SheetHeader>

          {/* Body: full page preview */}
          <div className="flex-1 overflow-hidden bg-muted/30 relative">
            <ScrollArea className="h-full">
              <div className="mx-auto max-w-4xl px-4 sm:px-6 py-6 pb-12">
                <div className="min-h-[50vh] rounded-lg border bg-background px-6 sm:px-8 py-8 sm:py-10 shadow-sm">
                  <VersionPreview content={displayEntry.content_json as JSONContent} />
                </div>
              </div>
            </ScrollArea>

            {/* Scroll-depth fade hint */}
            <div className="pointer-events-none absolute bottom-0 inset-x-0 h-8 bg-linear-to-t from-muted/40 to-transparent" />
          </div>
        </SheetContent>
      )}
    </Sheet>
  );
}
