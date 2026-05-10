/**
 * Strips all HTML tags from a string, returning plain text.
 * Handles both standard tags and malformed/unclosed tags.
 */
export function stripHtml(html: string): string {
  return html.replace(/<\/?[^>]+(>|$)/g, "").trim();
}
