"use client";

import { BookOpen, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ClassSubjectWithContent } from "@/lib/contentMetadata/data";

type Book = ClassSubjectWithContent["books"][number];

interface BooksGridProps {
  classSubjects: ClassSubjectWithContent[];
  onBack: () => void;
  onSelectBook: (book: Book, classSubject: ClassSubjectWithContent) => void;
  readOnly?: boolean;
}

export function BooksGrid({
  classSubjects,
  onBack,
  onSelectBook,
}: BooksGridProps) {
  const allBooks = classSubjects.flatMap((cs) =>
    cs.books.map((book) => ({ book, classSubject: cs }))
  );

  if (allBooks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[40vh] text-center">
        <BookOpen className="h-16 w-16 text-muted-foreground/50 mb-4" />
        <p className="text-muted-foreground max-w-sm">
          No textbooks available for this selection.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 p-4 border-b border-border md:hidden">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onBack}
          aria-label="Back to subjects"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <span className="text-sm font-medium">Back to subjects</span>
      </div>
      <div className="flex-1 overflow-y-auto">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 p-4">
      {allBooks.map(({ book, classSubject }) => (
          <button
            key={book.id}
            type="button"
            onClick={() => onSelectBook(book, classSubject)}
            className="flex flex-col items-center p-3 rounded-lg border border-border hover:bg-accent hover:border-accent-foreground/20 transition-colors text-left"
          >
            <div className="w-full aspect-[3/4] bg-muted rounded-md mb-2 flex items-center justify-center overflow-hidden">
              {book.thumbnail_url ? (
                <img
                  src={book.thumbnail_url}
                  alt={book.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <BookOpen className="h-8 w-8 text-muted-foreground/50" />
              )}
            </div>
            <span className="text-sm font-medium line-clamp-2 text-center">
              {book.title}
            </span>
          </button>
        ))}
        </div>
      </div>
    </div>
  );
}
