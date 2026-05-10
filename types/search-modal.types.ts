import type { ReactNode } from "react";
import type { SearchResult } from "@/hooks/useSearch";

/** Narrow interface for result card display (ISP). */
export type SearchResultDisplay = Pick<
  SearchResult,
  "topic_id" | "topic_title" | "chapter_title" | "content_text" | "snippet"
>;

/** Tab configuration for search modal (OCP). */
export type SearchTab = {
  id: string;
  label: string;
  icon: ReactNode;
};
