"use client";

import { Flashcard } from "@prisma/client";
import { BookOpen } from "lucide-react";
import { FlashcardActionsDropdown } from "../card/FlashcardActionsDropdown";
import { extractPlainText } from "@/features/flashcard/utils/tiptap";
import { JSONContent } from "@tiptap/core";
import { cn } from "@/lib/utils";

interface FlashcardListItemProps {
  card: Flashcard;
  onEdit: (updatedCard: Flashcard) => void;
  onDelete: (cardId: number) => void;
  deckName?: string;
  className?: string;
}

export function FlashcardListItem({
  card,
  onEdit,
  onDelete,
  deckName,
  className,
}: FlashcardListItemProps) {
  const questionText = extractPlainText(card.question as unknown as JSONContent) || "Untitled Question";

  return (
    <div
      className={cn(
        "flex items-center gap-3 p-3 bg-white rounded-2xl border border-stone-200 shadow-sm hover:shadow-md transition-all active:scale-[0.99] group",
        className
      )}
    >
      {/* Icon box */}
      <div className="w-8 h-8 shrink-0 rounded-lg bg-stone-100 flex items-center justify-center transition-colors group-hover:bg-violet-50">
        <BookOpen className="w-4 h-4 text-stone-400 transition-colors group-hover:text-violet-500" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 py-0.5">
        <p className="text-xs font-semibold text-stone-800 line-clamp-2 leading-snug">
          {questionText}
        </p>
        
        {/* Chips / Tags placeholder */}
        <div className="flex gap-1.5 mt-2 flex-wrap">
          {deckName && (
            <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-md bg-stone-100 text-stone-500 font-bold border border-stone-200/50">
              {deckName}
            </span>
          )}
          {/* Example tag from spec */}
          <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-md bg-violet-50 text-violet-600 font-bold border border-violet-100">
            Flashcard
          </span>
        </div>
      </div>

      {/* Dropdown Action */}
      <div className="shrink-0">
        <FlashcardActionsDropdown
          card={card}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </div>
    </div>
  );
}
