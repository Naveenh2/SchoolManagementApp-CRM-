/** Fixed assistant replies when vector retrieval returns no chunks (strict RAG scope). */

/** Response header: "1" when this request consumed one chat slot (free or XP); "0" reserved for rare no-charge paths. */
export const RAG_RESPONSE_QUOTA_CONSUMED_HEADER = "X-Consumed-Chat-Quota";

export const DHARANI_RAG_EMPTY_MESSAGE =
  "I couldn’t find matching material in your class subjects for this question. Please ask about content from your assigned subjects.";

/** When retrieval succeeded but the model returned no text (provider edge case). */
export const DHARANI_RAG_GENERATION_EMPTY_FALLBACK =
  "I couldn’t generate a reply from the sources that were found. Try asking with a bit more detail (e.g. which chapter or topic), or rephrase your question.";

export const TOPIC_CHAT_RAG_EMPTY_MESSAGE =
  "I couldn’t find matching material in this topic for your question. Please stay within this topic or try different wording.";

export const TOPIC_CHAT_RAG_GENERATION_EMPTY_FALLBACK =
  "I couldn’t generate a reply from this topic’s material. Try naming a concept from your lesson, or ask a more specific question.";

/**
 * Minimum similarity score (0–1) from vector search for a chunk to be used.
 * Set `RAG_SCORE_THRESHOLD=0` to only rely on prompts (not recommended).
 */
export function getRagScoreThreshold(): number {
  const raw = process.env.RAG_SCORE_THRESHOLD;
  // Default tuned for short/vague queries (e.g. “give me an equation”) — raise via env if you get weak matches.
  if (raw === undefined || raw === "") return 0.3;
  const n = Number.parseFloat(raw);
  if (!Number.isFinite(n)) return 0.3;
  return Math.min(1, Math.max(0, n));
}

/** Sampling temperature for RAG completions (low = less creative / less parametric “filling in”). */
export const RAG_COMPLETION_TEMPERATURE = 0.1;

/** Shared strict-scope wording for LLM system prompts (enforcement + threshold filtering). */
export function buildStrictRagInstructions(
  materialDescription: string,
  refusalExactLine: string,
): string {
  return [
    "KNOWLEDGE BOUNDARY (absolute):",
    "- You are not a general-purpose assistant. Behave as if you have no world knowledge except what appears in the material described below.",
    "- Do not use training data, the web, “common knowledge”, analogies from outside the material, or plausible-sounding filler.",
    "- Do not define or explain terms, people, places, formulas, or events unless they are explicitly stated or clearly implied in that material.",
    "",
    "STRICT SCOPE (required):",
    `- You may use ONLY ${materialDescription}.`,
    "- If the student’s question is not clearly answered by that material — unrelated subjects, trivia, other courses, personal or medical advice, current events, meta questions about the AI, or chit-chat — you MUST respond with exactly the following single line and nothing else (no preamble, no apology paragraph):",
    refusalExactLine,
    "- If the material only partially covers the question, answer only the part that is supported and say the remainder is not in the provided material; if nothing applies, use the same single line above.",
    "- Earlier turns in the conversation are not a source of facts; if this turn’s material does not support an answer, refuse even if a prior message seemed to.",
  ].join("\n");
}
