"use server";

import { z } from "zod";

import { prisma } from "@/lib/prisma";
import type { TextbookPageMetadata } from "@/types/rich-text.types";
import type { JSONContent } from "@tiptap/react";
import { extractTextWithLatex } from "@/lib/ai/tiptap-utils";

const loadByPageIdSchema = z.object({
  pageId: z.number().int().min(1),
  /** When true, loads draft_content_json ?? content_json for editor. When false, loads content_json only (published). */
  forEditor: z.boolean().optional(),
});
const loadByMetadataSchema = z.object({
  grade: z.number().int().min(1),
  subject: z.string(),
  chapter: z.string(),
  pageNumber: z.number().int().min(1),
});

export type LoadDocumentResult =
  | {
      success: true;
      content: JSONContent;
      /** The last published content_json. Null when never published. Used by the editor for dirty-state comparison. */
      publishedContent: JSONContent | null;
      metadata: TextbookPageMetadata;
      page_order: number;
      pageId: number;
      isPublished: boolean;
      hasDraftChanges: boolean;
    }
  | { success: false; error: string };

export async function loadDocument(
  input:
    | z.infer<typeof loadByPageIdSchema>
    | z.infer<typeof loadByMetadataSchema>,
): Promise<LoadDocumentResult> {
  if ("pageId" in input) {
    const parsed = loadByPageIdSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: parsed.error.message };
    }
    try {
      const page = await prisma.page.findUnique({
        where: { id: parsed.data.pageId },
        include: {
          topic: {
            include: {
              chapter: {
                include: {
                  book: {
                    include: {
                      class_subject: {
                        include: { class: true, subject: true },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });
      if (!page) {
        return { success: false, error: "Page not found" };
      }
      const rawContent =
        parsed.data.forEditor === true
          ? (page.draft_content_json ?? page.content_json)
          : page.content_json;
      const content: JSONContent =
        rawContent != null && typeof rawContent === "object"
          ? (rawContent as JSONContent)
          : { type: "doc", content: [] };
      // Always resolve the published snapshot separately so the editor can compare against it
      const publishedJson: JSONContent | null =
        page.is_published && page.content_json != null && typeof page.content_json === "object"
          ? (page.content_json as JSONContent)
          : null;
      const cs = page.topic.chapter.book.class_subject;
      const metadata: TextbookPageMetadata = {
        title: page.topic.title,
        grade: cs.class_id,
        subject: cs.subject.name,
        textbookName: page.topic.chapter.book.title,
        chapter: page.topic.chapter.title,
        pageNumber: page.page_order,
      };
      return {
        success: true,
        content,
        publishedContent: publishedJson,
        metadata,
        page_order: page.page_order ?? 0,
        pageId: page.id,
        isPublished: page.is_published,
        hasDraftChanges:
          page.is_published && page.content_text != null
            ? extractTextWithLatex(content as any) !== page.content_text
            : false,
      };
    } catch (err) {
      console.error("loadDocument (by pageId) error:", err);
      return {
        success: false,
        error: err instanceof Error ? err.message : "Failed to load document",
      };
    }
  }

  const parsed = loadByMetadataSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.message };
  }
  try {
    const page = await prisma.page.findFirst({
      where: {
        is_published: true,
        page_order: parsed.data.pageNumber,
        topic: {
          chapter: {
            title: parsed.data.chapter,
            book: {
              class_subject: {
                class_id: parsed.data.grade,
                subject: { name: parsed.data.subject },
              },
            },
          },
        },
      },
      include: {
        topic: {
          include: {
            chapter: {
              include: {
                book: {
                  include: {
                    class_subject: {
                      include: { class: true, subject: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });
    if (!page) {
      return {
        success: false,
        error: "No page found for this metadata",
      };
    }
    const content: JSONContent =
      page.content_json != null && typeof page.content_json === "object"
        ? (page.content_json as JSONContent)
        : { type: "doc", content: [] };
    const cs = page.topic.chapter.book.class_subject;
    const metadata: TextbookPageMetadata = {
      title: page.topic.title,
      grade: cs.class_id,
      subject: cs.subject.name,
      textbookName: page.topic.chapter.book.title,
      chapter: page.topic.chapter.title,
      pageNumber: page.page_order,
    };
    return {
      success: true,
      content,
      metadata,
      page_order: page.page_order ?? 0,
      pageId: page.id,
      isPublished: page.is_published,
      publishedContent: null, // metadata path always loads the published content as `content`
      hasDraftChanges: false, // metadata path always loads published content
    };
  } catch (err) {
    console.error("loadDocument (by metadata) error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to load document",
    };
  }
}
