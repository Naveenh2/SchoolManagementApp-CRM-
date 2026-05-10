import { prisma } from "@/lib/prisma";
import type { JSONContent } from "@tiptap/react";

export interface PageByIdData {
  id: number;
  topic_id: number;
  page_order: number | null;
  content_json: JSONContent;
  content_html: string | null;
  content_text: string | null;
  content_hash: string | null;
  is_published: boolean;
  created_at: Date;
  updated_at: Date;
  topic: {
    id: number;
    title: string;
    chapter: {
      book: {
        id: number;
        title: string;
      };
    };
  };
}

export async function getPageById(pageId: number): Promise<PageByIdData | null> {
  const page = await prisma.page.findUnique({
    where: { id: pageId },
    select: {
      id: true,
      topic_id: true,
      page_order: true,
      content_json: true,
      content_html: true,
      content_text: true,
      content_hash: true,
      is_published: true,
      created_at: true,
      updated_at: true,
      topic: {
        select: {
          id: true,
          title: true,
          chapter: {
            select: {
              book: {
                select: {
                  id: true,
                  title: true,
                },
              },
            },
          },
        },
      },
    },
  });
  return page as PageByIdData | null;
}

export interface VersionEntry {
  id: number;
  version_number: number;
  content_json: JSONContent;
  content_html: string | null;
  content_text: string | null;
  created_by: number;
  created_by_name: string;
  created_at: Date | string;
}

export async function getPageHistoryRaw(pageId: number): Promise<Pick<VersionEntry, "id" | "version_number" | "content_json" | "content_html" | "content_text" | "created_by" | "created_at">[]> {
  const rows = await prisma.pageHistory.findMany({
    where: { page_id: pageId },
    orderBy: { created_at: "desc" },
    take: 3,
    select: {
      id: true,
      version_number: true,
      content_json: true,
      content_html: true,
      content_text: true,
      created_by: true,
      created_at: true,
    },
  });
  return rows.map((row) => ({
    ...row,
    content_json: (row.content_json ?? { type: "doc", content: [] }) as JSONContent,
  }));
}

