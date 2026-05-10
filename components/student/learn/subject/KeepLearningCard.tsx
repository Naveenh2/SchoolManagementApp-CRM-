"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowRightCircle, Check, ChevronDown, ChevronLeft, ChevronRight, Star } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import Link from "next/link";

export interface BookChapterData {
  id: number;
  title: string;
  order_no: number;
  completionPercent: number;
  isCompleted: boolean;
  isActive: boolean;
  firstIncompleteTopicId: number;
  firstTopicId: number;
  totalTopics: number;
  completedTopics: number;
}

export interface BookWithProgress {
  id: number;
  title: string;
  subjectName: string;
  chapters: BookChapterData[];
}

interface KeepLearningCardProps {
  books: BookWithProgress[];
  initialBookId?: number;
}

// Responsive chapters per page - fewer on mobile
function useChaptersPerPage() {
  const [chaptersPerPage, setChaptersPerPage] = useState(5);

  useEffect(() => {
    const updateChaptersPerPage = () => {
      if (window.innerWidth < 640) {
        setChaptersPerPage(3);
      } else if (window.innerWidth < 1024) {
        setChaptersPerPage(4);
      } else {
        setChaptersPerPage(5);
      }
    };

    updateChaptersPerPage();
    window.addEventListener("resize", updateChaptersPerPage);
    return () => window.removeEventListener("resize", updateChaptersPerPage);
  }, []);

  return chaptersPerPage;
}

function CircularProgress({
  percentage,
  isCompleted,
  isActive,
  children,
}: {
  percentage: number;
  isCompleted: boolean;
  isActive: boolean;
  children: React.ReactNode;
}) {
  const completedColor = "var(--student-green)";
  const activeColor = "var(--student-purple)";
  const notStartedColor = "var(--student-grey)";
  const progressColor = isCompleted
    ? completedColor
    : isActive || percentage > 0
      ? activeColor
      : notStartedColor;
  const innerBgColor = isCompleted
    ? completedColor
    : isActive
      ? activeColor
      : "var(--student-purple)";
  const innerBorderColor = isCompleted
    ? completedColor
    : isActive
      ? activeColor
      : "var(--student-purple-light)";
  const gapColor = isCompleted ? "var(--student-green-light)" : "var(--student-grey-light)";

  return (
    <div className="relative h-16 w-16 sm:h-24 sm:w-24">
      <div className="absolute inset-0 rounded-full" style={{ backgroundColor: gapColor }} />
      <svg
        viewBox="0 0 96 96"
        className="relative z-10 h-16 w-16 -rotate-90 transform sm:h-24 sm:w-24"
        preserveAspectRatio="xMidYMid meet"
      >
        <circle
          cx="48"
          cy="48"
          r={40}
          fill="transparent"
          stroke={progressColor}
          strokeWidth="10"
          strokeDasharray={2 * Math.PI * 40}
          strokeDashoffset={2 * Math.PI * 40 - (percentage / 100) * 2 * Math.PI * 40}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div
        className="absolute inset-0 z-20 m-3 flex items-center justify-center rounded-full border-2 sm:m-4"
        style={{
          backgroundColor: innerBgColor,
          borderColor: innerBorderColor,
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function KeepLearningCard({ books, initialBookId }: KeepLearningCardProps) {
  const activeBook = books.find((b) => b.chapters.some((c) => c.isActive)) || books[0];
  const [selectedBookId, setSelectedBookId] = useState<number>(initialBookId || activeBook?.id || 0);
  const [currentPage, setCurrentPage] = useState(0);
  const chaptersPerPage = useChaptersPerPage();

  const selectedBook = books.find((b) => b.id === selectedBookId) || activeBook;

  if (!selectedBook) return null;

  const firstActiveChapter =
    selectedBook.chapters.find((c) => c.isActive) ||
    selectedBook.chapters.find((c) => !c.isCompleted) ||
    selectedBook.chapters[0];

  const continueTopicId = firstActiveChapter?.firstIncompleteTopicId || 1;

  const completedChaptersCount = selectedBook.chapters.filter((c) => c.isCompleted).length;

  const totalChapters = selectedBook.chapters.length;
  const totalPages = Math.ceil(totalChapters / chaptersPerPage);
  const startIndex = currentPage * chaptersPerPage;
  const endIndex = Math.min(startIndex + chaptersPerPage, totalChapters);
  const visibleChapters = selectedBook.chapters.slice(startIndex, endIndex);

  const handlePrevPage = () => {
    setCurrentPage((prev) => Math.max(0, prev - 1));
  };

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(totalPages - 1, prev + 1));
  };

  const handleBookChange = (bookId: number) => {
    setSelectedBookId(bookId);
    setCurrentPage(0);
  };

  return (
    <Card className="relative overflow-hidden rounded-3xl border-none bg-[var(--student-purple-soft)]">
      <div className="p-8 pb-4">
        <div className="flex items-start justify-between">
          <div className="flex max-w-[70%] flex-col gap-1 pr-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="mb-4 flex w-fit items-center gap-2 rounded-lg bg-[var(--student-purple)] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white transition-opacity hover:opacity-90"
                >
                  {selectedBook.subjectName}{" "}
                  <ChevronDown className="h-3 w-3 opacity-70" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="w-56 rounded-xl border-border/50 bg-white shadow-xl"
              >
                {books.map((book) => (
                  <DropdownMenuItem
                    key={book.id}
                    onClick={() => handleBookChange(book.id)}
                    className="cursor-pointer px-4 py-2.5 text-sm font-medium transition-colors hover:bg-muted/50 focus:bg-muted/50"
                  >
                    {book.title}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <h2 className="font-outfit mb-2 truncate text-3xl font-bold leading-tight text-[var(--student-purple)]">
              {selectedBook.title}
            </h2>
            <p className="text-sm font-medium text-[color-mix(in_srgb,var(--student-purple)_60%,transparent)]">
              {selectedBook.subjectName} • {completedChaptersCount}/{selectedBook.chapters.length}{" "}
              Chapters Completed
            </p>
          </div>

          <div className="shrink-0">
            <Link href={`/student/learn/learning/${continueTopicId}`}>
              <Button
                variant="default"
                className="text-md flex h-12 items-center gap-6 rounded-xl border-b-6 border-b-accent-border dark:text-white bg-accent px-8 font-bold text-muted-foreground shadow-md transition-all duration-150 ease-in-out hover:bg-accent active:translate-y-0.5 active:border-b-4"
              >
                Continue
                <ArrowRightCircle className="h-5 w-5 dark:text-white text-muted-foreground" />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-t-3xl bg-white px-8 py-6">
        <TooltipProvider>
          <div className="relative">
            <div className="relative flex items-center justify-between gap-2 overflow-x-auto px-2 pb-2 sm:gap-4 sm:overflow-visible sm:px-4 sm:pb-0">
              {visibleChapters.map((chapter) => (
                <Tooltip key={chapter.id}>
                  <TooltipTrigger asChild>
                    <div className="group relative z-10 flex flex-col items-center">
                      <Link
                        href={`/student/learn/learning/${chapter.firstTopicId}`}
                        className="group/node flex cursor-pointer flex-col items-center"
                      >
                        <CircularProgress
                          percentage={chapter.completionPercent}
                          isCompleted={chapter.isCompleted}
                          isActive={chapter.isActive}
                        >
                          {chapter.isCompleted ? (
                            <Check className="h-5 w-5 stroke-[2.5px] text-white transition-transform duration-300 group-hover/node:scale-110 sm:h-7 sm:w-7" />
                          ) : (
                            <Star className="h-5 w-5 fill-white text-white transition-transform duration-300 group-hover/node:scale-110 sm:h-7 sm:w-7" />
                          )}
                        </CircularProgress>
                      </Link>

                      <div
                        className={cn(
                          "mt-2 rounded-full border px-3 py-1 text-[10px] font-bold shadow-sm xl:hidden",
                          chapter.isCompleted
                            ? "border-[color-mix(in_srgb,var(--student-green)_20%,transparent)] bg-[color-mix(in_srgb,var(--student-green)_10%,transparent)] text-[var(--student-green)]"
                            : "border-[color-mix(in_srgb,var(--student-purple)_20%,transparent)] bg-[color-mix(in_srgb,var(--student-purple)_10%,transparent)] text-[var(--student-purple)]",
                        )}
                      >
                        {Math.round(chapter.completionPercent)}%
                      </div>

                      <Link
                        href={`/student/learn/learning/${chapter.firstTopicId}`}
                        className={cn(
                          "mt-2 flex min-h-[32px] w-[80px] items-center justify-center rounded-xl border px-2 py-1.5 text-center text-[10px] font-bold shadow-sm transition-all duration-200 line-clamp-2 sm:mt-4 sm:min-h-[40px] sm:w-[110px] sm:rounded-2xl sm:px-4 sm:py-2 sm:text-[11px] hover:shadow-md",
                          chapter.isCompleted
                            ? "border-[color-mix(in_srgb,var(--student-green)_20%,transparent)] text-[var(--student-green)] hover:bg-[color-mix(in_srgb,var(--student-green)_5%,transparent)]"
                            : chapter.isActive
                              ? "border-[color-mix(in_srgb,var(--student-purple)_20%,transparent)] text-[var(--student-purple)] hover:bg-[color-mix(in_srgb,var(--student-purple)_5%,transparent)]"
                              : "border-neutral-200 text-neutral-400 hover:bg-neutral-50",
                        )}
                      >
                        {chapter.order_no}. {chapter.title}
                      </Link>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    className="rounded-lg bg-[var(--student-purple-tooltip)] px-3 py-2 text-sm font-medium text-white"
                  >
                    <p>{Math.round(chapter.completionPercent)}% Completed</p>
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={handlePrevPage}
                  disabled={currentPage === 0}
                  className={cn(
                    "rounded-full p-2 transition-colors",
                    currentPage === 0
                      ? "cursor-not-allowed text-gray-300"
                      : "text-[var(--student-purple)] hover:bg-[color-mix(in_srgb,var(--student-purple)_10%,transparent)]",
                  )}
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <span className="text-sm font-medium text-gray-600">
                  {startIndex + 1} - {endIndex} of {totalChapters}
                </span>
                <button
                  type="button"
                  onClick={handleNextPage}
                  disabled={currentPage === totalPages - 1}
                  className={cn(
                    "rounded-full p-2 transition-colors",
                    currentPage === totalPages - 1
                      ? "cursor-not-allowed text-gray-300"
                      : "text-[var(--student-purple)] hover:bg-[color-mix(in_srgb,var(--student-purple)_10%,transparent)]",
                  )}
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>
        </TooltipProvider>
      </div>
    </Card>
  );
}
