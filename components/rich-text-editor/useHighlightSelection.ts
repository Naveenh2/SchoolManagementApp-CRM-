"use client";

import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Editor } from "@tiptap/react";
import { createPageComment } from "@/features/tiptap/actions/page-comments.action";
import { savePageHighlights } from "@/features/tiptap/actions/page-highlights.action";
import { getOverlappingHighlights } from "@/lib/rich-text/highlight-utils";
import { bookReaderKeys } from "@/lib/query/book-reader-queries";
import type { UserComment, UserHighlight } from "@/types/rich-text.types";

export type UseHighlightSelectionOptions = {
  editor: Editor | null;
  enabled: boolean;
  pageId: number;
  topicId: number;
  highlights: UserHighlight[];
  onHighlightsChange: (highlights: UserHighlight[]) => void;
  comments?: UserComment[];
  onCommentsChange?: (comments: UserComment[]) => void;
  onCommentAdded?: () => void;
};

export type UseHighlightSelectionResult = {
  selection: { from: number; to: number } | null;
  selectedText: string;
  toolbarRect: DOMRect | null;
  handleHighlight: () => Promise<void>;
  handleUnhighlight: () => Promise<void>;
  handleAddComment: (content: string) => Promise<void>;
  hasOverlappingHighlights: boolean;
  handleContextMenu: (event: React.MouseEvent) => void;
  isSaving: boolean;
  isAddingComment: boolean;
  saveError: string | null;
};

export function useHighlightSelection({
  editor,
  enabled,
  pageId,
  topicId,
  highlights,
  onHighlightsChange,
  comments = [],
  onCommentsChange = () => {},
  onCommentAdded = () => {},
}: UseHighlightSelectionOptions): UseHighlightSelectionResult {
  const [selection, setSelection] = useState<{ from: number; to: number } | null>(null);
  const [toolbarRect, setToolbarRect] = useState<DOMRect | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isAddingComment, setIsAddingComment] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const queryClient = useQueryClient();

  const clearToolbar = useCallback(() => {
    setSelection(null);
    setToolbarRect(null);
  }, []);

  const updateSelection = useCallback(() => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    if (from === to) {
      clearToolbar();
      return;
    }
    setSelection({ from, to });
    // Do NOT set toolbarRect here — toolbar shows only on right-click
  }, [editor, clearToolbar]);

  const handleContextMenu = useCallback(
    (event: React.MouseEvent) => {
      if (!editor) return;
      const { from, to } = editor.state.selection;
      if (from === to) {
        clearToolbar();
        return;
      }
      event.preventDefault();
      setSelection({ from, to });
      try {
        const start = editor.view.coordsAtPos(from);
        const end = editor.view.coordsAtPos(to);
        setToolbarRect(
          new DOMRect(start.left, Math.min(start.top, end.top) - 40, end.right - start.left, 8),
        );
      } catch {
        setToolbarRect(null);
      }
    },
    [editor, clearToolbar],
  );

  useEffect(() => {
    if (!editor || !enabled) return;
    updateSelection();
    editor.on("selectionUpdate", updateSelection);
    return () => {
      editor.off("selectionUpdate", updateSelection);
    };
  }, [editor, enabled, updateSelection]);

  const handleHighlight = useCallback(async () => {
    if (!selection || isSaving) return;
    setSaveError(null);
    // Store ProseMirror positions as-is (0-based). apply-highlights uses 0-based.
    const newHighlight: UserHighlight = {
      fromPos: selection.from,
      toPos: selection.to,
    };
    const merged = [...highlights, newHighlight];
    setIsSaving(true);
    try {
      const result = await savePageHighlights({
        pageId,
        highlights: merged.map((h) => ({
          fromPos: h.fromPos,
          toPos: h.toPos,
          color: h.color,
        })),
      });
      if (result.success) {
        onHighlightsChange(merged);
        queryClient.invalidateQueries({ queryKey: bookReaderKeys.topicHighlights(topicId) });
        setSelection(null);
        setToolbarRect(null);
      } else {
        setSaveError(result.error ?? "Failed to save highlight");
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to save highlight");
    } finally {
      setIsSaving(false);
    }
  }, [selection, pageId, highlights, onHighlightsChange, isSaving]);

  const handleUnhighlight = useCallback(async () => {
    if (!selection || isSaving) return;
    const overlapping = getOverlappingHighlights(
      selection.from,
      selection.to,
      highlights,
    );
    if (overlapping.length === 0) return;
    setSaveError(null);
    const overlappingSet = new Set(overlapping);
    const remaining = highlights.filter((h) => !overlappingSet.has(h));
    setIsSaving(true);
    try {
      const result = await savePageHighlights({
        pageId,
        highlights: remaining.map((h) => ({
          fromPos: h.fromPos,
          toPos: h.toPos,
          color: h.color,
        })),
      });
      if (result.success) {
        onHighlightsChange(remaining);
        queryClient.invalidateQueries({ queryKey: bookReaderKeys.topicHighlights(topicId) });
        setSelection(null);
        setToolbarRect(null);
      } else {
        setSaveError(result.error ?? "Failed to remove highlight");
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to remove highlight");
    } finally {
      setIsSaving(false);
    }
  }, [selection, pageId, highlights, onHighlightsChange, isSaving]);

  const handleAddComment = useCallback(
    async (content: string) => {
      if (!selection || isAddingComment) return;
      setSaveError(null);
      setIsAddingComment(true);
      try {
        const result = await createPageComment({
          pageId,
          fromPos: selection.from,
          toPos: selection.to,
          content: content.trim(),
        });
        if (result.success) {
          onCommentsChange([...comments, result.comment]);
          onCommentAdded();
          setSelection(null);
          setToolbarRect(null);
        } else {
          setSaveError(result.error ?? "Failed to save comment");
        }
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : "Failed to save comment");
      } finally {
        setIsAddingComment(false);
      }
    },
    [selection, pageId, comments, onCommentsChange, onCommentAdded, isAddingComment],
  );

  const hasOverlappingHighlights =
    !!selection &&
    getOverlappingHighlights(selection.from, selection.to, highlights).length > 0;

  const selectedText =
    editor && selection ? editor.state.doc.textBetween(selection.from, selection.to, " ") : "";

  return {
    selection,
    selectedText,
    toolbarRect,
    handleHighlight,
    handleUnhighlight,
    handleAddComment,
    hasOverlappingHighlights,
    handleContextMenu,
    isSaving,
    isAddingComment,
    saveError,
  };
}
