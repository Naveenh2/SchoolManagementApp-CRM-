"use server";

import { getPageHistory, type PageHistoryEntry } from "@/features/tiptap/data/page-history";

export async function fetchPageHistory(pageId: number): Promise<PageHistoryEntry[]> {
  if (!pageId || pageId < 1) return [];
  return getPageHistory(pageId);
}
