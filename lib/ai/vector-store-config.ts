/**
 * OpenAI vector store naming (no Prisma / no OpenAI client — safe for scripts and imports).
 */

export const VECTOR_STORE_NAME_DEV = "prepdha-school-knowledge-base";
export const VECTOR_STORE_NAME_PROD = "prepdha-school-knowledge-base-prod";

/**
 * 1. `OPENAI_VECTOR_STORE_NAME` — optional; if set, that exact store name is used.
 * 2. `PREPDHA_VECTOR_STORE_MODE` — optional; only when you must override NODE_ENV (e.g. prod NODE_ENV but dev KB).
 *    dev | development → dev store; prod | production → prod store.
 * 3. If neither is set: `NODE_ENV === "production"` → prod store; else dev store (normal: no extra env vars).
 */
export function resolveOpenAIVectorStoreName(): string {
  const explicit = process.env.OPENAI_VECTOR_STORE_NAME?.trim();
  if (explicit) return explicit;

  const mode = process.env.PREPDHA_VECTOR_STORE_MODE?.trim().toLowerCase();
  if (mode === "dev" || mode === "development") {
    return VECTOR_STORE_NAME_DEV;
  }
  if (mode === "prod" || mode === "production") {
    return VECTOR_STORE_NAME_PROD;
  }

  return process.env.NODE_ENV === "production"
    ? VECTOR_STORE_NAME_PROD
    : VECTOR_STORE_NAME_DEV;
}
