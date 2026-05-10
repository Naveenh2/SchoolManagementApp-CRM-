"use client";

import { Fragment } from "react";
import { Search } from "lucide-react";
import { SearchResultCard } from "./SearchResultCard";
import type { SearchResult } from "@/hooks/useSearch";

type SearchResultsListProps = {
  results: SearchResult[];
  query: string;
  isLoading: boolean;
  onSelect: (topicId: number) => void;
  renderResult?: (result: SearchResult, onSelect: () => void) => React.ReactNode;
};

function LoadingState(): React.ReactElement {
  return (
    <div className="space-y-3 py-2">
      {[1, 2, 3].map((i) => (
        <div key={i} className="p-4 border border-border rounded-2xl animate-pulse">
          <div className="flex gap-3">
            <div className="w-10 h-10 bg-muted rounded-xl shrink-0" />
            <div className="flex-1 space-y-2 pt-1">
              <div className="h-3 bg-muted rounded w-full" />
              <div className="h-3 bg-muted rounded w-4/5" />
              <div className="h-4 bg-muted rounded w-2/3 mt-1" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ query }: { query: string }): React.ReactElement {
  return (
    <div className="py-14 text-center text-muted-foreground">
      <Search className="w-8 h-8 mx-auto mb-3 opacity-30" />
      <p>
        No results found for{" "}
        <span className="font-semibold text-foreground">&quot;{query}&quot;</span>
      </p>
    </div>
  );
}

function IdleState(): React.ReactElement {
  return (
    <div className="py-14 text-center text-muted-foreground">
      <Search className="w-8 h-8 mx-auto mb-3 opacity-30" />
      <p>Type something and press Enter to search…</p>
    </div>
  );
}

export function SearchResultsList({
  results,
  query,
  isLoading,
  onSelect,
  renderResult,
}: SearchResultsListProps): React.ReactElement {
  const defaultRenderResult = (result: SearchResult, handleSelect: () => void) => (
    <SearchResultCard
      key={`${result.topic_id}-${result.page_id}`}
      result={result}
      onClick={handleSelect}
    />
  );

  const render = renderResult ?? defaultRenderResult;

  return (
    <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
      {query.trim() && (
        <div className="flex items-center justify-between text-sm text-muted-foreground px-1 pb-1">
          <span className="font-medium">
            {results.length} result{results.length !== 1 ? "s" : ""}
          </span>
        </div>
      )}

      {isLoading ? (
        <LoadingState />
      ) : results.length > 0 ? (
        results.map((result) => (
          <Fragment key={`${result.topic_id}-${result.page_id}`}>
            {render(result, () => onSelect(result.topic_id))}
          </Fragment>
        ))
      ) : query.trim() ? (
        <EmptyState query={query} />
      ) : (
        <IdleState />
      )}
    </div>
  );
}
