import crypto from "crypto";

/** Server-side SHA-256 hash of plain text. Used for publish change detection. */
export function hashText(text: string): string {
  return crypto.createHash("sha256").update(text).digest("hex");
}

/**
 * Synchronous hash that works on both server and client.
 * Falls back to identity on environments where crypto is unavailable.
 */
export function hashTextSync(text: string): string {
  try {
    return crypto.createHash("sha256").update(text).digest("hex");
  } catch {
    return text;
  }
}
