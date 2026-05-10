"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHighlighter } from "@fortawesome/free-solid-svg-icons";
import { PanelHeader } from "./PanelHeader";
import { topicHighlightsQueryOptions, bookReaderKeys } from "@/lib/query/book-reader-queries";
import { deletePageHighlight } from "@/features/tiptap/actions/page-highlights.action";
import { ContentCard } from "@/components/ui/content-card";

type Props = {
  topicId: number;
};

function scrollToPage(pageId: number): void {
  const el = document.getElementById(`page-${pageId}`);
  el?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function HighlightPanel({ topicId }: Props) {
  const queryClient = useQueryClient();
  const {
    data: highlights = [],
    isLoading,
    error,
  } = useQuery(topicHighlightsQueryOptions(topicId));

  const deleteMutation = useMutation({
    mutationFn: deletePageHighlight,
    onSuccess: (result) => {
      if (result.success) {
        queryClient.invalidateQueries({ queryKey: bookReaderKeys.topicHighlights(topicId) });
        queryClient.invalidateQueries({
          queryKey: bookReaderKeys.pageHighlights(result.pageId),
        });
      }
    },
  });

  return (
    <>
      <PanelHeader title="Highlights" variant="edit" icon={<FontAwesomeIcon icon={faHighlighter} className="w-5 h-5" />} />
      <div className="flex-1 overflow-y-auto p-4">
        {isLoading && <p className="text-sm text-muted-foreground">Loading highlights…</p>}
        {error && (
          <p className="text-sm text-destructive">
            {error instanceof Error ? error.message : "Failed to load highlights"}
          </p>
        )}
        {!isLoading && !error && highlights.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">
            No highlights yet. Select text in the content to add highlights.
          </p>
        )}
        {!isLoading && !error && highlights.length > 0 && (
          <ul className="space-y-3">
            {highlights.map((h) => (
              <li key={h.id}>
                <ContentCard
                  content={h.text}
                  createdAt={h.createdAt}
                  onClick={() => scrollToPage(h.pageId)}
                  onDelete={() => deleteMutation.mutate({ highlightId: h.id })}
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
