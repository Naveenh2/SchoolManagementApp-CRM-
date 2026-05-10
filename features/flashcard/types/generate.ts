import { FlashcardScope } from "@prisma/client";
import { type JSONContent } from "@tiptap/react";

export interface AIGeneratedCard {
    id: number;
    question: JSONContent;
    answerCorrect: JSONContent;
    answerExplanation: JSONContent;
    scope: FlashcardScope;
}

export interface GenerationConfig {
    topicId: string,
    title: string;
    topic: string;
    difficulty: string;
    instructions: string;
}
