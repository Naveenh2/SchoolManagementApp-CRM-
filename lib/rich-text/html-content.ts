import type { JSONContent } from "@tiptap/react";
import { stripHtml } from "@/lib/html-utils";

/**
 * Returns true if the HTML string has visible content:
 * - Plain text (after stripping HTML)
 * - Math nodes (inline-math or block-math via data-type attributes)
 */
export function hasHtmlContent(html: string): boolean {
  if (stripHtml(html)) return true;
  return /data-type="inline-math"|data-type="block-math"/.test(html);
}

/**
 * Returns true if a field value (either a legacy HTML string or a
 * Tiptap JSONContent object) contains visible content.
 */
export function hasContent(val: string | JSONContent | undefined | null): boolean {
  if (!val) return false;

  // Legacy HTML string path
  if (typeof val === "string") return hasHtmlContent(val);

  // JSONContent path — check for text nodes or math nodes recursively
  return hasJsonContent(val);
}

function hasJsonContent(node: JSONContent): boolean {
  // Text node with actual text
  if (node.type === "text" && typeof node.text === "string" && node.text.trim().length > 0) {
    return true;
  }
  // Math node (inline-math or block-math extensions store a latex attr)
  if (node.type === "inlineMath" || node.type === "blockMath") {
    return true;
  }
  // Recurse into children
  if (Array.isArray(node.content)) {
    return node.content.some(hasJsonContent);
  }
  return false;
}
