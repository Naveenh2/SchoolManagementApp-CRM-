import { type NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { getMobileAuthUser } from "@/lib/auth/mobile-auth";
import { buildRevisionPdfHtml } from "@/lib/notes-pdf/html-template";
import { generatePdfFromHtml } from "@/lib/notes-pdf/pdf-generator";
import type { RevisionNotesStructure } from "@/features/notes/actions/get-revision-notes.action";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * GET /api/revision-note-pdf
 *
 * Generates and streams a PDF of the student's pending revision notes.
 * Supports both web session auth and mobile JWT Bearer token auth.
 */
export async function GET(req: NextRequest) {
  // Try web session auth first, then mobile JWT
  let authUser = await getAuthUser();
  if (!authUser) {
    authUser = await getMobileAuthUser(req);
  }
  if (!authUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = authUser.userId;

  const { searchParams } = new URL(req.url);
  const bookIds = searchParams.get("bookIds") 
    ? searchParams.get("bookIds")!.split(",").map(id => parseInt(id)).filter(id => !isNaN(id)) 
    : undefined;
  const topicIds = searchParams.get("topicIds") 
    ? searchParams.get("topicIds")!.split(",").map(id => parseInt(id)).filter(id => !isNaN(id)) 
    : undefined;

  try {
    // ── 1. Fetch structured revision data with filters ──────────────────
    const where: any = {
      student_id: userId,
    };

    if (bookIds?.length || topicIds?.length) {
      where.topic = {};
      if (bookIds?.length) {
        where.topic.chapter = { book_id: { in: bookIds } };
      }
      if (topicIds?.length) {
        where.topic.id = { in: topicIds };
      }
    }

    const [user, revisionNotes] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { name: true },
      }),
      prisma.studentRevisionNote.findMany({
        where,
        select: {
          id: true,
          content_json: true,
          topic: {
            select: {
              id: true,
              title: true,
              chapter: {
                select: {
                  id: true,
                  title: true,
                  book: { select: { id: true, title: true } },
                },
              },
            },
          },
        },
        orderBy: [{ topic: { chapter: { title: "asc" } } }, { topic: { title: "asc" } }],
      }),
    ]);

    // Build books structure from revision notes
    const booksMap = revisionNotes.reduce((acc: Record<number, any>, note: any) => {
      const { topic } = note;

      if (!topic || !topic.chapter || !topic.chapter.book) {
        return acc;
      }

      const { chapter } = topic;
      const { book } = chapter;

      if (!acc[book.id]) {
        acc[book.id] = { bookId: book.id, bookTitle: book.title, topics: [] };
      }

      let existingTopic = acc[book.id].topics.find((t: any) => t.topicId === topic.id);
      if (!existingTopic) {
        existingTopic = {
          topicId: topic.id,
          topicTitle: topic.title,
          chapterName: chapter.title,
          pages: [],
        };
        acc[book.id].topics.push(existingTopic);
      }

      existingTopic.pages.push({ id: note.id, content_json: note.content_json });

      return acc;
    }, {});

    const revisionNotesStructure: RevisionNotesStructure = {
      studentName: user?.name ?? "Student",
      date: new Date().toLocaleDateString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }),
      books: Object.values(booksMap),
    };

    // ── 2. Build HTML and Render PDF ──────────────────────────────────────
    const html = buildRevisionPdfHtml(revisionNotesStructure, req.nextUrl.origin);
    const pdfBuffer = await generatePdfFromHtml(html);

    // ── 3. Prepare Filename ───────────────────────────────────────────────
    const safeName = revisionNotesStructure.studentName.replace(/[^a-z0-9_-]/gi, "_").toLowerCase();
    const filename = `revision-notes-${safeName}-${Date.now()}.pdf`;

    return new NextResponse(pdfBuffer.buffer as ArrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": pdfBuffer.length.toString(),
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
      },
    });
  } catch (err) {
    logger.error({ err }, "[revision-note-pdf] Generation failed");
    return NextResponse.json({ error: "PDF generation failed" }, { status: 500 });
  }
}
