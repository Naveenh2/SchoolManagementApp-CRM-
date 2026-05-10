"use client";
import { useState, useEffect } from "react";
import { Flashcard } from "@prisma/client";
import { FlashcardList } from "@/components/flashcard/list/FlashcardList";
import { deleteFlashcardAction } from "@/features/flashcard/action/manage.action";

interface FlashcardListClientProps {
  initialCards: Flashcard[];
}

export function FlashcardListClient({ initialCards }: FlashcardListClientProps) {
  const [cards, setCards] = useState<Flashcard[]>(initialCards);

  useEffect(() => {
    setCards(initialCards);
  }, [initialCards]);

  const handleEdit = (updatedCard: Flashcard) => {
    setCards((prev) => prev.map((c) => (c.id === updatedCard.id ? updatedCard : c)));
  };

  const handleDelete = async (cardId: number) => {
    const res = await deleteFlashcardAction(cardId);
    if (res.success) {
      setCards((prev) => prev.filter((c) => c.id !== cardId));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-stone-800">Your Flashcards</h2>
        <span className="text-xs font-bold text-stone-800 bg-stone-100 px-2 py-0.5 rounded-full">
          {cards.length} Cards
        </span>
      </div>

      <FlashcardList
        cards={cards}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </div>
  );
}
