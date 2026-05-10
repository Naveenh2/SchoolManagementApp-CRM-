"use server";

import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth/auth";

export type RevisionPage = {
  id: number;
  content_json: any;
};

export type RevisionTopic = {
  topicId: number;
  topicTitle: string;
  chapterName: string;
  pages: RevisionPage[];
};

export type RevisionBook = {
  bookId: number;
  bookTitle: string;
  topics: RevisionTopic[];
};

export type RevisionNotesStructure = {
  studentName: string;
  date: string;
  books: RevisionBook[];
};

export async function getRevisionNotesForPdf(filters?: {
  bookIds?: number[];
  topicIds?: number[];
}): Promise<
  | { success: true; data: RevisionNotesStructure }
  | { success: false; error: string }
> {
  const session = await getAuthUser();
  if (!session) return { success: false, error: "Unauthorized" };

  // ── Construct Filter Query ──────────────────────────────────────────────
  const where: any = {
    student_id: session.userId,
  };

  if (filters?.bookIds && filters.bookIds.length > 0 || filters?.topicIds && filters.topicIds.length > 0) {
    where.topic = {};
    if (filters?.bookIds && filters.bookIds.length > 0) {
      where.topic.chapter = { book_id: { in: filters.bookIds } };
    }
    if (filters?.topicIds && filters.topicIds.length > 0) {
      where.topic.id = { in: filters.topicIds };
    }
  }

  // 1. Fetch user and notes in parallel for speed
  const [user, revisionNotes] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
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

  // 2. High-performance grouping/mapping in a single pass
  const booksMap = revisionNotes.reduce((acc: Record<number, RevisionBook>, note: any) => {
    const { topic } = note;
    
    // ── Handle null topics (General Notes/Orphaned) ──
    if (!topic || !topic.chapter || !topic.chapter.book) {
      if (!acc[-1]) {
        acc[-1] = { bookId: -1, bookTitle: "General Notes", topics: [] };
      }
      let genTopic = acc[-1].topics.find((t: any) => t.topicId === -1);
      if (!genTopic) {
        genTopic = {
          topicId: -1,
          topicTitle: "Uncategorized",
          chapterName: "Miscellaneous",
          pages: []
        };
        acc[-1].topics.push(genTopic);
      }
      genTopic.pages.push({ id: note.id, content_json: note.content_json });
      return acc;
    }

    // ── Standard structured notes ──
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
        pages: []
      };
      acc[book.id].topics.push(existingTopic);
    }
    
    existingTopic.pages.push({ id: note.id, content_json: note.content_json });

    return acc;
  }, {});

  return {
    success: true,
    data: {
      studentName: user?.name ?? "Student",
      date: new Date().toLocaleDateString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }),
      books: Object.values(booksMap),
    },
  };
}
