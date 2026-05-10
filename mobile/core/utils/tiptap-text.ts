/**
 * Extract plain text from Tiptap/ProseMirror JSON
 * Handles nested structure: doc → paragraph → text
 */

interface TiptapNode {
  type?: string;
  text?: string;
  content?: TiptapNode[] | TiptapNode;
}

export function extractTextFromTiptap(jsonInput: string | object): string {
  let json: unknown;
  try {
    if (typeof jsonInput === 'string') {
      json = JSON.parse(jsonInput);
    } else {
      json = jsonInput;
    }
    return extractText(json as TiptapNode);
  } catch {
    return typeof jsonInput === 'string' ? jsonInput.substring(0, 100) + '...' : JSON.stringify(jsonInput).substring(0, 100) + '...';
  }
}

function extractText(node: TiptapNode | null | undefined): string {
  if (!node || typeof node !== 'object') return '';

  if (Array.isArray(node.content)) {
    return node.content.map(extractText).join(' ');
  }

  if (node.content) {
    return extractText(node.content as TiptapNode);
  }

  if (typeof node.text === 'string') {
    return node.text;
  }

  return '';
}

// Export for convenience
export const tiptapToText = extractTextFromTiptap;