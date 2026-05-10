import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export interface PageHistoryEntry {
  id: number;
  version_number: number;
  content_json: unknown;
  content_html: string | null;
  content_text: string | null;
  created_by: number;
  created_by_name: string;
  created_at: string;
}

type HistoryRow = {
  id: number;
  page_id: number;
  version_number: number;
  content_json: unknown;
  content_html: string | null;
  content_text: string | null;
  created_by: number;
  created_at: Date;
};

function pageHistoryDelegateAvailable(): boolean {
  return typeof prisma.pageHistory?.findMany === "function";
}

async function loadHistoryRows(pageId: number): Promise<HistoryRow[]> {
  try {
    if (pageHistoryDelegateAvailable()) {
      const rows = await prisma.pageHistory.findMany({
        where: { page_id: pageId },
        orderBy: { created_at: "desc" },
        take: 3,
        select: {
          id: true,
          page_id: true,
          version_number: true,
          content_json: true,
          content_html: true,
          content_text: true,
          created_by: true,
          created_at: true,
        },
      });
      return rows;
    }

    return prisma.$queryRaw<HistoryRow[]>(Prisma.sql`
      SELECT id, page_id, version_number, content_json, content_html, content_text, created_by, created_at
      FROM "PageHistory"
      WHERE page_id = ${pageId}
      ORDER BY created_at DESC
      LIMIT 3
    `);
  } catch (err: unknown) {
    // Common dev-state error when DB hasn't been synced yet:
    // "relation \"PageHistory\" does not exist" (Postgres) surfaced via Prisma as P2010.
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      (err.code === "P2010" || err.message.includes("relation") || err.message.includes("PageHistory"))
    ) {
      return [];
    }
    throw err;
  }
}

/**
 * Fetch version history for a page (up to 3 versions, newest first)
 * and resolve author names in a single extra query.
 *
 * Uses raw SQL when the generated Prisma delegate is missing (e.g. stale dev bundle after `prisma generate`).
 */
export async function getPageHistory(pageId: number): Promise<PageHistoryEntry[]> {
  const rows = await loadHistoryRows(pageId);

  if (!rows.length) return [];

  const userIds = [...new Set(rows.map((r) => r.created_by))];
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, name: true },
  });
  const nameMap = new Map(users.map((u) => [u.id, u.name]));

  return rows.map((r) => ({
    id: r.id,
    version_number: r.version_number,
    content_json: r.content_json,
    content_html: r.content_html,
    content_text: r.content_text,
    created_by: r.created_by,
    created_by_name: nameMap.get(r.created_by) ?? `User #${r.created_by}`,
    created_at: r.created_at.toISOString(),
  }));
}
