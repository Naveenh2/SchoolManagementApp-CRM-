"use client";

import { useState, useCallback } from "react";
import { useSearch, type SearchFn } from "@/hooks/useSearch";

type UseSearchModalOptions = {
  searchFn?: SearchFn;
  minTriggerLength?: number;
};

/**
 * Orchestrates search modal state: open/close, trigger query sync, tab selection.
 * Single responsibility: modal lifecycle and coordination.
 */
export function useSearchModal(options: UseSearchModalOptions = {}) {
  const { searchFn, minTriggerLength = 4 } = options;
  const [open, setOpen] = useState(false);
  const [triggerQuery, setTriggerQuery] = useState("");
  const [activeTab, setActiveTab] = useState<string>("content");

  const {
    query,
    setQuery,
    results,
    isLoading,
    performSearch,
    clearResults,
  } = useSearch({ searchFn });

  const handleOpenChange = useCallback(
    (next: boolean) => {
      setOpen(next);
      if (!next) {
        clearResults();
        setTriggerQuery("");
      }
    },
    [clearResults]
  );

  const openWithQuery = useCallback(
    (q: string) => {
      setQuery(q);
      setOpen(true);
      performSearch(q, activeTab);
    },
    [activeTab, performSearch, setQuery]
  );

  const handleTriggerSubmit = useCallback(
    (q: string) => {
      if (q.trim().length >= minTriggerLength) {
        setTriggerQuery(q);
        openWithQuery(q);
      }
    },
    [minTriggerLength, openWithQuery]
  );

  const handleTabChange = useCallback(
    (tab: string) => {
      setActiveTab(tab);
      if (query.trim()) {
        performSearch(query, tab);
      }
    },
    [performSearch, query]
  );

  const resetTrigger = useCallback(() => {
    setTriggerQuery("");
  }, []);

  return {
    open,
    setOpen,
    triggerQuery,
    setTriggerQuery,
    handleTriggerSubmit,
    handleOpenChange,
    query,
    setQuery,
    results,
    isLoading,
    performSearch,
    activeTab,
    handleTabChange,
    resetTrigger,
  };
}
