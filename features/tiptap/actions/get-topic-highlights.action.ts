"use server";

import { z } from "zod";

import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { extractTextFromPositions } from "@/lib/rich-text/extract-text-at-positions";
import type { JSONContent } from "@tiptap/react";

const getTopicHighlightsSchema = z.object({
  topicId: z.number().int().min(1),
});

export type TopicHighlightItem = {
  id: string;
  pageId: number;
  pageOrder: number | null;
  text: string;
  createdAt: Date;
};

export type GetTopicHighlightsResult =
  | { success: true; highlights: TopicHighlightItem[] }
  | { success: false; error: string };

export async function getTopicHighlights(
  input: z.infer<typeof getTopicHighlightsSchema>,
): Promise<GetTopicHighlightsResult> {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false, error: "Unauthorized" };
  }

  const parsed = getTopicHighlightsSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.message };
  }

  const { topicId } = parsed.data;

  try {
    const rows = await prisma.pageHighlight.findMany({
      where: {
        page: { topic_id: topicId },
        student_id: authUser.userId,
      },
      include: {
        page: {
          select: { id: true, page_order: true, content_json: true },
        },
      },
    });

    rows.sort((a, b) => {
      const orderA = a.page.page_order ?? 0;
      const orderB = b.page.page_order ?? 0;
      if (orderA !== orderB) return orderA - orderB;
      return a.from_pos - b.from_pos;
    });

    const highlights: TopicHighlightItem[] = rows.map((r) => {
      const content = r.page.content_json as JSONContent | null;
      const text =
        extractTextFromPositions(content, r.from_pos, r.to_pos) ||
        "(no text)";
      return {
        id: r.id,
        pageId: r.page.id,
        pageOrder: r.page.page_order,
        createdAt: r.created_at,
        text,
      };
    });

    return { success: true, highlights };
  } catch (err) {
    console.error("getTopicHighlights error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to load highlights",
    };
  }
}
