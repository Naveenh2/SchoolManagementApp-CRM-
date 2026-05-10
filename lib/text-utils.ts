/**
 * Truncates text to a maximum number of words.
 * @returns Object with truncated string and whether truncation occurred
 */
export function truncateWords(
  text: string,
  limit: number,
): { truncated: string; isTruncated: boolean } {
  if (!text) return { truncated: "", isTruncated: false };
  const words = text.trim().split(/\s+/);
  if (words.length <= limit) return { truncated: text, isTruncated: false };
  return { truncated: words.slice(0, limit).join(" ") + "…", isTruncated: true };
}
