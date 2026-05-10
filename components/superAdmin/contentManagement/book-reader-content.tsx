"use client";

import { Plus, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReaderPane } from "@/components/book/ReaderPane";
import type { TopicMetadata } from "./book-reader.utils";
import { TopicFeedbackWidget } from "@/components/feedback/TopicFeedbackWidget";

type Page = { id: number; page_order: number | null };

type BookReaderContentProps = {
  selectedTopicId: number | null;
  sortedPages: Page[];
  topicMetadata: TopicMetadata | null;
  allTopicsCount: number;
  onSelectFirstTopic: () => void;
  onAddPage: () => void;
  onAddMcq: (type: "questions" | "flashcards") => void;
  readOnly?: boolean;
};

export function BookReaderContent({
  selectedTopicId,
  sortedPages,
  topicMetadata,
  allTopicsCount,
  onSelectFirstTopic,
  onAddPage,
  onAddMcq,
  readOnly = false,
}: BookReaderContentProps) {
  const hasPages = sortedPages.length > 0;

  if (!selectedTopicId) {
    return (
      <section className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <div className="flex flex-col items-center justify-center px-4 py-10 text-center sm:p-12">
          <p className="text-muted-foreground">
            Select a topic to view its content.
          </p>
          {allTopicsCount > 0 && (
            <button
              type="button"
              onClick={onSelectFirstTopic}
              className="mt-4 text-sm text-primary hover:underline"
            >
              Open first topic
            </button>
          )}
        </div>
      </section>
    );
  }

  if (hasPages) {
    return (
      <section className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-3 py-4 sm:px-6 sm:py-8 md:p-8">
          {!readOnly && (
            <div className="mb-4 flex w-full flex-col gap-2 sm:ml-auto sm:w-auto sm:flex-row sm:flex-wrap sm:justify-end">
              <Button variant="outline" size="sm" onClick={onAddPage} className="gap-1.5">
                <Plus className="size-4" />
                Add page
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onAddMcq("questions")}
                className="gap-1.5"
              >
                <PlusIcon className="size-4" />
                Create Quiz
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onAddMcq("flashcards")}
                className="gap-1.5"
              >
                <PlusIcon className="size-4" />
                Create Flashcard
              </Button>
            </div>
          )}
          <ReaderPane
            topicId={selectedTopicId}
            pages={sortedPages}
            metadata={topicMetadata}
            readOnly={readOnly}
          />
          {selectedTopicId != null && readOnly && (
            <div className="mt-4">
              <TopicFeedbackWidget topicId={selectedTopicId} />
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-0 min-w-0 flex-1 overflow-y-auto">
      <div className="flex flex-col items-center justify-center gap-4 px-4 py-10 text-center sm:p-12">
        <p className="text-muted-foreground">This topic has no content yet.</p>
        {!readOnly && (
          <Button size="sm" onClick={onAddPage} className="gap-1.5">
            <Plus className="size-4" />
            Add page
          </Button>
        )}
      </div>
    </section>
  );
}
