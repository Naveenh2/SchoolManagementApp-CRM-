"use client";

import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, usePathname } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faComment } from "@fortawesome/free-regular-svg-icons";
import { PanelHeader } from "./PanelHeader";
import { ContentCard } from "@/components/ui/content-card";
import { topicCommentsQueryOptions, bookReaderKeys } from "@/lib/query/book-reader-queries";
import { deletePageComment } from "@/features/tiptap/actions/page-comments.action";

type Props = {
  topicId: number;
  /** e.g. "123-456" for pageId-pos; scroll to the comment at that position */
  scrollTo?: string;
};

function scrollToPage(pageId: number): void {
  const el = document.getElementById(`page-${pageId}`);
  el?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function DiscussionPanel({ topicId, scrollTo }: Props) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const lastScrolledToRef = useRef<string | null>(null);

  const { data: comments = [], isLoading, error } = useQuery(topicCommentsQueryOptions(topicId));

  useEffect(() => {
    if (!scrollTo) {
      lastScrolledToRef.current = null;
      return;
    }
    if (isLoading || comments.length === 0) return;
    if (lastScrolledToRef.current === scrollTo) return;
    const parts = scrollTo.split("-");
    const pageId = parseInt(parts[0], 10);
    const pos = parseInt(parts[1], 10);
    if (Number.isNaN(pageId) || Number.isNaN(pos)) return;

    const matching = comments.find((c) => c.pageId === pageId && c.fromPos <= pos && c.toPos > pos);
    if (matching) {
      lastScrolledToRef.current = scrollTo;
      requestAnimationFrame(() => {
        const el = document.getElementById(`comment-${matching.id}`);
        el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
      if (pathname) {
        const url = new URL(pathname, window.location.origin);
        url.searchParams.set("tab", "discussion");
        url.searchParams.delete("scrollTo");
        router.replace(url.pathname + url.search);
      }
    }
  }, [scrollTo, isLoading, comments, router, pathname]);

  const deleteMutation = useMutation({
    mutationFn: deletePageComment,
    onSuccess: (result) => {
      if (result.success) {
        queryClient.invalidateQueries({ queryKey: bookReaderKeys.topicComments(topicId) });
        queryClient.invalidateQueries({ queryKey: bookReaderKeys.pageComments(result.pageId) });
      }
    },
  });

  return (
    <>
      <PanelHeader
        title="Comments"
        variant="discussion"
        icon={<FontAwesomeIcon icon={faComment} className="w-5 h-5" />}
      />
      <div className="flex-1 overflow-y-auto p-4">
        {isLoading && <p className="text-sm text-muted-foreground">Loading comments…</p>}
        {error && (
          <p className="text-sm text-destructive">
            {error instanceof Error ? error.message : "Failed to load comments"}
          </p>
        )}
        {!isLoading && !error && comments.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">
            No comments yet. Select text in the content and click &ldquo;Add a Comment&rdquo; to add
            one.
          </p>
        )}
        {!isLoading && !error && comments.length > 0 && (
          <ul className="space-y-3">
            {comments.map((c) => (
              <li key={c.id} id={`comment-${c.id}`}>
                <ContentCard
                  comment={`${c.content}`}
                  content={`${c.text}`}
                  createdAt={c.createdAt}
                  createdAtLabel="Commented on"
                  onClick={() => scrollToPage(c.pageId)}
                  onDelete={() => deleteMutation.mutate({ commentId: c.id })}
                  isDeleting={deleteMutation.isPending}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
