/**
 * Filters topics by search query (case-insensitive title match).
 */
export function filterTopicsBySearch<T extends { title: string }>(
  topics: T[],
  searchQuery: string,
): T[] {
  if (!searchQuery.trim()) return topics;
  const q = searchQuery.toLowerCase();
  return topics.filter((t) => t.title.toLowerCase().includes(q));
}
