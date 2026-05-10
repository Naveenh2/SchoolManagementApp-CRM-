import { JSONContent } from "@tiptap/react";
import { Flashcard } from "@prisma/client";

export const EMPTY_DOC: JSONContent = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export interface FlashcardDraft {
  question: JSONContent;
  answer: JSONContent;
  explanation: JSONContent | null;
}

export type FlashcardEditingField = "question" | "answer" | "explanation" | null;

/**
 * Returns true if the JSONContent doc is effectively empty (no text content).
 * Used to normalize empty TipTap editor state to null before saving.
 * 
 * Counts as non-empty:
 * - Any `text` node with actual characters
 * - Any `inlineMath` or `blockMath` / `math` node with a non-empty `latex` attribute
 *   (e.g. { type: "inlineMath", attrs: { latex: "E=mc^2" } })
 */
export function isEmptyDoc(content: JSONContent | null | undefined): boolean {
  if (!content) return true;
  if (content.type !== "doc") return false;
  if (!content.content || content.content.length === 0) return true;

  // Walk through all nodes and check for any meaningful content
  function hasContent(node: JSONContent): boolean {
    // Plain text node with non-whitespace characters
    if (node.type === "text" && node.text && node.text.trim().length > 0) return true;
    // LaTeX math nodes — inlineMath, blockMath, math (from @aarkue/tiptap-math-extension)
    if (
      (node.type === "inlineMath" || node.type === "blockMath" || node.type === "math") &&
      typeof node.attrs?.latex === "string" &&
      node.attrs.latex.trim().length > 0
    ) return true;
    if (node.content) return node.content.some(hasContent);
    return false;
  }

  return !content.content.some(hasContent);
}

/**
 * Normalize explanation: if the doc is empty, return null.
 * Use this before persisting to the database.
 */
export function normalizeExplanation(
  explanation: JSONContent | string | null | undefined,
): JSONContent | null {
  if (!explanation) return null;
  if (typeof explanation === "string") return explanation.trim().length > 0 ? (explanation as unknown as JSONContent) : null;
  return isEmptyDoc(explanation) ? null : explanation;
}

export const buildDefaultFlashcardDraft = (): FlashcardDraft => ({
  question: EMPTY_DOC,
  answer: EMPTY_DOC,
  explanation: null,
});

export const flashcardToDraft = (flashcard: Flashcard): FlashcardDraft => {
  const answerObj = flashcard.answer as { correct?: JSONContent; explanation?: JSONContent };
  const explanation = answerObj?.explanation ?? null;
  return {
    question: (flashcard.question as JSONContent) ?? EMPTY_DOC,
    answer: answerObj?.correct ?? EMPTY_DOC,
    // Normalize on load: treat empty doc from DB as null
    explanation: isEmptyDoc(explanation) ? null : explanation,
  };
};

export const searchFlashcards = (flashcards: Flashcard[], query: string): Flashcard[] => {
  const lowerQuery = query.toLowerCase();
  return flashcards.filter((f) => {
    // Basic text search on the JSON stringified content
    const questionStr = JSON.stringify(f.question).toLowerCase();
    const answerStr = JSON.stringify(f.answer).toLowerCase();
    return questionStr.includes(lowerQuery) || answerStr.includes(lowerQuery);
  });
};
