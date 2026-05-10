"use client";

import { Search } from "lucide-react";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { SearchResultsList } from "./SearchResultsList";
import { SearchTabButton } from "./SearchTabButton";
import type { SearchResult } from "@/hooks/useSearch";
import type { SearchTab } from "@/types/search-modal.types";

type SearchModalContentProps = {
  query: string;
  setQuery: (query: string) => void;
  onSubmit: () => void;
  onClose: () => void;
  tabs: SearchTab[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  results: SearchResult[];
  isLoading: boolean;
  onSelect: (topicId: number) => void;
  renderResult?: (result: SearchResult, onSelect: () => void) => React.ReactNode;
};

export function SearchModalContent({
  query,
  setQuery,
  onSubmit,
  onClose,
  tabs,
  activeTab,
  onTabChange,
  results,
  isLoading,
  onSelect,
  renderResult,
}: SearchModalContentProps): React.ReactElement {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      onSubmit();
    }
  };

  return (
    <DialogContent
      showCloseButton={false}
      className="max-w-2xl p-0 overflow-hidden border-none shadow-2xl rounded-3xl"
    >
      <VisuallyHidden>
        <DialogTitle>Search</DialogTitle>
      </VisuallyHidden>

      <div className="bg-background p-6 space-y-5">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5 pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type and press Enter to search…"
            className="w-full pl-12 pr-12 h-16 bg-muted border-border rounded-2xl text-lg focus-visible:ring-ring shadow-inner"
            autoFocus
          />
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-2 hover:bg-muted rounded-full transition-colors group cursor-pointer"
            aria-label="Close search"
          >
            <div className="relative w-5 h-5 flex items-center justify-center">
              <div className="absolute w-4 h-0.5 bg-muted-foreground group-hover:bg-foreground rotate-45 transition-colors" />
              <div className="absolute w-4 h-0.5 bg-muted-foreground group-hover:bg-foreground -rotate-45 transition-colors" />
            </div>
          </button>
        </div>

        <div className="flex gap-3">
          {tabs.map((tab) => (
            <SearchTabButton
              key={tab.id}
              tab={tab}
              isActive={activeTab === tab.id}
              resultCount={results.length}
              onClick={() => onTabChange(tab.id)}
            />
          ))}
        </div>

        <SearchResultsList
          results={results}
          query={query}
          isLoading={isLoading}
          onSelect={onSelect}
          renderResult={renderResult}
        />
      </div>
    </DialogContent>
  );
}
