"use client";

import { useState } from "react";

import { HeartIcon, Edit /*, Trash2 */ } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardFooter, CardTitle } from "@/components/ui/card";

import { cn } from "@/lib/utils";
import Image from "next/image";
import type { ClassSubjectWithContent } from "@/lib/contentMetadata/data";
import { BookFallbackImage } from "@/components/book/BookFallbackImage";

type Book = ClassSubjectWithContent["books"][number];

type BookCardProps = {
  book: Book;
  onClick?: () => void;
  onEdit?: (book: Book) => void;
};

const BookCard = ({ book, onClick, onEdit }: BookCardProps) => {
  const [liked, setLiked] = useState<boolean>(false);
  const [imageError, setImageError] = useState(false);
  const allTopics = book.chapters.flatMap((ch) => ch.topics);
  const showImage = book.thumbnail_url && !imageError;

  return (
    <Card
      className="group relative flex flex-col cursor-pointer rounded-[20px] border border-solid border-b-4 border-gray-400 shadow-sm transition-all hover:shadow-xl bg-white overflow-hidden !py-0"
      style={{ width: 221, height: 255 }}
      onClick={onClick}
    >
      {/* ── TOP 75% – Image / Fallback area ── */}
      <div
        className={cn(
          "relative overflow-hidden shrink-0",
          showImage
            ? "bg-black"
            : "flex flex-col items-center justify-center bg-slate-100",
        )}
        style={{ height: "75%" }}
      >
        {showImage ? (
          <>
            <Image
              src={book.thumbnail_url || ""}
              alt={book.title || ""}
              fill
              className="object-cover w-full h-full transition-transform duration-500"
              sizes="221px"
              onError={() => setImageError(true)}
            />

            {/* Gradient so title stays readable */}
            <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

            <CardTitle className="absolute bottom-0 left-0 right-0 px-3 pb-3 text-sm font-semibold text-white drop-shadow-md z-10 leading-tight line-clamp-3">
              {book.title}
            </CardTitle>
          </>
        ) : (
          <BookFallbackImage title={book.title} />
        )}

        {/* ── Like button – top-right ── */}
        <Button
          size="icon"
          variant="ghost"
          onClick={(e) => {
            e.stopPropagation();
            setLiked(!liked);
          }}
          className="absolute top-2 right-2 size-7 rounded-full bg-black/20 backdrop-blur-sm hover:bg-black/40 z-20"
        >
          <HeartIcon
            className={cn(
              "size-3.5",
              liked
                ? "fill-rose-500 stroke-rose-500"
                : "fill-white/80 stroke-white/80",
            )}
          />
          <span className="sr-only">Like</span>
        </Button>

        {/* ── Edit / Delete buttons – top-left, visible on hover ── */}
        <div className="absolute top-2 left-2 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20">
          {onEdit && (
            <Button
              size="icon"
              variant="secondary"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(book);
              }}
              className="size-7 rounded-full bg-white/90 hover:bg-white shadow-md border border-gray-100"
              title="Edit textbook"
            >
              <Edit className="size-3.5 text-gray-700" />
              <span className="sr-only">Edit textbook</span>
            </Button>
          )}
        </div>
      </div>

      {/* ── BOTTOM 25% – Stats footer ── */}
      <CardFooter
        className="flex items-center gap-0 p-0 bg-white border-t border-slate-100 pb-5"
        style={{ height: "25%" }}          // ~71 px
      >
        {/* Chapters */}
        <div className="flex flex-1 flex-col items-center justify-center h-full gap-0.5">
          <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">
            Chapters
          </span>
          <span className="text-2xl font-bold text-slate-700 leading-none">
            {book.chapters.length}
          </span>
        </div>

        {/* Divider */}
        <div className="h-8 w-px bg-slate-200" />

        {/* Topics */}
        <div className="flex flex-1 flex-col items-center justify-center h-full gap-0.5">
          <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">
            Topics
          </span>
          <span className="text-2xl font-bold text-slate-700 leading-none">
            {allTopics.length}
          </span>
        </div>
      </CardFooter>
    </Card>
  );
};

export default BookCard;
