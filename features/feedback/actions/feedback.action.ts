"use server";

import { fetchTopicFeedbackCounts } from "@/lib/superadmin/data";

export async function getTopicFeedbackAction(topicId: number) {
  try {
    return await fetchTopicFeedbackCounts(topicId);
  } catch (error) {
    console.error("Failed to fetch topic feedback:", error);
    return { likes: 0, dislikes: 0 };
  }
}
