import { JSONContent } from "@tiptap/core";

/**
 * Extracts plain text from TipTap JSON content.
 */
export const extractPlainText = (content: JSONContent | string | null | undefined): string => {
  if (!content) return "";
  if (typeof content === "string") {
    // Check if it's a stringified JSON
    if (content.trim().startsWith("{")) {
      try {
        const parsed = JSON.parse(content);
        return extractPlainText(parsed);
      } catch {
        return content;
      }
    }
    return content;
  }

  const extract = (node: JSONContent): string => {
    if (node.type === "text") return node.text ?? "";
    if (node.content) return node.content.map(extract).join(" ");
    return "";
  };

  return extract(content).trim();
};
