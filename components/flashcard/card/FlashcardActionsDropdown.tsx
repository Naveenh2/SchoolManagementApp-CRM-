"use client";

import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { MoreVertical, Pencil, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FlashcardEdit } from "./FlashcardEdit";
import { Flashcard } from "@prisma/client";

interface FlashcardActionsDropdownProps {
  card: Flashcard;
  onEdit: (updatedCard: Flashcard) => void;
  onDelete: (cardId: number) => void;
  disabled?: boolean;
}

export function FlashcardActionsDropdown({
  card,
  onEdit,
  onDelete,
  disabled,
}: FlashcardActionsDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleEditComplete = (updatedCard: Flashcard) => {
    onEdit(updatedCard);
    setIsOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            disabled={disabled}
            className="h-8 w-8 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 rounded-full transition-all disabled:cursor-not-allowed"
          >
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DialogTrigger asChild>
            <DropdownMenuItem className="gap-2 cursor-pointer focus:bg-blue-50 focus:text-blue-600 transition-colors">
              <Pencil className="h-4 w-4" />
              Edit
            </DropdownMenuItem>
          </DialogTrigger>
          <DropdownMenuItem
            className="gap-2 cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50 transition-colors"
            onClick={() => onDelete(card.id)}
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DialogContent className="max-w-2xl w-[95vw] max-h-[90vh] p-0 overflow-y-auto bg-white">
        <DialogHeader className="px-6 py-4 border-b bg-white sticky top-0 z-10 shadow-sm">
          <DialogTitle>Edit Flashcard</DialogTitle>
          <DialogDescription className="sr-only">
            Edit the question, answer, and explanation of your flashcard.
          </DialogDescription>
        </DialogHeader>
        <div className="p-4 sm:p-6">
          <FlashcardEdit
            currentCard={card}
            onCancel={() => setIsOpen(false)}
            onEdit={handleEditComplete}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
