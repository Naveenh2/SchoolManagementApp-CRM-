import { queryOptions } from "@tanstack/react-query";
import { getFlashcardsAction } from "@/features/flashcard/action/manage.action";

export const flashcardKeys = {
  all: ["flashcards"] as const,
  list: (topicId: number) => [...flashcardKeys.all, "topic", topicId] as const,
};

export function flashcardsQueryOptions(topicId: number) {
  return queryOptions({
    queryKey: flashcardKeys.list(topicId),
    queryFn: async () => {
      const result = await getFlashcardsAction(topicId);
      if (!result.success) {
        throw new Error(result.error || "Failed to fetch flashcards");
      }
      return result.data || [];
    },
    enabled: !!topicId && topicId > 0,
  });
}
