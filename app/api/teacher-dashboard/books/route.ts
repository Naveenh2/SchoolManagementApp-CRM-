import { NextRequest, NextResponse } from "next/server";
import { getAuthUserUniversal } from "@/lib/auth/mobile-auth";
import { fetchUserClassSubjectsWithContent } from "@/lib/contentMetadata/data";

export async function GET(req: NextRequest) {
  try {
    const session = await getAuthUserUniversal(req);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role !== "teacher" && session.role !== "principal") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const classSubjects = await fetchUserClassSubjectsWithContent(session.userId);

    // Shape the data for mobile: group by class+subject, list books with chapters/topics
    const result = classSubjects.map((cs) => ({
      classSubjectId: cs.id,
      className: cs.class.name,
      subjectName: cs.subject.name,
      boardName: cs.subject.board.name,
      books: cs.books.map((b) => ({
        id: b.id,
        title: b.title,
        thumbnailUrl: b.thumbnail_url,
        totalChapters: b.chapters.length,
        totalTopics: b.chapters.reduce((acc, ch) => acc + ch.topics.length, 0),
        totalPages: b.chapters.reduce(
          (acc, ch) => acc + ch.topics.reduce((a, t) => a + t.pages.length, 0),
          0
        ),
        chapters: b.chapters.map((ch) => ({
          id: ch.id,
          title: ch.title,
          orderNo: ch.order_no,
          iconKey: ch.icon_key,
          topics: ch.topics.map((t) => ({
            id: t.id,
            title: t.title,
            orderNo: t.order_no,
            summary: t.summary,
            iconKey: t.icon_key,
            pageCount: t.pages.length,
            publishedPageCount: t.pages.filter((p) => p.is_published).length,
          })),
        })),
      })),
    }));

    return NextResponse.json({ classSubjects: result });
  } catch (err) {
    console.error("[teacher-dashboard/books] Error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
