"use client";

import Link from "next/link";
import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import { Pencil } from "lucide-react";

import { DeletePageDialog } from "./DeletePageDialog";

import "katex/dist/katex.min.css";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { UserComment, UserHighlight } from "@/types/rich-text.types";
import { HighlightToolbar } from "./HighlightToolbar";
import { useHighlightSelection } from "./useHighlightSelection";
import { getReadOnlyExtensions } from "@/lib/tiptap/extensions";

export { getReadOnlyExtensions } from "@/lib/tiptap/extensions";

export type RichTextContentProps = {
  content: JSONContent;
  pageId: number;
  topicId: number;
  pageOrder?: number;
  className?: string;
  /** When true, enables text selection and the highlight toolbar (subject to `readOnly` / `isStudent` rules). */
  enableHighlights?: boolean;
  /** Hides edit/delete page actions. Does not affect highlights for students when `isStudent` is true. */
  readOnly?: boolean;
  /**
   * When true with `readOnly`, highlight toolbar can still show if `enableHighlights` is true.
   * Non-students: `readOnly` suppresses the highlight toolbar regardless of `enableHighlights`.
   */
  isStudent?: boolean;
  highlights?: UserHighlight[];
  onHighlightsChange?: (highlights: UserHighlight[]) => void;
  comments?: UserComment[];
  onCommentsChange?: (comments: UserComment[]) => void;
  /** Called after a comment is successfully added (e.g. to invalidate queries) */
  onCommentAdded?: () => void;
  /** Called when user clicks on commented text. Receives pageId and ProseMirror pos to scroll to exact comment. */
  onCommentClick?: (pageId: number, pos: number) => void;
  /** Called after successful page delete; use to refresh or navigate */
  onDeleteSuccess?: () => void;
};

/**
 * Renders saved rich-text JSON in read-only mode.
 * Use this for "view" / "read" UIs: same JSON you save from the editor
 * renders here with correct blocks (paragraphs, images, MCQ, tables, math, etc.).
 * For React Native, use the same JSON with a custom renderer that maps node types
 * to native components.
 */
export function RichTextContent({
  pageId,
  topicId,
  pageOrder,
  content,
  className,
  enableHighlights = false,
  readOnly = false,
  isStudent = false,
  highlights = [],
  onHighlightsChange = () => {},
  comments = [],
  onCommentsChange = () => {},
  onCommentAdded = () => {},
  onCommentClick = () => {},
  onDeleteSuccess,
}: RichTextContentProps) {
  const highlightToolbarActive =
    enableHighlights && (!readOnly || isStudent);
  /** Edit/delete: only in “admin chrome” mode (`!enableHighlights`), and not when browsing read-only. */
  const showAdminPageActions = !enableHighlights && !readOnly;

  const editor = useEditor({
    extensions: getReadOnlyExtensions(),
    content,
    editable: false,
    editorProps: {
      attributes: {
        class: cn(
          "prose prose-slate max-w-none focus:outline-none rounded-md border-0 bg-transparent py-0 px-0",
          highlightToolbarActive && "select-text cursor-text",
        ),
      },
      handleClick: (view, pos, event) => {
        const target = event.target as HTMLElement;
        if (target.closest?.("mark[data-comment='true']")) {
          onCommentClick(pageId, pos);
        }
      },
    },
    immediatelyRender: false,
  });

  const highlightSelection = useHighlightSelection({
    editor,
    enabled: highlightToolbarActive,
    pageId,
    topicId,
    highlights,
    onHighlightsChange,
    comments,
    onCommentsChange,
    onCommentAdded,
  });

  if (!editor) return null;

  const showHighlightToolbar =
    highlightToolbarActive && highlightSelection.selection && highlightSelection.toolbarRect;

  return (
    <div className={cn("relative", className)}>
      <div
        className="rounded-3xl border-2 border-b-6 border-border bg-card/50 px-4 py-3 transition-colors"
        onContextMenu={highlightToolbarActive ? highlightSelection.handleContextMenu : undefined}
      >
        <div className={highlightToolbarActive ? undefined : "flex flex-row justify-between"}>
          <Badge
            variant="outline"
            className="rounded-2xl border-0 bg-primary px-3 py-1 text-primary-foreground mb-4"
          >
            <span className="mr-2 size-1.5 shrink-0 rounded-full bg-primary-foreground" />
            Part {pageOrder}
          </Badge>
          {showAdminPageActions && (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" className="gap-1.5 font-medium" asChild>
                <Link href={`/editor?pageId=${pageId}`}>
                  <Pencil className="size-4" />
                </Link>
              </Button>
              <DeletePageDialog pageId={pageId} onDeleteSuccess={onDeleteSuccess} />
            </div>
          )}
        </div>
        <EditorContent editor={editor} />
      </div>
      {showHighlightToolbar && highlightSelection.toolbarRect && (
        <HighlightToolbar
          toolbarRect={highlightSelection.toolbarRect}
          selectedText={highlightSelection.selectedText}
          onHighlight={highlightSelection.handleHighlight}
          onUnhighlight={highlightSelection.handleUnhighlight}
          canUnhighlight={highlightSelection.hasOverlappingHighlights}
          onAddComment={highlightToolbarActive ? highlightSelection.handleAddComment : undefined}
          isSaving={highlightSelection.isSaving}
          isAddingComment={highlightSelection.isAddingComment}
          saveError={highlightSelection.saveError}
          pageId={pageId}
        />
      )}
    </div>
  );
}
