"use client";

import { useState, useSyncExternalStore } from "react";
import { BookOpen, Menu } from "lucide-react";
import type { ClassSubjectWithContent } from "@/lib/contentMetadata/data";
import { BookReaderView } from "@/components/superAdmin/contentManagement/BookReaderView";
import { SubjectSidebar } from "@/app/superadmin/(dashboard)/contentManagement/components/SubjectSidebar";
import { BooksGrid } from "@/app/superadmin/(dashboard)/contentManagement/components/BooksGrid";
import {
  useContentManagementState,
  type SelectedSubjectClass,
} from "@/app/superadmin/(dashboard)/contentManagement/hooks/useContentManagementState";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type Props = {
  classSubjects: ClassSubjectWithContent[];
  /** When true, hide add/edit affordances (for teacher/principal browse-only). */
  readOnly?: boolean;
  /** Base path for URL sync (e.g. `/teacher/contentManagement`). Defaults to superadmin. */
  contentManagementPath?: string;
};

export function ContentManagementView({
  classSubjects,
  readOnly = false,
  contentManagementPath = "/superadmin/contentManagement",
}: Props) {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const {
    selectedSubjectClass,
    setSelectedSubjectClass,
    selectedClassSubjects,
    effectiveSelectedBook,
    parsedTopicId,
    subjectSearch,
    setSubjectSearch,
    filteredGrouped,
    isSubjectOpen,
    setSubjectOpen,
    handleSelectBook,
    handleBackFromBooks,
    handleBackFromBook,
  } = useContentManagementState(classSubjects, { contentManagementPath });

  const [isSubjectsSheetOpen, setIsSubjectsSheetOpen] = useState(false);

  const handleSelectSubjectClass = (selection: SelectedSubjectClass): void => {
    setSelectedSubjectClass(selection);
    setIsSubjectsSheetOpen(false);
  };

  const subjectSidebarProps = {
    grouped: filteredGrouped,
    subjectSearch,
    onSubjectSearchChange: setSubjectSearch,
    selectedSubjectClass,
    onSelectSubjectClass: handleSelectSubjectClass,
    isSubjectOpen,
    onSubjectOpenChange: setSubjectOpen,
    readOnly,
  } as const;

  if (effectiveSelectedBook) {
    if (!mounted) {
      return (
        <div className="flex min-w-0 flex-1 items-center justify-center">
          <p className="text-muted-foreground">Loading…</p>
        </div>
      );
    }
    return (
      <BookReaderView
        book={effectiveSelectedBook.book}
        classSubject={effectiveSelectedBook.classSubject}
        onBack={handleBackFromBook}
        initialTopicId={Number.isFinite(parsedTopicId) ? parsedTopicId : null}
        bookIdForUrl={effectiveSelectedBook.book.id}
        readOnly={readOnly}
        contentManagementPath={contentManagementPath}
      />
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-0 md:m-10 md:flex-row md:gap-4">
      <div className="hidden min-h-0 shrink-0 md:flex">
        <SubjectSidebar {...subjectSidebarProps} />
      </div>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex shrink-0 items-center gap-3 border-b border-border bg-background px-4 py-3 md:hidden">
          <Sheet open={isSubjectsSheetOpen} onOpenChange={setIsSubjectsSheetOpen}>
            <SheetTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="gap-2">
                <Menu className="size-4 shrink-0" aria-hidden />
                Subjects
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="flex w-[min(100vw-2rem,20rem)] flex-col p-0 sm:max-w-sm"
            >
              <SheetTitle className="sr-only">Browse by subject</SheetTitle>
              <SubjectSidebar
                {...subjectSidebarProps}
                className="max-h-full w-full min-w-0 flex-1 rounded-none border-0 shadow-none"
              />
            </SheetContent>
          </Sheet>
          {!selectedClassSubjects && (
            <p className="text-sm text-muted-foreground">Choose a subject</p>
          )}
        </div>

        <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-4 py-4 md:px-0 md:py-0">
          {!selectedClassSubjects ? (
            <div className="flex h-full min-h-[40vh] flex-col items-center justify-center text-center">
              <BookOpen className="mb-4 size-16 text-muted-foreground/50" />
              <p className="max-w-sm text-muted-foreground">
                <span className="md:hidden">Open Subjects to pick a class and subject, then view textbooks here.</span>
                <span className="hidden md:inline">
                  Select a class and subject from the sidebar to view textbooks.
                </span>
              </p>
            </div>
          ) : (
            <BooksGrid
              classSubjects={selectedClassSubjects}
              onBack={handleBackFromBooks}
              onSelectBook={handleSelectBook}
              readOnly={readOnly}
            />
          )}
        </div>
      </section>
    </div>
  );
}
