"use client";

import { useState, useCallback } from "react";
import { parseJsonSafe } from "@/lib/utils";

export type SearchResult = {
  page_id: number;
  topic_id: number;
  topic_title: string;
  chapter_title: string;
  content_text: string;
  snippet: string;
  rank: number;
};

export type SearchFn = (
  query: string,
  type: string
) => Promise<SearchResult[]>;

const DEFAULT_SEARCH_FN: SearchFn = async (query, type) => {
  const res = await fetch(
    `/api/search?q=${encodeURIComponent(query)}&type=${type}`
  );
  const data = await parseJsonSafe<SearchResult[]>(res);
  return Array.isArray(data) ? data : [];
};

type UseSearchOptions = {
  searchFn?: SearchFn;
};

/**
 * Extracts search logic from SearchModal for Single Responsibility.
 * Accepts optional searchFn for Dependency Inversion (testability, flexibility).
 */
export function useSearch(options: UseSearchOptions = {}) {
  const { searchFn = DEFAULT_SEARCH_FN } = options;
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const performSearch = useCallback(
    async (searchQuery: string, type: string) => {
      if (!searchQuery.trim()) {
        setResults([]);
        return;
      }
      setIsLoading(true);
      try {
        const data = await searchFn(searchQuery, type);
        setResults(data);
      } catch (err) {
        console.error("Search failed:", err);
        setResults([]);
      } finally {
        setIsLoading(false);
      }
    },
    [searchFn]
  );

  const clearResults = useCallback(() => {
    setResults([]);
    setQuery("");
  }, []);

  return {
    query,
    setQuery,
    results,
    isLoading,
    performSearch,
    clearResults,
  };
}
