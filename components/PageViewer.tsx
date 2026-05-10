"use client";

import { useCallback, useContext, useState } from "react";
import { RichTextContent } from "@/components/rich-text-editor/rich-text-content";
import { applyHighlightsToJson } from "@/lib/apply-highlights";
import type { UserComment, UserHighlight } from "@/types/rich-text.types";
import type { JSONContent } from "@tiptap/react";
import { TypographyContext } from "@/lib/contexts/typography/TypographyContext";

export type PageViewerProps = {
  topicId?: number;
  content: JSONContent;
  highlights?: UserHighlight[];
  comments?: UserComment[];
  enableHighlights?: boolean;
  /** Hides edit/delete; for non-students also suppresses highlight toolbar (see `isStudent`). */
  readOnly?: boolean;
  /** Allows highlight toolbar while `readOnly` (student learning). */
  isStudent?: boolean;
  pageId?: number;
  pageOrder?: number;
  className?: string;
  /** Called after a comment is added (e.g. to invalidate queries) */
  onCommentAdded?: () => void;
  /** Called when user clicks on commented text. Receives pageId and pos to scroll to exact comment. */
  onCommentClick?: (pageId: number, pos: number) => void;
};

export function PageViewer({
  topicId,
  content,
  highlights: initialHighlights,
  comments: initialComments,
  enableHighlights = false,
  readOnly = false,
  isStudent = false,
  pageId,
  pageOrder,
  className,
  onCommentAdded = () => {},
  onCommentClick = () => {},
}: PageViewerProps) {
  const [highlights, setHighlights] = useState<UserHighlight[]>(initialHighlights ?? []);
  const [comments, setComments] = useState<UserComment[]>(initialComments ?? []);
  const displayContent =
    highlights.length > 0 || comments.length > 0
      ? applyHighlightsToJson(content, highlights, comments)
      : content;
  const handleHighlightsChange = useCallback((next: UserHighlight[]) => {
    setHighlights(next);
  }, []);
  const handleCommentsChange = useCallback((next: UserComment[]) => {
    setComments(next);
  }, []);

  const highlightToolbarActive = enableHighlights && (!readOnly || isStudent);

  const typography = useContext(TypographyContext);
  const fontSize = typography?.settings.fontSize ?? 16;
  const lineHeight = typography?.settings.lineHeight ?? 1.5;

  return (
    <article
      className={className}
      data-testid="page-viewer"
      data-topic-id={topicId}
      style={{ fontSize: `${fontSize}px`, lineHeight }}
    >
      <RichTextContent
        key={
          highlightToolbarActive
            ? `${pageId}-${highlights.length}-${comments.length}-${highlights[highlights.length - 1]?.fromPos ?? 0}`
            : undefined
        }
        pageId={pageId!}
        topicId={topicId!}
        pageOrder={pageOrder}
        content={displayContent}
        className="prose prose-slate max-w-none"
        enableHighlights={enableHighlights}
        readOnly={readOnly}
        isStudent={isStudent}
        highlights={highlights}
        onHighlightsChange={handleHighlightsChange}
        comments={comments}
        onCommentsChange={handleCommentsChange}
        onCommentAdded={onCommentAdded}
        onCommentClick={onCommentClick}
      />
    </article>
  );
}
