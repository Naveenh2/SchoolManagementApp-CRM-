import type { JSONContent } from "@tiptap/react";

/**
 * Extracts plain text from TipTap JSON content between ProseMirror positions [fromPos, toPos).
 * Uses the same position system as applyHighlightsToJson: stored positions are ProseMirror
 * (1 less than our traversal). We add 1 when matching.
 */
export function extractTextFromPositions(
  content: JSONContent | null | undefined,
  fromPos: number,
  toPos: number,
): string {
  if (!content || !content.content) return "";

  // Stored positions are ProseMirror; our traversal is +1
  const from = fromPos + 1;
  const to = toPos + 1;

  let result = "";
  let pos = 0;

  function traverse(node: JSONContent): void {
    if (!node) return;

    if (node.type === "text" && typeof node.text === "string") {
      const nodeFrom = pos;
      const nodeTo = pos + node.text.length;
      pos = nodeTo;

      const overlapStart = Math.max(nodeFrom, from);
      const overlapEnd = Math.min(nodeTo, to);
      if (overlapStart < overlapEnd) {
        const startIdx = overlapStart - nodeFrom;
        const endIdx = overlapEnd - nodeFrom;
        result += node.text.slice(startIdx, endIdx);
      }
      return;
    }

    if (node.content && Array.isArray(node.content)) {
      pos += 1;
      for (const child of node.content) {
        traverse(child as JSONContent);
      }
      // Doc node has no closing token; other block nodes add 1 for close
      if (node.type !== "doc") {
        pos += 1;
      }
      return;
    }

    // Leaf or empty node
    pos += 1;
    if (node.content && Array.isArray(node.content)) {
      for (const child of node.content as JSONContent[]) {
        traverse(child as JSONContent);
      }
      pos += 1;
    } else {
      pos += 1;
    }
  }

  traverse(content);
  return result.trim();
}
