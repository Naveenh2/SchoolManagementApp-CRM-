import type { JSONContent } from "@tiptap/react";

/**
 * Converts a Tiptap JSONContent object to a plain HTML string, or
 * returns the value as-is if it's already a string (legacy HTML path).
 *
 * Only handles the subset of nodes that MCQ/TrueOrFalse fields produce:
 * - paragraph, text, hard_break
 * - inlineMath, blockMath (from @tiptap/extension-mathematics)
 * - marks: bold, italic, code
 */
export function jsonContentToHtml(
  val: string | JSONContent | undefined | null,
): string {
  if (!val) return "";
  if (typeof val === "string") return val; // Legacy HTML – pass through

  return nodeToHtml(val);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function nodeToHtml(node: JSONContent): string {
  const children = (node.content ?? []).map(nodeToHtml).join("");

  switch (node.type) {
    case "doc":
      return children;

    case "paragraph":
      return children ? `<p>${children}</p>` : "<p></p>";

    case "text": {
      let out = escapeHtml(node.text ?? "");
      const marks = node.marks ?? [];
      for (const mark of marks) {
        if (mark.type === "bold") out = `<strong>${out}</strong>`;
        else if (mark.type === "italic") out = `<em>${out}</em>`;
        else if (mark.type === "code") out = `<code>${out}</code>`;
      }
      return out;
    }

    case "hardBreak":
      return "<br>";

    case "inlineMath": {
      const latex = (node.attrs?.latex as string) ?? "";
      return `<span data-type="inline-math" data-latex="${escapeHtml(latex)}"></span>`;
    }

    case "blockMath": {
      const latex = (node.attrs?.latex as string) ?? "";
      return `<span data-type="block-math" data-latex="${escapeHtml(latex)}"></span>`;
    }

    case "bulletList":
      return `<ul>${children}</ul>`;

    case "orderedList":
      return `<ol>${children}</ol>`;

    case "listItem":
      return `<li>${children}</li>`;

    default:
      // Fallback: just render children so we never lose content
      return children;
  }
}
