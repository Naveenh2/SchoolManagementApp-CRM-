import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { getMobileAuthUser } from "@/lib/auth/mobile-auth";
import { logger } from "@/lib/logger";

export async function GET(req: NextRequest) {
  // Try web session auth first, then mobile JWT
  let authUser = await getAuthUser();
  if (!authUser) {
    authUser = await getMobileAuthUser(req);
  }
  if (!authUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = req.nextUrl;
  const bookIdsStr = searchParams.get('bookIds');
  const topicIdsStr = searchParams.get('topicIds');
  
  const bookIds = bookIdsStr ? bookIdsStr.split(',').map(Number).filter(n => !isNaN(n)) : undefined;
  const topicIds = topicIdsStr ? topicIdsStr.split(',').map(Number).filter(n => !isNaN(n)) : undefined;

  try {
    // Duplicate getRevisionNotesForPdf logic
    const where: any = {
      student_id: authUser.userId,
    };
    if (bookIds?.length) {
      where.topic = {
        chapter: {
          book_id: { in: bookIds }
        }
      };
    }
    if (topicIds?.length) {
      where.topic = where.topic || {};
      where.topic.id = { in: topicIds };
    }

  // logger.debug('[revision-notes DEBUG] QUERYING for student_id');
  const revisionCount = await prisma.studentRevisionNote.count({ where: { student_id: authUser.userId } });
  // logger.debug('[revision-notes DEBUG] TOTAL revision notes for user');
const [user, revisionNotes] = await Promise.all([
      prisma.user.findUnique({
        where: { id: authUser.userId },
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
                  book: { select: { id: true, title: true } }
                } 
              },
            },
          },
        },
        orderBy: [{ topic: { chapter: { title: "asc" } } }, { topic: { title: "asc" } }],
      }),
    ]);

const booksMap = revisionNotes.reduce((acc, note) => {
      const topic = note.topic;
      if (!topic || !topic.chapter || !topic.chapter.book) {
        // Skip orphaned
        return acc;
      }
      const bookId = topic.chapter.book.id;
      let bookEntry = acc.find((b: any) => b.id === bookId);
      if (!bookEntry) {
        bookEntry = {
          id: bookId,
          title: topic.chapter.book.title,
          topics: []
        };
        acc.push(bookEntry);
      }
      let topicEntry = bookEntry.topics.find((t: any) => t.id === topic.id);
      if (!topicEntry) {
        topicEntry = {
          id: topic.id,
          title: topic.title,
          pages: []
        };
        bookEntry.topics.push(topicEntry);
      }
      topicEntry.pages.push({
        html: note.content_json
      });
      return acc;
    }, [] as any[]);

    const structure = {
      studentName: user?.name ?? "Student",
      date: new Date().toLocaleDateString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }),
      books: booksMap,
    };

    return NextResponse.json({
      success: true,
      data: {
        structure
      }
    });
  } catch (error) {
    logger.error({ err: error }, '[revision-notes] Error');
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

