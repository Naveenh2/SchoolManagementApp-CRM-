import type { UserComment, UserHighlight } from "@/types/rich-text.types";

/**
 * Returns highlights that overlap with the given range [from, to).
 * Uses ProseMirror-style positions (0-based, end exclusive).
 */
export function getOverlappingHighlights(
  from: number,
  to: number,
  highlights: UserHighlight[],
): UserHighlight[] {
  return highlights.filter((h) => h.fromPos < to && h.toPos > from);
}

/**
 * Returns comments that overlap with the given range [from, to).
 * Uses ProseMirror-style positions (0-based, end exclusive).
 */
export function getOverlappingComments(
  from: number,
  to: number,
  comments: UserComment[],
): UserComment[] {
  return comments.filter((c) => c.fromPos < to && c.toPos > from);
}
