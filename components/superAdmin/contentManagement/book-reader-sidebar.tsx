"use client";

import { BookOpen, ChevronLeft, Plus } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ClassSubjectWithContent } from "@/lib/contentMetadata/data";
import {
  LeftPanel,
  type Chapter as LeftPanelChapter,
} from "@/components/student/learn/learning/panels/LeftPanel";
import { mapContentTopicToProgressTopic } from "./book-reader.utils";

type Book = ClassSubjectWithContent["books"][number];

type BookReaderSidebarProps = {
  book: Book;
  topicSearch: string;
  onTopicSearchChange: (value: string) => void;
  selectedTopicId: number | null;
  onSelectTopic: (topicId: number) => void;
  expandedChapterId: number | null;
  onExpandedChapterIdChange: (id: number | null) => void;
  onBack: () => void;
  /** Omitted in read-only / browse mode — hides add chapter & add topic controls. */
  onAddChapter?: () => void;
  onAddTopic?: (chapterId: number) => void;
  /** When true, back control is hidden (e.g. parent provides back in a top bar). */
  hideHeaderBack?: boolean;
  /** Merged into `LeftPanel` — use `w-full min-w-0` inside a sheet. */
  panelClassName?: string;
};

export function BookReaderSidebar({
  book,
  topicSearch,
  onTopicSearchChange,
  selectedTopicId,
  onSelectTopic,
  expandedChapterId,
  onExpandedChapterIdChange,
  onBack,
  onAddChapter,
  onAddTopic,
  hideHeaderBack = false,
  panelClassName,
}: BookReaderSidebarProps) {
  const chapters: LeftPanelChapter[] = useMemo(
    () =>
      book.chapters.map((ch) => ({
        id: ch.id,
        title: ch.title,
        icon_key: ch.icon_key,
        topics: ch.topics.map((t) => mapContentTopicToProgressTopic(t)),
      })),
    [book.chapters],
  );

  const emptyChaptersContent = (
    <div className="flex flex-col items-center gap-4 py-8 text-center">
      <p className="text-sm text-muted-foreground">
        {topicSearch.trim() ? "No matches." : "No chapters yet."}
      </p>
      {!topicSearch.trim() && onAddChapter ? (
        <Button size="sm" onClick={onAddChapter} className="gap-1.5">
          <Plus className="size-4" />
          Add first chapter
        </Button>
      ) : null}
    </div>
  );

  const header = (
    <div className="flex items-center gap-2 border-b border-border bg-muted px-3 py-3">
      {!hideHeaderBack ? (
        <button
          type="button"
          onClick={onBack}
          className="rounded p-1 text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          aria-label="Back to books"
        >
          <ChevronLeft className="size-4" />
        </button>
      ) : null}
      <div className="min-w-0 flex-1">
        <h2 className="flex items-center gap-2 truncate text-sm font-semibold text-sidebar-foreground">
          <BookOpen className="size-4 shrink-0" />
          Chapters
        </h2>
        <p className="truncate text-xs text-muted-foreground">{book.title}</p>
      </div>
      {onAddChapter ? (
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 shrink-0"
          onClick={onAddChapter}
          aria-label="Add chapter"
        >
          <Plus className="size-4" />
        </Button>
      ) : null}
    </div>
  );

  return (
    <aside className="flex h-full min-h-0 shrink-0 flex-col">
      <LeftPanel
        className={cn(
          "h-full min-h-0 w-[220px] lg:w-[260px] xl:w-[300px]",
          panelClassName,
        )}
        header={header}
        chapters={chapters}
        activeTopicId={selectedTopicId ?? undefined}
        searchQuery={topicSearch}
        onSearchChange={onTopicSearchChange}
        searchPlaceholder="Search within this book..."
        onTopicClick={onSelectTopic}
        expandedChapterId={expandedChapterId}
        onExpandedChapterIdChange={onExpandedChapterIdChange}
        onAddTopic={onAddTopic}
        emptyChaptersContent={emptyChaptersContent}
      />
    </aside>
  );
}
