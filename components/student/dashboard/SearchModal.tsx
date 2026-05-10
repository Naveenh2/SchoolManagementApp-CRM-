"use client";

import { useRouter } from "next/navigation";
import { BookOpen, FileText, StickyNote, Search } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SearchModalContent } from "@/components/student/dashboard/search/SearchModalContent";
import { SearchTrigger } from "@/components/student/dashboard/search/SearchTrigger";
import { useSearchModal } from "@/hooks/useSearchModal";
import type { SearchFn } from "@/hooks/useSearch";
import type { SearchTab } from "@/types/search-modal.types";

const DEFAULT_TABS: SearchTab[] = [
  { id: "chapters", label: "Chapters", icon: <BookOpen className="w-4 h-4" /> },
  { id: "content", label: "Page Content", icon: <FileText className="w-4 h-4" /> },
  { id: "notes", label: "My Notes", icon: <StickyNote className="w-4 h-4" /> },
];

type SearchModalProps = {
  /** Optional search function for Dependency Inversion (testability, custom API) */
  searchFn?: SearchFn;
  /** Called when user selects a result. Default: navigates to /student/learn/learning/{topicId} */
  onSelect?: (topicId: number) => void;
  /** Override default tabs (OCP) */
  tabs?: SearchTab[];
  /** Mobile mode: render just a search icon button instead of the full bar */
  iconOnly?: boolean;
};

export function SearchModal({
  searchFn,
  onSelect: onSelectProp,
  tabs = DEFAULT_TABS,
  iconOnly = false,
}: SearchModalProps = {}): React.ReactElement {
  const router = useRouter();
  const {
    open,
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
    setOpen,
  } = useSearchModal({ searchFn });

  const handleSelect = (topicId: number) => {
    setOpen(false);
    resetTrigger();
    if (onSelectProp) {
      onSelectProp(topicId);
    } else {
      router.push(`/student/learn/learning/${topicId}`);
    }
  };

  return (
    <>
      {iconOnly ? (
        /* Mobile: outlined circle icon button — matches the Shop/Calendar button style */
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Search"
          onClick={() => setOpen(true)}
          className="rounded-full bg-card cursor-pointer"
        >
          <Search className="w-5 h-5" />
        </Button>
      ) : (
        <SearchTrigger
          value={triggerQuery}
          onChange={setTriggerQuery}
          onSubmit={handleTriggerSubmit}
        />
      )}

      <Dialog open={open} onOpenChange={handleOpenChange}>
        {open ? (
          <SearchModalContent
            query={query}
            setQuery={setQuery}
            onSubmit={() => performSearch(query, activeTab)}
            onClose={() => setOpen(false)}
            tabs={tabs}
            activeTab={activeTab}
            onTabChange={handleTabChange}
            results={results}
            isLoading={isLoading}
            onSelect={handleSelect}
          />
        ) : null}
      </Dialog>
    </>
  );
}
