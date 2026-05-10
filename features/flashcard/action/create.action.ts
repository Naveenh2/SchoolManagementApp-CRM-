"use server";

import { FlashcardScope } from "@prisma/client";
import { getAuthUser } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

import { type JSONContent } from "@tiptap/react";
import { isDocEmpty } from "@/schemas/question.schema";

export interface SaveFlashcardsInput {
    question: JSONContent;
    answerCorrect: JSONContent;
    answerExplanation: JSONContent;
    scope: FlashcardScope;
}

/**
 * Bulk saves flashcards to the database.
 * If topicId is not provided, it falls back to a default topic.
 */
export async function saveFlashcardsAction(cards: SaveFlashcardsInput[], topicId: number) {
    try {
        const user = await getAuthUser();

        if (!user) {
            return { success: false, error: "Authentication failed. User session not found." };
        }

        if (!cards || cards.length === 0) {
            return { success: false, error: "No flashcards provided to save." };
        }

        const emptyCards = cards.filter(
            (c) => isDocEmpty(c.question) || isDocEmpty(c.answerCorrect),
        );
        if (emptyCards.length > 0) {
            return {
                success: false,
                error: `${emptyCards.length} card(s) have an empty question or answer. Please fill them in before saving.`,
            };
        }

        const data = cards.map(c => ({
            topic_id: topicId,
            question: c.question,
            answer: { correct: c.answerCorrect, explanation: c.answerExplanation },
            student_id: user.userId,
            scope: c.scope,
        }));

        await prisma.flashcard.createMany({
            data
        });

        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Failed to save flashcards.";
        logger.error(error, "Error in saveFlashcardsAction:");
        return { success: false, error: errorMessage };
    }
}
