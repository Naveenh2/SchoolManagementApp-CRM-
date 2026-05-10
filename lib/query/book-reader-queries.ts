import { queryOptions } from "@tanstack/react-query";
import { loadDocument } from "@/features/tiptap/actions/load-document.action";
import { loadPageHighlights } from "@/features/tiptap/actions/page-highlights.action";
import { loadPageComments } from "@/features/tiptap/actions/page-comments.action";
import { getTopicHighlights } from "@/features/tiptap/actions/get-topic-highlights.action";
import { getTopicComments } from "@/features/tiptap/actions/get-topic-comments.action";

export const bookReaderKeys = {
  all: ["book-reader"] as const,
  pageContent: (pageId: number) =>
    [...bookReaderKeys.all, "page", pageId] as const,
  pageHighlights: (pageId: number) =>
    [...bookReaderKeys.all, "page", pageId, "highlights"] as const,
  pageComments: (pageId: number) =>
    [...bookReaderKeys.all, "page", pageId, "comments"] as const,
  topicHighlights: (topicId: number) =>
    [...bookReaderKeys.all, "topic", topicId, "highlights"] as const,
  topicComments: (topicId: number) =>
    [...bookReaderKeys.all, "topic", topicId, "comments"] as const,
};

export function pageContentQueryOptions(pageId: number) {
  return queryOptions({
    queryKey: bookReaderKeys.pageContent(pageId),
    queryFn: () => loadDocument({ pageId }),
    enabled: pageId > 0,
  });
}

export function pageHighlightsQueryOptions(pageId: number) {
  return queryOptions({
    queryKey: bookReaderKeys.pageHighlights(pageId),
    queryFn: () => loadPageHighlights({ pageId }),
    enabled: pageId > 0,
  });
}

export function topicHighlightsQueryOptions(topicId: number) {
  return queryOptions({
    queryKey: bookReaderKeys.topicHighlights(topicId),
    queryFn: async () => {
      const result = await getTopicHighlights({ topicId });
      if (!result.success) throw new Error(result.error);
      return result.highlights;
    },
    enabled: topicId > 0,
  });
}

export function pageCommentsQueryOptions(pageId: number) {
  return queryOptions({
    queryKey: bookReaderKeys.pageComments(pageId),
    queryFn: () => loadPageComments({ pageId }),
    enabled: pageId > 0,
  });
}

export function topicCommentsQueryOptions(topicId: number) {
  return queryOptions({
    queryKey: bookReaderKeys.topicComments(topicId),
    queryFn: async () => {
      const result = await getTopicComments({ topicId });
      if (!result.success) throw new Error(result.error);
      return result.comments;
    },
    enabled: topicId > 0,
  });
}
