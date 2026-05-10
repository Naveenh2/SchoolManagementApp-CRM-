"use server";

import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { isPlatformContentAdminRole } from "@/lib/auth/roles";
import { FlashcardScope } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { InputJsonValue } from "@prisma/client/runtime/client";

async function ensurePlatformContentAdmin() {
  const user = await getAuthUser();
  if (!user || !isPlatformContentAdminRole(user.role)) {
    throw new Error("Unauthorized: Only platform content admins can perform this action.");
  }
  return user;
}

/**
 * Server-side check: returns true if a parsed TipTap JSONContent doc has no real content.
 * Matches the client-side `isEmptyDoc` logic in types.ts.
 * 
 * Counts as non-empty:
 * - Any `text` node with actual characters
 * - Any `inlineMath` / `blockMath` / `math` node with a non-empty `latex` attribute
 */
function isEmptyTipTapDoc(jsonString: string): boolean {
  try {
    const doc = JSON.parse(jsonString);
    if (!doc || doc.type !== "doc" || !Array.isArray(doc.content)) return true;

    type TipTapNode = { type?: string; text?: string; attrs?: Record<string, unknown>; content?: TipTapNode[] };

    function hasContent(node: TipTapNode): boolean {
      // Plain text with real characters
      if (node.type === "text" && typeof node.text === "string" && node.text.trim().length > 0) return true;
      // LaTeX math nodes (inlineMath, blockMath, math from @aarkue/tiptap-math-extension)
      if (
        (node.type === "inlineMath" || node.type === "blockMath" || node.type === "math") &&
        typeof node.attrs?.latex === "string" &&
        (node.attrs.latex as string).trim().length > 0
      ) return true;
      if (Array.isArray(node.content)) return node.content.some(hasContent);
      return false;
    }

    return !doc.content.some(hasContent);
  } catch {
    return true; // treat parse errors as empty/invalid
  }
}

/**
 * Creates a new global flashcard for a specific topic.
 */
export async function createAdminFlashcard(
  topicId: number,
  data: {
    question: string;
    answer: string;
  },
) {
  try {
    await ensurePlatformContentAdmin();

    if (!topicId) {
      throw new Error("Topic ID is required");
    }

    // Server-side validation: reject empty/null docs
    if (isEmptyTipTapDoc(data.question)) {
      return { success: false, error: "Question (Front) cannot be empty." };
    }
    // Answer is a JSON object { correct: ..., explanation?: ... }
    const parsedAnswer = JSON.parse(data.answer) as { correct?: unknown };
    if (!parsedAnswer?.correct || isEmptyTipTapDoc(JSON.stringify(parsedAnswer.correct))) {
      return { success: false, error: "Answer (Back) cannot be empty." };
    }

    logger.info({ topicId }, "Creating admin flashcard");
    const newFlashcard = await prisma.flashcard.create({
      data: {
        topic_id: topicId,
        student_id: null, // Global scope means no specific student owner
        scope: FlashcardScope.global,
        question: JSON.parse(data.question) as InputJsonValue,
        answer: parsedAnswer as InputJsonValue,
      },
    });

    revalidatePath("/mcq/create");

    return {
      success: true,
      data: newFlashcard,
    };
  } catch (error) {
    logger.error({ error }, "Error creating admin flashcard");
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create flashcard",
    };
  }
}

/**
 * Updates an existing global flashcard.
 */
export async function updateAdminFlashcard(
  id: number,
  data: {
    question: string;
    answer: string;
  },
) {
  try {
    await ensurePlatformContentAdmin();

    // Server-side validation: reject empty/null docs
    if (isEmptyTipTapDoc(data.question)) {
      return { success: false, error: "Question (Front) cannot be empty." };
    }
    const parsedAnswer = JSON.parse(data.answer) as { correct?: unknown };
    if (!parsedAnswer?.correct || isEmptyTipTapDoc(JSON.stringify(parsedAnswer.correct))) {
      return { success: false, error: "Answer (Back) cannot be empty." };
    }

    logger.info({ id }, "Updating admin flashcard");

    const updatedFlashcard = await prisma.flashcard.update({
      where: { id },
      data: {
        question: JSON.parse(data.question) as InputJsonValue,
        answer: parsedAnswer as InputJsonValue,
      },
    });

    // Reset student progress — card content has changed so prior review state is stale
    await prisma.studentFlashcardState.deleteMany({ where: { flashcard_id: id } });

    revalidatePath("/mcq/create");

    return {
      success: true,
      data: updatedFlashcard,
    };
  } catch (error) {
    logger.error({ error }, "Error updating admin flashcard");
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update flashcard",
    };
  }
}

/**
 * Deletes a global flashcard.
 */
export async function deleteAdminFlashcard(id: number) {
  try {
    await ensurePlatformContentAdmin();

    await prisma.flashcard.delete({
      where: { id },
    });

    revalidatePath("/mcq/create");

    return { success: true };
  } catch (error) {
    logger.error({ error }, "Error deleting admin flashcard");
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete flashcard",
    };
  }
}

/**
 * Fetches all global flashcards for a specific topic.
 */
export async function getAdminFlashcardsByTopicId(topicId: number) {
  try {
    await ensurePlatformContentAdmin();

    if (!topicId) {
      throw new Error("Topic ID is required");
    }

    const flashcards = await prisma.flashcard.findMany({
      where: {
        topic_id: topicId,
        student_id: null,
        scope: FlashcardScope.global,
      },
      orderBy: {
        create_at: "desc",
      },
    });

    return { success: true, data: flashcards };
  } catch (error) {
    logger.error({ error }, "Error fetching admin flashcards");
    return { success: false, error: "Failed to fetch flashcards" };
  }
}
