"use client";

import { Flashcard } from "@prisma/client";
import { FlashcardListItem } from "./FlashcardListItem";
import { cn } from "@/lib/utils";

interface FlashcardListProps {
  cards: Flashcard[];
  onEdit: (updatedCard: Flashcard) => void;
  onDelete: (cardId: number) => void;
  deckName?: string;
  className?: string;
}

export function FlashcardList({
  cards,
  onEdit,
  onDelete,
  deckName,
  className,
}: FlashcardListProps) {
  if (!cards || cards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-stone-200 rounded-2xl bg-stone-50/50">
        <p className="text-stone-400 text-sm font-medium italic">No flashcards found</p>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {cards.map((card) => (
        <FlashcardListItem
          key={card.id}
          card={card}
          onEdit={onEdit}
          onDelete={onDelete}
          deckName={deckName}
        />
      ))}
    </div>
  );
}
