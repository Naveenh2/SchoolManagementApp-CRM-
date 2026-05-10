import { FlashcardScope } from "@prisma/client";
import { type JSONContent } from "@tiptap/react";

export interface CreateFlashCard {
    id: number;
    question: JSONContent;
    answer: JSONContent;
    explanation?: JSONContent;
    scope: FlashcardScope;
}