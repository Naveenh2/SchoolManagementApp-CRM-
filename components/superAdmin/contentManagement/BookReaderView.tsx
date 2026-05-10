"use client";

import { useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, List } from "lucide-react";
import type { ClassSubjectWithContent } from "@/lib/contentMetadata/data";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { AddChapterDialog } from "./AddChapterDialog";
import { AddPageDialog } from "./AddPageDialog";
import { AddTopicDialog } from "./AddTopicDialog";
import { BookReaderSidebar } from "./book-reader-sidebar";
import { BookReaderContent } from "./book-reader-content";
import {
  allTopicsFromBook,
  firstPageOfTopic,
  getInitialTopicId,
  getInitialExpandedChapterId,
  getTopicMetadata,
} from "./book-reader.utils";
import {
  parseSubjectType,
  type SubjectType,
} from "@/features/chapter-topic-icons/constants/iconRegistry";

type Book = ClassSubjectWithContent["books"][number];

type BookReaderViewProps = {
  book: Book;
  classSubject: ClassSubjectWithContent;
  onBack: () => void;
  initialTopicId?: number | null;
  bookIdForUrl?: number;
  readOnly?: boolean;
  contentManagementPath?: string;
};

export function BookReaderView({
  book,
  classSubject,
  onBack,
  initialTopicId,
  bookIdForUrl,
  readOnly = false,
  contentManagementPath = "/superadmin/contentManagement",
}: BookReaderViewProps) {
  const router = useRouter();
  const [topicSearch, setTopicSearch] = useState("");
  const [selectedTopicId, setSelectedTopicId] = useState<number | null>(
    () => initialTopicId ?? getInitialTopicId(book),
  );
  const [addChapterOpen, setAddChapterOpen] = useState(false);
  const [addPageOpen, setAddPageOpen] = useState(false);
  const [addTopicChapterId, setAddTopicChapterId] = useState<number | null>(null);
  const [chaptersSheetOpen, setChaptersSheetOpen] = useState(false);
  const [expandedChapterId, setExpandedChapterId] = useState<number | null>(() =>
    getInitialExpandedChapterId(book, initialTopicId ?? getInitialTopicId(book)),
  );

  const allTopics = useMemo(() => allTopicsFromBook(book), [book]);
  const selectedTopic = useMemo(
    () => allTopics.find((t) => t.id === selectedTopicId),
    [allTopics, selectedTopicId],
  );
  const sortedPages = useMemo(() => {
    if (!selectedTopic?.pages.length) return [];
    return [...selectedTopic.pages].sort((a, b) => (a.page_order ?? 0) - (b.page_order ?? 0));
  }, [selectedTopic]);

  const topicMetadata = useMemo(
    () => getTopicMetadata(book, classSubject, selectedTopicId),
    [book, classSubject, selectedTopicId],
  );

  const subjectType: SubjectType = parseSubjectType(classSubject.subject.name);

  const selectTopic = useCallback(
    (topicId: number) => {
      setSelectedTopicId(topicId);
      setChaptersSheetOpen(false);
      const chapter = book.chapters.find((ch) => ch.topics.some((t) => t.id === topicId));
      if (chapter) {
        setExpandedChapterId(chapter.id);
      }
      if (bookIdForUrl != null) {
        const params = new URLSearchParams();
        params.set("bookId", String(bookIdForUrl));
        params.set("topicId", String(topicId));
        router.replace(`${contentManagementPath}?${params.toString()}`, { scroll: false });
      }
    },
    [book.chapters, bookIdForUrl, contentManagementPath, router],
  );

  const selectFirstTopicWithContent = useCallback(() => {
    const firstWithPage = allTopics.find((t) => firstPageOfTopic(t));
    if (firstWithPage) selectTopic(firstWithPage.id);
    else if (allTopics.length > 0) selectTopic(allTopics[0].id);
  }, [allTopics, selectTopic]);

  const handleAddPage = useCallback(() => {
    if (!selectedTopicId) return;
    setAddPageOpen(true);
  }, [selectedTopicId]);

  const suggestedPageNumber = useMemo(() => {
    if (!selectedTopic?.pages.length) return 1;
    const max = Math.max(...selectedTopic.pages.map((p) => p.page_order ?? 0), 0);
    return max + 1;
  }, [selectedTopic]);

  const handleAddMcq = useCallback(
    (type: "questions" | "flashcards") => {
      if (!selectedTopicId) return;
      router.push(`/mcq/create?topicId=${selectedTopicId}&type=${type}`);
    },
    [selectedTopicId, router],
  );

  const handleChapterAdded = useCallback((chapterId: number) => {
    setExpandedChapterId(chapterId);
  }, []);

  const handleTopicAdded = useCallback(
    (topicId: number) => {
      setChaptersSheetOpen(false);
      if (bookIdForUrl != null) {
        const params = new URLSearchParams();
        params.set("bookId", String(bookIdForUrl));
        params.set("topicId", String(topicId));
        router.replace(`${contentManagementPath}?${params.toString()}`, { scroll: false });
      } else {
        setSelectedTopicId(topicId);
      }
    },
    [bookIdForUrl, contentManagementPath, router],
  );

  const sidebarProps = {
    book,
    topicSearch,
    onTopicSearchChange: setTopicSearch,
    selectedTopicId,
    onSelectTopic: selectTopic,
    expandedChapterId,
    onExpandedChapterIdChange: setExpandedChapterId,
    onBack,
    onAddChapter: readOnly ? undefined : () => setAddChapterOpen(true),
    onAddTopic: readOnly ? undefined : (chapterId: number) => setAddTopicChapterId(chapterId),
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden p-4 md:flex-row md:gap-4 md:p-10">
      <div className="flex shrink-0 items-center gap-2 border-b border-border pb-3 md:hidden">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0"
          onClick={onBack}
          aria-label="Back to books"
        >
          <ChevronLeft className="size-5" aria-hidden />
        </Button>
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">{book.title}</p>
        <Sheet open={chaptersSheetOpen} onOpenChange={setChaptersSheetOpen}>
          <SheetTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="shrink-0 gap-1.5">
              <List className="size-4 shrink-0" aria-hidden />
              Chapters
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            showCloseButton
            className="flex w-[min(100vw-2rem,22rem)] flex-col p-0 sm:max-w-sm"
          >
            <SheetTitle className="sr-only">Chapters and topics</SheetTitle>
            <BookReaderSidebar
              {...sidebarProps}
              hideHeaderBack
              panelClassName="w-full min-w-0 max-w-none"
            />
          </SheetContent>
        </Sheet>
      </div>

      <div className="hidden min-h-0 shrink-0 md:flex">
        <BookReaderSidebar {...sidebarProps} />
      </div>

      {!readOnly && (
        <>
          <AddChapterDialog
            open={addChapterOpen}
            onOpenChange={setAddChapterOpen}
            bookId={book.id}
            onChapterAdded={handleChapterAdded}
            bookType={subjectType}
          />
          {selectedTopicId != null && (
            <AddPageDialog
              open={addPageOpen}
              onOpenChange={setAddPageOpen}
              topicId={selectedTopicId}
              suggestedPageNumber={suggestedPageNumber}
            />
          )}
          <AddTopicDialog
            open={addTopicChapterId != null}
            onOpenChange={(open) => !open && setAddTopicChapterId(null)}
            chapterId={addTopicChapterId}
            onTopicAdded={handleTopicAdded}
            bookType={subjectType}
          />
        </>
      )}

      <BookReaderContent
        selectedTopicId={selectedTopicId}
        sortedPages={sortedPages}
        topicMetadata={topicMetadata}
        allTopicsCount={allTopics.length}
        onSelectFirstTopic={selectFirstTopicWithContent}
        onAddPage={handleAddPage}
        onAddMcq={handleAddMcq}
        readOnly={readOnly}
      />
    </div>
  );
}
