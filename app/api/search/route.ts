import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { getMobileAuthUser } from "@/lib/auth/mobile-auth";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q")?.trim();
    const type = searchParams.get("type") || "content";

    if (!query) {
      return NextResponse.json([]);
    }

    let user = await getAuthUser();
    if (!user) {
      user = await getMobileAuthUser(req);
      if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    if (type === "chapters") {
      const results = await prisma.$queryRaw`
        SELECT
          t.id          AS topic_id,
          0             AS page_id,
          t.title       AS topic_title,
          c.title       AS chapter_title,
          ''            AS content_text,
          ''            AS snippet,
          1             AS rank
        FROM "Topic" t
        JOIN "Chapter" c ON c.id = t.chapter_id
        WHERE c.title ILIKE ${'%' + query + '%'}
           OR t.title ILIKE ${'%' + query + '%'}
        LIMIT 20
      `;
      return NextResponse.json(results);
    }

    if (type === "notes") {
      const results = await prisma.$queryRaw`
        SELECT
          t.id          AS topic_id,
          n.id          AS page_id,
          t.title       AS topic_title,
          c.title       AS chapter_title,
          n.content_text,
          ts_headline(
            'english',
            n.content_text,
            websearch_to_tsquery('english', ${query}),
            'StartSel=<mark>, StopSel=</mark>, MaxWords=30, MinWords=10'
          ) AS snippet,
          1             AS rank
        FROM "StudentRevisionNote" n
        JOIN "Topic" t ON t.id = n.topic_id
        JOIN "Chapter" c ON c.id = t.chapter_id
        WHERE n.student_id = ${user.userId}
          AND n.content_text ILIKE ${'%' + query + '%'}
        LIMIT 20
      `;
      return NextResponse.json(results);
    }

    const results = await prisma.$queryRaw`
      WITH parsed_query AS (
        SELECT nullif(trim(websearch_to_tsquery('english', lower(${query}))::text), '') AS q_text
      ),
      final_query AS (
        SELECT 
          CASE 
            WHEN q_text IS NULL THEN ''::tsquery
            WHEN q_text LIKE '%''*' THEN q_text::tsquery  
            ELSE (q_text || ':*')::tsquery 
          END AS q
        FROM parsed_query
      )
      SELECT
        p.id          AS page_id,
        p.topic_id,
        t.title       AS topic_title,
        c.title       AS chapter_title,
        p.content_text,

        ts_rank(
          to_tsvector('english', lower(coalesce(p.content_text, ''))),
          fq.q
        ) AS rank,

        ts_headline(
          'english',
          p.content_text,
          fq.q,
          'StartSel=<mark>, StopSel=</mark>, MaxWords=30, MinWords=10'
        ) AS snippet

      FROM "Page" p
      JOIN "Topic"   t ON t.id = p.topic_id
      JOIN "Chapter" c ON c.id = t.chapter_id
      CROSS JOIN final_query fq

      WHERE p.is_published = true
        AND to_tsvector('english', lower(p.content_text)) @@ fq.q

      ORDER BY rank DESC
      LIMIT 20
    `;

    return NextResponse.json(results);
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json({ error: "An error occurred while searching" }, { status: 500 });
  }
}