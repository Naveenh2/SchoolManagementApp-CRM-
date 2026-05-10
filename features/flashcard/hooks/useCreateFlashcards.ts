"use client";

import { useState } from "react";
import { type JSONContent } from "@tiptap/react";
import { FlashcardScope } from "@prisma/client";
import { saveFlashcardsAction } from "@/features/flashcard/action/create.action";
import { logger } from "@/lib/logger";
import { CreateFlashCard } from "../types/create";
import { isDocEmpty } from "@/schemas/question.schema";

function textToJsonContent(text: string): JSONContent {
    return {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text }] }],
    };
}

export interface UseCreateFlashcardsProps {
    overrideTopicId?: number;
    onSuccess?: () => void;
}

export function useCreateFlashcards({ overrideTopicId, onSuccess }: UseCreateFlashcardsProps = {}) {
    if (overrideTopicId === undefined) {
        throw new Error("overrideTopicId is required for useCreateFlashcards.");
    }
    const topicId = overrideTopicId;

    const [cards, setCards] = useState<CreateFlashCard[]>([
        { id: 1, question: { type: 'doc', content: [] }, answer: { type: 'doc', content: [] }, scope: FlashcardScope.personal },
    ]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const addCard = () => {
        const newId = cards.length > 0 ? Math.max(...cards.map(c => c.id)) + 1 : 1;
        setCards(prev => [...prev, { id: newId, question: { type: 'doc', content: [] }, answer: { type: 'doc', content: [] }, scope: FlashcardScope.personal }]);
    };

    const removeCard = (id: number) => {
        if (cards.length > 1) {
            setCards(prev => prev.filter(card => card.id !== id));
        }
    };

    const updateCard = (id: number, field: keyof CreateFlashCard, value: JSONContent) => {
        setCards(prev => prev.map(card =>
            card.id === id ? { ...card, [field]: value } : card
        ));
    };

    /**
     * Fills the first card's question if it's still empty, otherwise appends a new card.
     * This lets a student keep selecting text and adding questions without losing work.
     */
    const appendCardWithQuestion = (text: string) => {
        const q = textToJsonContent(text);
        setCards(prev => {
            const onlyCardIsEmpty =
                prev.length === 1 && isDocEmpty(prev[0].question) && isDocEmpty(prev[0].answer);
            if (onlyCardIsEmpty) {
                return [{ ...prev[0], question: q }];
            }
            const newId = Math.max(...prev.map(c => c.id)) + 1;
            return [...prev, { id: newId, question: q, answer: { type: "doc", content: [] }, scope: FlashcardScope.personal }];
        });
    };

    const handleFinishManual = async () => {
        if (isSubmitting) return;

        if (!topicId || Number.isNaN(topicId)) {
            logger.error({ topicId }, "Missing or invalid topicId, skipping saveFlashcardsAction");
            return;
        }

        // Client-side empty validation
        const emptyCount = cards.filter(
            (c) => isDocEmpty(c.question) || isDocEmpty(c.answer),
        ).length;
        if (emptyCount > 0) {
            setError(`${emptyCount} card(s) have an empty question or answer. Please fill them in before saving.`);
            return;
        }

        setError(null);
        setIsSubmitting(true);
        try {
            const result = await saveFlashcardsAction(cards.map(c => ({
                question: c.question,
                answerCorrect: c.answer,
                answerExplanation: c?.explanation || { type: "doc", content: [] },
                scope: c.scope
            })), topicId);

            if (result.success) {
                onSuccess?.();
            } else {
                setError(result.error ?? "Failed to save flashcards.");
                logger.error({ error: result.error }, "Failed to save flashcards");
            }
        } catch (err) {
            setError("An unexpected error occurred. Please try again.");
            logger.error(err);
        } finally {
            setIsSubmitting(false);
        }
    };

    return {
        cards,
        isSubmitting,
        error,
        addCard,
        removeCard,
        updateCard,
        appendCardWithQuestion,
        handleFinishManual,
    };
}
