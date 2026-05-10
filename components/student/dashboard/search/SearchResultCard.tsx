"use client";

import { useState } from "react";
import { BookOpen, ChevronRight, ChevronDown, ChevronUp } from "lucide-react";
import { stripHtml } from "@/lib/html-utils";
import { truncateWords } from "@/lib/text-utils";
import type { SearchResultDisplay } from "@/types/search-modal.types";

const WORD_LIMIT = 50;

type SearchResultCardProps = {
  result: SearchResultDisplay;
  onClick: () => void;
};

export function SearchResultCard({ result, onClick }: SearchResultCardProps): React.ReactElement {
  const [expanded, setExpanded] = useState(false);

  const hasSnippet = !!result.snippet;
  const plainSnippet = hasSnippet
    ? stripHtml(result.snippet)
    : result.content_text || "";
  const { truncated, isTruncated } = hasSnippet
    ? { truncated: plainSnippet, isTruncated: false }
    : truncateWords(plainSnippet, WORD_LIMIT);

  const displayText = expanded ? plainSnippet : truncated;

  return (
    <div className="p-4 bg-card border border-border rounded-2xl hover:border-primary/30 hover:bg-muted/60 transition-all group">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 bg-primary/10">
          <BookOpen className="w-5 h-5 text-primary" />
        </div>

        <div className="flex-1 min-w-0">
          {displayText && (
            <div className="mb-1.5">
              <p className="text-sm text-muted-foreground leading-relaxed">{displayText}</p>
              {isTruncated && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpanded((v) => !v);
                  }}
                  className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline focus:outline-none"
                >
                  {expanded ? (
                    <>
                      <ChevronUp className="w-3 h-3" /> Show less
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3 h-3" /> Read more
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          <h4
            onClick={onClick}
            className="text-base font-bold text-foreground group-hover:text-primary transition-colors cursor-pointer leading-snug truncate"
          >
            {result.topic_title}
          </h4>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <span className="bg-muted text-muted-foreground px-2 py-0.5 rounded-full font-medium">
              Topic
            </span>
            {result.chapter_title && (
              <>
                <span>•</span>
                <span className="text-muted-foreground">{result.chapter_title}</span>
              </>
            )}
          </div>
        </div>

        <button
          onClick={onClick}
          className="w-8 h-8 border border-border rounded-xl flex items-center justify-center shrink-0 group-hover:border-primary group-hover:bg-background transition-all mt-0.5"
          aria-label="Open topic"
        >
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary" />
        </button>
      </div>
    </div>
  );
}
