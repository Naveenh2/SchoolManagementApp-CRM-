"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleCheck } from "@fortawesome/free-solid-svg-icons";
import { showXpEarnedToast } from "@/components/gamification/showXpEarnedToast";
import { PageViewer } from "@/components/PageViewer";
import { Button } from "@/components/ui/core-button";
import {
  bookReaderKeys,
  pageCommentsQueryOptions,
  pageContentQueryOptions,
  pageHighlightsQueryOptions,
} from "@/lib/query/book-reader-queries";
import { SentimentCounter } from "@/components/feedback/SentimentCounter";
import { getTopicFeedbackAction } from "@/features/feedback/actions/feedback.action";
import { markPageReadAction } from "@/features/learning/actions/markPageRead.action";

type Page = {
  id: number;
  page_order: number | null;
  is_published?: boolean;
};

function sortPagesByOrder(pages: Page[]): Page[] {
  return [...pages].sort((a, b) => (a.page_order ?? 0) - (b.page_order ?? 0));
}

type TopicMetadata = {
  grade: number | null;
  subject: string | null;
  textbookName: string | null;
  chapter: string | null;
  title: string | null;
};

type ReaderPaneProps = {
  topicId?: number;
  pages: Page[];
  /** Published page IDs with `revision_completed` for this student (reader progress for this pass). */
  completedPageIds?: number[];
  metadata?: TopicMetadata | null;
  /** Enables highlight toolbar (see `isStudent` / `readOnly` in RichTextContent). */
  enableHighlights?: boolean;
  /** Hides edit/delete; for non-students also suppresses highlight toolbar. */
  readOnly?: boolean;
  /** Student learning: highlight toolbar can remain when `readOnly` is set. */
  isStudent?: boolean;
  /** Whether the user is revising (topic already completed). */
  isRevision?: boolean;
  /** Show “mark revision completed” CTA under each page (student learning flow). */
  showCompletionButton?: boolean;
  /** When provided, clicking commented text will switch to Comments tab and scroll to that comment. */
  onCommentClick?: (pageId: number, pos: number) => void;
};

const PLACEHOLDER_CLASS =
  "flex min-h-[400px] items-center justify-center text-muted-foreground text-sm";
const ERROR_CLASS = "flex min-h-[400px] items-center justify-center text-destructive text-sm";

function useInView(rootMargin = "200px", threshold = 0) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setInView(true);
      },
      { rootMargin, threshold },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin, threshold]);

  return { ref, inView };
}

function LazyPageSlot({
  pageId,
  pageOrder,
  topicId,
  completedPageIds = [],
  enableHighlights = false,
  readOnly = false,
  isStudent = false,
  isRevision = false,
  showCompletionButton = false,
  onCommentClick,
}: {
  pageId: number;
  pageOrder?: number;
  topicId?: number;
  completedPageIds?: number[];
  enableHighlights?: boolean;
  readOnly?: boolean;
  isStudent?: boolean;
  isRevision?: boolean;
  showCompletionButton?: boolean;
  onCommentClick?: (pageId: number, pos: number) => void;
}) {
  const { ref, inView } = useInView("300px");
  const router = useRouter();
  const queryClient = useQueryClient();
  const completedKey = completedPageIds.join(",");
  const [isRead, setIsRead] = useState(() => completedPageIds.includes(pageId));

  useEffect(() => {
    if (completedPageIds.includes(pageId)) setIsRead(true);
  }, [pageId, completedKey]);

  const [isSavingRead, setIsSavingRead] = useState(false);
  const handleCommentAdded = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: bookReaderKeys.pageComments(pageId) });
    if (topicId) {
      queryClient.invalidateQueries({ queryKey: bookReaderKeys.topicComments(topicId) });
    }
  }, [queryClient, pageId, topicId]);

  const {
    data: pageResult,
    isLoading,
    isError,
    error,
  } = useQuery({
    ...pageContentQueryOptions(pageId),
    enabled: inView && pageId > 0,
  });

  const { data: highlightsResult } = useQuery({
    ...pageHighlightsQueryOptions(pageId),
    enabled: inView && pageId > 0,
  });

  const { data: commentsResult } = useQuery({
    ...pageCommentsQueryOptions(pageId),
    enabled: inView && pageId > 0,
  });

  const success = pageResult && "success" in pageResult && pageResult.success;
  const hasContent = success ? pageResult.content : null;
  const resolvedPageId = success ? pageResult.pageId : undefined;
  const highlights =
    highlightsResult?.success && highlightsResult.highlights.length > 0
      ? highlightsResult.highlights
      : undefined;
  const comments = commentsResult?.success ? commentsResult.comments : undefined;
  const contentError =
    pageResult && "success" in pageResult && !pageResult.success ? pageResult.error : null;
  const canMarkComplete = Boolean(showCompletionButton && resolvedPageId && hasContent);

  useEffect(() => {
    if (resolvedPageId && completedPageIds.includes(resolvedPageId)) setIsRead(true);
  }, [resolvedPageId, completedKey]);

  const handleMarkRevisionCompleted = useCallback(async () => {
    if (!resolvedPageId || isRead || isSavingRead) return;
    setIsSavingRead(true);
    try {
      const result = await markPageReadAction(resolvedPageId);
      if (result.success) {
        setIsRead(true);
        if (result.topicCompletionXpAwarded > 0) {
          showXpEarnedToast(result.topicCompletionXpAwarded, "Topic completed");
        }
        router.refresh();
      }
    } finally {
      setIsSavingRead(false);
    }
  }, [resolvedPageId, isRead, isSavingRead, router]);

  return (
    <div ref={ref} id={`page-${pageId}`} data-page-id={pageId}>
      {!inView ? (
        <div className={PLACEHOLDER_CLASS}>Page {pageOrder ?? "—"}</div>
      ) : isLoading ? (
        <div className={PLACEHOLDER_CLASS}>Loading…</div>
      ) : isError || contentError ? (
        <div className={ERROR_CLASS}>
          {contentError ?? (error instanceof Error ? error.message : "Failed to load")}
        </div>
      ) : hasContent ? (
        <div className="flex flex-col gap-3">
          <PageViewer
            key={`${resolvedPageId}-${highlights?.length ?? 0}-${comments?.length ?? 0}-${highlights?.[highlights.length - 1]?.fromPos ?? 0}`}
            topicId={topicId}
            content={hasContent}
            enableHighlights={enableHighlights}
            readOnly={readOnly}
            isStudent={isStudent}
            pageId={resolvedPageId}
            pageOrder={pageOrder}
            highlights={highlights}
            comments={comments}
            onCommentAdded={handleCommentAdded}
            onCommentClick={onCommentClick}
          />
          {canMarkComplete && (
            <div className="flex flex-col items-end gap-2">
              <Button
                type="button"
                onClick={handleMarkRevisionCompleted}
                disabled={isRead || isSavingRead}
                aria-label={
                  isRead
                    ? isRevision ? "Revision completed for this page" : "Read"
                    : isSavingRead
                      ? "Saving progress"
                      : isRevision ? "Mark revision completed for this page" : "Mark as read"
                }
                className={
                  isRead
                    ? "bg-success/10 text-success border border-success/30 rounded-xl h-10 px-5 font-semibold shadow-none gap-2 cursor-default"
                    : "bg-success hover:bg-success/90 disabled:opacity-50 text-primary-foreground rounded-xl h-10 px-5 font-semibold shadow-sm gap-2 transition-all"
                }
              >
                <FontAwesomeIcon icon={faCircleCheck} className="size-4" />
                {isRead
                  ? isRevision ? "Revision completed" : "Read"
                  : isSavingRead
                    ? "Saving..."
                    : isRevision ? "Mark revision completed" : "Mark as read"}
              </Button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

export function ReaderPane({
  topicId,
  pages,
  completedPageIds = [],
  metadata,
  enableHighlights = false,
  readOnly = false,
  isStudent = false,
  isRevision = false,
  showCompletionButton = false,
  onCommentClick,
}: ReaderPaneProps) {
  const sortedPages = sortPagesByOrder(pages);
  const [feedback, setFeedback] = useState<{ likes: number; dislikes: number }>({ likes: 0, dislikes: 0 });

  useEffect(() => {
    if (topicId) {
      getTopicFeedbackAction(topicId).then(setFeedback);
    }
  }, [topicId]);

  if (sortedPages.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-8">
      {metadata && (
        <div >
          <div className="text-muted-foreground flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
            {metadata.grade != null && <span>Class {metadata.grade}</span>}
            {metadata.subject && (
              <>
                <span aria-hidden>·</span>
                <span>{metadata.subject}</span>
              </>
            )}
            {metadata.textbookName && (
              <>
                <span aria-hidden>·</span>
                <span>{metadata.textbookName}</span>
              </>
            )}
            {metadata.chapter && (
              <>
                <span aria-hidden>·</span>
                <span>Chapter {metadata.chapter}</span>
              </>
            )}
          </div>
          <div className="mt-2 flex items-center justify-between">
            {metadata.title && (
              <h1 className="text-xl font-semibold text-foreground">{metadata.title}</h1>
            )}
            <SentimentCounter likes={feedback.likes} dislikes={feedback.dislikes} />
          </div>
        </div>
      )}

      {sortedPages.map((page, index) => (
        <LazyPageSlot
          key={page.id}
          pageId={page.id}
          topicId={topicId}
          pageOrder={index + 1}
          completedPageIds={completedPageIds}
          enableHighlights={enableHighlights}
          readOnly={readOnly}
          isStudent={isStudent}
          isRevision={isRevision}
          showCompletionButton={showCompletionButton}
          onCommentClick={onCommentClick}
        />
      ))}
    </div>
  );
}
