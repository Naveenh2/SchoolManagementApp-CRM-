export type DharaniCitation = {
  index: number;
  label: string;
  pageId?: number;
  topicId?: number;
  href?: string;
};

export function topicStudyHref(topicId: number): string {
  return `/student/learn/learning/${topicId}`;
}

export function buildCitationLabel(parts: {
  bookTitle?: string;
  chapterTitle?: string;
  topicTitle?: string;
}): string {
  const segs = [parts.bookTitle, parts.chapterTitle, parts.topicTitle].filter(
    (s): s is string => typeof s === "string" && s.trim().length > 0,
  );
  return segs.length ? segs.join(" › ") : "Curriculum";
}

export function decodeDharaniCitationsHeader(b64: string): DharaniCitation[] {
  try {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isDharaniCitation);
  } catch {
    return [];
  }
}

function isDharaniCitation(x: unknown): x is DharaniCitation {
  if (!x || typeof x !== "object") return false;
  const c = x as Record<string, unknown>;
  return (
    typeof c.index === "number" &&
    typeof c.label === "string" &&
    (c.pageId === undefined || typeof c.pageId === "number") &&
    (c.topicId === undefined || typeof c.topicId === "number") &&
    (c.href === undefined || typeof c.href === "string")
  );
}

const BRACKET_CITATION_RE = /\[(\d+)\]/g;

/**
 * Numbers in [n] in the model answer (e.g. [1], [3]). Only positive integers.
 */
export function filterCitationsUsedInAnswer(
  citations: DharaniCitation[],
  answerText: string,
): DharaniCitation[] {
  if (!citations.length || !answerText.trim()) return [];
  const byIndex = new Map(citations.map((c) => [c.index, c]));
  const order: number[] = [];
  const seen = new Set<number>();
  BRACKET_CITATION_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = BRACKET_CITATION_RE.exec(answerText)) !== null) {
    const n = parseInt(m[1]!, 10);
    if (!Number.isFinite(n) || n <= 0) continue;
    if (!byIndex.has(n) || seen.has(n)) continue;
    seen.add(n);
    order.push(n);
  }
  return order.map((i) => byIndex.get(i)!).filter(Boolean);
}

/**
 * After filtering to cited sources only, retrieval indices may be [1, 3] while the
 * UI shows two rows — confusing. Renumber to 1..n in citation order and rewrite [n] in the body.
 */
export function renumberDharaniCitationsForDisplay(
  answerText: string,
  citations: DharaniCitation[],
): { body: string; citations: DharaniCitation[] } {
  if (!citations.length) return { body: answerText, citations };
  const oldToNew = new Map<number, number>();
  citations.forEach((c, i) => oldToNew.set(c.index, i + 1));
  const olds = [...oldToNew.keys()].sort((a, b) => b - a);
  let body = answerText;
  for (const old of olds) {
    const nu = oldToNew.get(old)!;
    const re = new RegExp(`\\[${old}\\](?!\\d)`, "g");
    body = body.replace(re, `[${nu}]`);
  }
  const reindexed = citations.map((c, i) => ({ ...c, index: i + 1 }));
  return { body, citations: reindexed };
}
