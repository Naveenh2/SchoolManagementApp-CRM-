/**
 * Simple utility to convert Tiptap JSON content to plain text.
 * This is used for indexing content in the AI vector store.
 */

interface TiptapNode {
  type?: string;
  text?: string;
  attrs?: {
    latex?: string;
  };
  content?: TiptapNode[];
  [key: string]: unknown;
}

/**
 * @deprecated Use extractTextWithLatex instead of tiptapToPlainText
 */
export function tiptapToPlainText(jsonContent: TiptapNode | null | undefined): string {
  if (!jsonContent || !jsonContent.content) {
    return "";
  }

  let text = "";

  function traverse(node: TiptapNode) {
    if (node.type === "text" && node.text) {
      text += node.text;
    }

    if (node.content && Array.isArray(node.content)) {
      node.content.forEach(traverse);
    }

    // Add newlines for block elements
    if (node.type && ["paragraph", "heading", "blockquote", "bulletList", "orderedList", "listItem"].includes(node.type)) {
      text += "\n";
    }
  }

  traverse(jsonContent);
  return text.trim();
}

/**
 * Extracts text from Tiptap JSON content, preserving LaTeX math.
 * Skips MCQ, MatchTheFollowing, and FillBlank nodes.
 */
export function extractTextWithLatex(doc: TiptapNode | null | undefined): string {
  if (!doc || typeof doc !== "object") return "";
 
  const node = doc;
 
  // SKIP COMPLETELY
  if (
    node.type === "mcq" ||
    node.type === "matchTheFollowing" ||
    node.type === "fillBlank"   
  ) {
    return "";
  }
 
  // TEXT
  if (node.type === "text" && typeof node.text === "string") {
    return node.text;
  }
 
  // MATH (spacing for inlineMath and new line for block math)
  if (node.type === "inlineMath" && node.attrs?.latex) {
    return ` ${node.attrs?.latex} `;
  }
  if (node.type === "blockMath" && node.attrs?.latex) {
    return `\n${node.attrs?.latex}\n`;
  }
 
  // HARD BREAK
  if (node.type === "hardBreak") {
    return "\n";
  }
 
  // IMAGE (skip or placeholder)
  if (node.type === "image") {
    return ""; // or return "[Image]" right now skipping
  }
 
  // RECURSION
  if (Array.isArray(node.content)) {
    let separator = "\n";
 
    if (node.type && node.type === "doc") separator = "\n\n";
    if (node.type && ["paragraph", "heading"].includes(node.type)) separator = "\n";
    if (node.type && ["listItem"].includes(node.type)) separator = "\n";
    if (node.type && ["bulletList", "orderedList"].includes(node.type)) separator = "\n";
 
    return node.content
      .map(extractTextWithLatex)
      .filter(Boolean) // remove empty (important for skipped blocks)
      .join(separator)
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }
 
  return "";
}
