import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";

import { getAuthUser } from "@/lib/auth";
import { getMobileAuthUser } from "@/lib/auth/mobile-auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    let authUser = await getAuthUser();
    if (!authUser) {
      authUser = await getMobileAuthUser(req);
    }

    if (!authUser || authUser.role !== Role.student) {
      return NextResponse.json(
        { success: false, data: null, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const topicFilter = {
      questions: { some: { is_active: true } },
      page: {
        some: { is_published: true },
        none: {
          is_published: true,
          page_progress: {
            none: { student_id: authUser.userId, is_completed: true },
          },
        },
      },
    };

    const rawBooks = await prisma.book.findMany({
      where: {
        chapters: {
          some: {
            topics: {
              some: topicFilter,
            },
          },
        },
      },
      include: {
        chapters: {
          where: {
            topics: {
              some: topicFilter,
            },
          },
          include: {
            topics: {
              where: topicFilter,
              include: {
                questions: {
                  where: { is_active: true },
                  select: { type: true },
                },
              },
            },
          },
        },
      },
      orderBy: { order_no: "asc" },
    });

    const books = rawBooks.map((book) => ({
      id: book.id,
      title: book.title,
      class_subject_id: book.class_subject_id,
      chapters: book.chapters.map((chapter) => ({
        id: chapter.id,
        title: chapter.title,
        topics: chapter.topics.map((topic) => {
          const counts: Record<string, number> = { MCQ: 0, MSQ: 0, TRUE_FALSE: 0 };
          topic.questions.forEach((q) => {
            if (q.type in counts) counts[q.type]++;
          });
          return {
            id: topic.id,
            title: topic.title,
            questionCounts: counts,
            _count: { questions: topic.questions.length },
          };
        }),
      })),
    }));

    return NextResponse.json({ success: true, data: books });
  } catch (error) {
    console.error("[practice/topics] failed:", error);
    return NextResponse.json(
      { success: false, data: null, error: "Server error" },
      { status: 500 }
    );
  }
}
