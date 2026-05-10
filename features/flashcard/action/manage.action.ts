"use server";

import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";

import { type JSONContent } from "@tiptap/react";

export type QuestionContent = JSONContent;

export type AnswerContent = {
  correct: JSONContent;
  explanation?: JSONContent;
};

/**
 * Updates an existing flashcard.
 */
export async function updateFlashcardAction(
  id: number,
  data: {
    question: QuestionContent;
    answer: AnswerContent;
  },
) {
  try {
    const user = await getAuthUser();

    if (!user) {
      return {
        success: false,
        message: "Authentication failed",
        error: "User not found",
      };
    }

    const updatedFlashcard = await prisma.flashcard.update({
      where: { id },
      data: {
        question: data.question,
        answer: data.answer,
      },
    });

    return {
      success: true,
      message: "Flashcard updated successfully",
      data: updatedFlashcard,
    };
  } catch (error) {
    logger.error(`Error in updateFlashcardAction: ${error}`);
    return {
      success: false,
      message: "Failed to update flashcard",
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

/**
 * Deletes a flashcard.
 */
export async function deleteFlashcardAction(flashcardId: number) {
  try {
    if (!flashcardId) {
      throw new Error("Flashcard ID is required");
    }

    await prisma.flashcard.delete({
      where: {
        id: flashcardId,
      },
    });

    return { success: true };
  } catch (error) {
    logger.error(`Error in deleteFlashcardAction: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete flashcard",
    };
  }
}

/**
 * Fetches flashcards for a specific topic.
 */
export async function getFlashcardsAction(topicId: number) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return { success: false, error: "Authentication failed" };
    }

    const flashcards = await prisma.flashcard.findMany({
      where: {
        topic_id: topicId,
        student_id: user.userId,
        scope: {
          in: ["ai", "personal"],
        },
      },
      orderBy: {
        create_at: "desc",
      },
    });

    return { success: true, data: flashcards };
  } catch (error) {
    logger.error(`Error in getFlashcardsAction: ${error}`);
    return { success: false, error: "Failed to fetch flashcards" };
  }
}

