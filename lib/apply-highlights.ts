import type { JSONContent } from "@tiptap/react";
import type { UserComment, UserHighlight } from "@/types/rich-text.types";
import {
  getOverlappingComments,
  getOverlappingHighlights,
} from "@/lib/rich-text/highlight-utils";

type Segment = {
  len: number;
  mark: "highlight" | "comment" | null;
  color?: string;
};

/**
 * Merges user highlights and comments into base Tiptap JSON content.
 * Base content is shared; annotations are stored per user and applied at render time.
 * Comment ranges get background + underline; highlight ranges get background only.
 *
 * Uses ProseMirror positions: from_pos and to_pos are character offsets from doc start.
 * Ranges are [from_pos, to_pos) (start inclusive, end exclusive).
 */
export function applyHighlightsToJson(
  content: JSONContent,
  highlights: UserHighlight[],
  comments: UserComment[] = [],
): JSONContent {
  if (!highlights.length && !comments.length) return content;

  const sortedHighlights = [...highlights].sort((a, b) => a.fromPos - b.fromPos);
  const sortedComments = [...comments].sort((a, b) => a.fromPos - b.fromPos);
  let pos = 0;

  function processNode(node: JSONContent): {
    nodes: JSONContent[];
    size: number;
  } {
    if (!node) return { nodes: [], size: 0 };

    if (node.type === "text" && typeof node.text === "string") {
      const from = pos;
      const to = pos + node.text.length;
      pos = to;

      // ProseMirror positions are 1 less than our traversal (we count block open tokens).
      const segments = getAnnotationSegments(
        from - 1,
        to - 1,
        sortedHighlights,
        sortedComments,
      );
      if (segments.length === 1 && !segments[0].mark) {
        return { nodes: [{ ...node }], size: node.text.length };
      }

      const newNodes: JSONContent[] = [];
      let idx = 0;
      for (const seg of segments) {
        const text = node.text.slice(idx, idx + seg.len);
        if (seg.mark === "comment") {
          newNodes.push({
            type: "text",
            text,
            marks: [{ type: "comment" }],
          });
        } else if (seg.mark === "highlight") {
          newNodes.push({
            type: "text",
            text,
            marks: [{ type: "highlight" }],
          });
        } else {
          newNodes.push({ type: "text", text });
        }
        idx += seg.len;
      }

      return { nodes: newNodes, size: node.text.length };
    }

    if (node.content && Array.isArray(node.content)) {
      const startPos = pos;
      pos += 1;
      const newContent: JSONContent[] = [];
      for (const child of node.content) {
        const { nodes: childNodes } = processNode(child as JSONContent);
        newContent.push(...childNodes);
      }
      if (node.type !== "doc") {
        pos += 1;
      }

      return {
        nodes: [{ ...node, content: newContent }],
        size: pos - startPos,
      };
    }

    const startPos = pos;
    pos += 1;
    if (node.content && Array.isArray(node.content)) {
      const newContent: JSONContent[] = [];
      for (const child of node.content as JSONContent[]) {
        const { nodes: childNodes } = processNode(child as JSONContent);
        newContent.push(...childNodes);
      }
      pos += 1;
      return {
        nodes: [{ ...node, content: newContent }],
        size: pos - startPos,
      };
    }
    pos += 1;
    return { nodes: [{ ...node }], size: 2 };
  }

  const { nodes } = processNode(content);
  return nodes[0] ?? content;
}

/**
 * Splits [from, to) into segments. Each segment gets 'comment' (bg+underline),
 * 'highlight' (bg only), or null. Comment takes precedence over highlight.
 */
function getAnnotationSegments(
  from: number,
  to: number,
  highlights: UserHighlight[],
  comments: UserComment[],
): Segment[] {
  const overlappingHighlights = getOverlappingHighlights(from, to, highlights);
  const overlappingComments = getOverlappingComments(from, to, comments);

  if (overlappingHighlights.length === 0 && overlappingComments.length === 0) {
    return [{ len: to - from, mark: null }];
  }

  const points: number[] = [from, to];
  for (const h of overlappingHighlights) {
    if (h.fromPos > from && h.fromPos < to) points.push(h.fromPos);
    if (h.toPos > from && h.toPos < to) points.push(h.toPos);
  }
  for (const c of overlappingComments) {
    if (c.fromPos > from && c.fromPos < to) points.push(c.fromPos);
    if (c.toPos > from && c.toPos < to) points.push(c.toPos);
  }
  points.sort((a, b) => a - b);

  const segments: Segment[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const segFrom = points[i];
    const segTo = points[i + 1];
    const len = segTo - segFrom;
    if (len <= 0) continue;

    const commentCovering = overlappingComments.find(
      (c) => c.fromPos <= segFrom && c.toPos >= segTo,
    );
    const highlightCovering = overlappingHighlights.find(
      (h) => h.fromPos <= segFrom && h.toPos >= segTo,
    );

    const mark: Segment["mark"] = commentCovering
      ? "comment"
      : highlightCovering
        ? "highlight"
        : null;

    segments.push({
      len,
      mark,
      color: highlightCovering?.color,
    });
  }
  return segments;
}
