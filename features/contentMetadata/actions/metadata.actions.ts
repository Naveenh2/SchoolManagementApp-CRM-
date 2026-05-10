"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getAuthUser } from "@/lib/auth";
import { Role } from "@prisma/client";
import { deleteThumbnailFile } from "./upload-book-thumbnail.action";
import { regenerateTopicSummary } from "@/lib/ai/topic-summary";
import {
  suggestIconKey,
  parseSubjectType,
} from "@/features/chapter-topic-icons/constants/iconRegistry";
import { logger } from "@/lib/logger";

type ActionResult = { success: true } | { success: false; error: string };

function canManageMetadataActions(role: Role): boolean {
  return role === Role.superadmin || role === Role.content_admin || role === Role.admin;
}

async function canManageClassSubject(
  classSubjectId: number,
  session: { role: string; schoolId: number | null },
): Promise<boolean> {
  if (session.role === Role.superadmin || session.role === Role.content_admin) return true;
  if (session.role !== Role.admin || session.schoolId == null) return false;
  const link = await prisma.schoolClassSubject.findUnique({
    where: {
      school_id_class_subject_id: {
        school_id: session.schoolId,
        class_subject_id: classSubjectId,
      },
    },
  });
  return !!link;
}

/**
 * Create a new Book (textbook) under a ClassSubject.
 */
export async function createBook(
  classSubjectId: number,
  title: string,
  orderNo?: number,
  thumbnailUrl?: string | null,
): Promise<ActionResult & { bookId?: number }> {
  const session = await getAuthUser();
  if (!session) return { success: false, error: "Unauthorized" };
  if (!canManageMetadataActions(session.role)) {
    return { success: false, error: "Invalid role" };
  }
  const allowed = await canManageClassSubject(classSubjectId, session);
  if (!allowed) return { success: false, error: "Access denied" };

  try {
    const maxOrder = await prisma.book.aggregate({
      where: { class_subject_id: classSubjectId },
      _max: { order_no: true },
    });
    const nextOrder = orderNo ?? (maxOrder._max.order_no ?? 0) + 1;

    const book = await prisma.book.create({
      data: {
        class_subject_id: classSubjectId,
        title: title.trim(),
        order_no: nextOrder,
        thumbnail_url: thumbnailUrl?.trim() || null,
      },
    });
    revalidatePath("/superadmin/contentMetadata");
    revalidatePath("/superadmin/contentManagement");
    revalidatePath("/admin/contentMetadata");
    revalidatePath("/admin");
    revalidatePath("/student/learn/subject");
    revalidatePath("/student/learn");
    return { success: true, bookId: book.id };
  } catch (err) {
    console.error("createBook error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create book",
    };
  }
}

/**
 * Update a Book's title or order.
 */
export async function updateBook(
  bookId: number,
  data: { title?: string; orderNo?: number; thumbnailUrl?: string | null },
): Promise<ActionResult> {
  const session = await getAuthUser();
  if (!session) return { success: false, error: "Unauthorized" };
  if (!canManageMetadataActions(session.role)) {
    return { success: false, error: "Invalid role" };
  }
  const book = await prisma.book.findUnique({
    where: { id: bookId },
    select: { class_subject_id: true },
  });
  if (!book) return { success: false, error: "Book not found" };
  const allowed = await canManageClassSubject(book.class_subject_id, session);
  if (!allowed) return { success: false, error: "Access denied" };

  try {
    const oldBook = await prisma.book.findUnique({
      where: { id: bookId },
      select: { thumbnail_url: true },
    });

    await prisma.book.update({
      where: { id: bookId },
      data: {
        ...(data.title != null && { title: data.title.trim() }),
        ...(data.orderNo != null && { order_no: data.orderNo }),
        ...(data.thumbnailUrl !== undefined && {
          thumbnail_url: data.thumbnailUrl?.trim() || null,
        }),
      },
    });

    // If thumbnail was removed or replaced, cleanup the old file
    if (
      data.thumbnailUrl !== undefined &&
      oldBook?.thumbnail_url &&
      oldBook.thumbnail_url !== data.thumbnailUrl
    ) {
      await deleteThumbnailFile(oldBook.thumbnail_url);
    }
    revalidatePath("/superadmin/contentMetadata");
    revalidatePath("/superadmin/contentManagement");
    revalidatePath("/admin/contentMetadata");
    revalidatePath("/admin");
    revalidatePath("/student/learn/subject");
    return { success: true };
  } catch (err) {
    console.error("updateBook error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update book",
    };
  }
}

/**
 * Create a new Chapter under a Book.
 */
export async function createChapter(
  bookId: number,
  title: string,
  orderNo?: number,
  iconKey?: string,
): Promise<ActionResult & { chapterId?: number }> {
  const session = await getAuthUser();
  if (!session) return { success: false, error: "Unauthorized" };
  if (!canManageMetadataActions(session.role)) {
    return { success: false, error: "Invalid role" };
  }
  const book = await prisma.book.findUnique({
    where: { id: bookId },
    select: {
      class_subject_id: true,
      class_subject: {
        select: { subject: { select: { name: true } } },
      },
    },
  });
  if (!book) return { success: false, error: "Book not found" };
  const allowed = await canManageClassSubject(book.class_subject_id, session);
  if (!allowed) return { success: false, error: "Access denied" };

  const subjectType = parseSubjectType(book.class_subject.subject.name);

  try {
    const maxOrder = await prisma.chapter.aggregate({
      where: { book_id: bookId },
      _max: { order_no: true },
    });
    const nextOrder = orderNo ?? (maxOrder._max.order_no ?? 0) + 1;

    const chapter = await prisma.chapter.create({
      data: {
        book_id: bookId,
        title: title.trim(),
        order_no: nextOrder,
        icon_key: iconKey?.trim() || suggestIconKey(title, subjectType, "chapter"),
      },
    });
    revalidatePath("/superadmin/contentMetadata");
    revalidatePath("/superadmin/contentManagement");
    revalidatePath("/admin/contentMetadata");
    revalidatePath("/admin");
    return { success: true, chapterId: chapter.id };
  } catch (err) {
    console.error("createChapter error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create chapter",
    };
  }
}

/**
 * Create a new Topic under a Chapter.
 */
export async function createTopic(
  chapterId: number,
  title: string,
  orderNo?: number,
  iconKey?: string,
): Promise<ActionResult & { topicId?: number }> {
  const session = await getAuthUser();
  if (!session) return { success: false, error: "Unauthorized" };
  if (!canManageMetadataActions(session.role)) {
    return { success: false, error: "Invalid role" };
  }
  const chapter = await prisma.chapter.findUnique({
    where: { id: chapterId },
    include: {
      book: {
        select: {
          class_subject_id: true,
          class_subject: {
            select: { subject: { select: { name: true } } },
          },
        },
      },
    },
  });
  if (!chapter) return { success: false, error: "Chapter not found" };
  const allowed = await canManageClassSubject(chapter.book.class_subject_id, session);
  if (!allowed) return { success: false, error: "Access denied" };

  const subjectType = parseSubjectType(chapter.book.class_subject.subject.name);

  try {
    const maxOrder = await prisma.topic.aggregate({
      where: { chapter_id: chapterId },
      _max: { order_no: true },
    });
    const nextOrder = orderNo ?? ((maxOrder._max?.order_no ?? 0) + 1);

    const topic = await prisma.topic.create({
      data: {
        chapter_id: chapterId,
        title: title.trim(),
        order_no: nextOrder,
        icon_key: iconKey?.trim() || suggestIconKey(title, subjectType, "topic"),
      },
    });
    revalidatePath("/superadmin/contentMetadata");
    revalidatePath("/superadmin/contentManagement");
    revalidatePath("/admin/contentMetadata");
    revalidatePath("/admin");
    return { success: true, topicId: topic.id };
  } catch (err) {
    console.error("createTopic error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create topic",
    };
  }
}

/**
 * Update a Topic's title or order.
 */
export async function updateTopic(
  topicId: number,
  data: { title?: string; orderNo?: number },
): Promise<ActionResult> {
  const session = await getAuthUser();
  if (!session) return { success: false, error: "Unauthorized" };
  if (!canManageMetadataActions(session.role)) {
    return { success: false, error: "Invalid role" };
  }
  const topic = await prisma.topic.findUnique({
    where: { id: topicId },
    include: { chapter: { include: { book: { select: { class_subject_id: true } } } } },
  });
  if (!topic) return { success: false, error: "Topic not found" };
  const allowed = await canManageClassSubject(topic.chapter.book.class_subject_id, session);
  if (!allowed) return { success: false, error: "Access denied" };

  try {
    await prisma.topic.update({
      where: { id: topicId },
      data: {
        ...(data.title != null && { title: data.title.trim() }),
        ...(data.orderNo != null && { order_no: data.orderNo }),
      },
    });
    revalidatePath("/superadmin/contentMetadata");
    revalidatePath("/admin/contentMetadata");
    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    console.error("updateTopic error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update topic",
    };
  }
}

const MAX_PAGE_CREATE_RETRIES = 5;

function isUniqueConstraintViolation(err: unknown): boolean {
  return (err as { code?: string })?.code === "P2002";
}

/**
 * Create a new Page under a Topic.
 * Handles concurrent creation: retries with fresh max order on unique constraint violation
 * when pageOrder is not specified. When pageOrder is specified and already exists, returns error.
 */
export async function createPage(
  topicId: number,
  pageOrder?: number,
): Promise<ActionResult & { pageId?: number }> {
  const session = await getAuthUser();
  if (!session) return { success: false, error: "Unauthorized" };
  if (!canManageMetadataActions(session.role)) {
    return { success: false, error: "Invalid role" };
  }
  const topic = await prisma.topic.findUnique({
    where: { id: topicId },
    include: { chapter: { include: { book: { select: { class_subject_id: true } } } } },
  });
  if (!topic) return { success: false, error: "Topic not found" };
  const allowed = await canManageClassSubject(topic.chapter.book.class_subject_id, session);
  if (!allowed) return { success: false, error: "Access denied" };

  let lastError: unknown;
  for (let attempt = 0; attempt < MAX_PAGE_CREATE_RETRIES; attempt++) {
    try {
      const maxOrder = await prisma.page.aggregate({
        where: { topic_id: topicId },
        _max: { page_order: true },
      });
      // When superadmin explicitly provides a page number (e.g. 5 to leave gap for page 4),
      // use it. Otherwise use max+1 for append.
      const explicitOrder =
        pageOrder != null && pageOrder >= 1 ? Math.floor(Number(pageOrder)) : null;
      const nextOrder =
        explicitOrder != null ? explicitOrder : (maxOrder._max.page_order ?? 0) + 1;

    const emptyDoc = { type: "doc", content: [] };
    const page = await prisma.page.create({
      data: {
        topic_id: topicId,
        page_order: nextOrder,
        content_json: emptyDoc,
        draft_content_json: emptyDoc,
      },
    });
    revalidatePath("/superadmin/contentMetadata");
    revalidatePath("/admin/contentMetadata");
    revalidatePath("/admin");
    return { success: true, pageId: page.id };
  } catch (err) {
      if (isUniqueConstraintViolation(err)) {
        lastError = err;
        continue;
      }
      console.error("createPage error:", err);
      return {
        success: false,
        error: err instanceof Error ? err.message : "Failed to create page",
      };
    }
  }
  console.error("createPage error:", lastError);
  return {
    success: false,
    error:
      lastError instanceof Error
        ? lastError.message
        : "Failed to create page due to concurrent edits. Please try again.",
  };
}

/**
 * Update a Page's order or published status.
 */
export async function updatePage(
  pageId: number,
  data: { pageOrder?: number; isPublished?: boolean },
): Promise<ActionResult> {
  const session = await getAuthUser();
  if (!session) return { success: false, error: "Unauthorized" };
  if (!canManageMetadataActions(session.role)) {
    return { success: false, error: "Invalid role" };
  }
  const page = await prisma.page.findUnique({
    where: { id: pageId },
    include: {
      topic: { include: { chapter: { include: { book: { select: { class_subject_id: true } } } } } },
    },
  });
  if (!page) return { success: false, error: "Page not found" };
  const allowed = await canManageClassSubject(page.topic.chapter.book.class_subject_id, session);
  if (!allowed) return { success: false, error: "Access denied" };

  try {
    await prisma.page.update({
      where: { id: pageId },
      data: {
        ...(data.pageOrder != null && { page_order: data.pageOrder }),
        ...(data.isPublished != null && { is_published: data.isPublished }),
      },
    });
    // Keep topic feedback versioning aligned with superadmin/admin publish flow.
    if (data.isPublished === true && !page.is_published) {
      const updatedTopic = await prisma.topic.update({
        where: { id: page.topic_id },
        data: { curr_version: { increment: 1 } },
        select: { curr_version: true },
      });
      const previousVersion = Math.max(updatedTopic.curr_version - 1, 1);
      await prisma.topicFeedback.deleteMany({
        where: {
          topic_id: page.topic_id,
          curr_version: { notIn: [updatedTopic.curr_version, previousVersion] },
        },
      });
    }
    if (data.isPublished != null) {
      try {
        await regenerateTopicSummary(page.topic_id);
      } catch (err) {
        logger.warn({ err }, `Failed to regenerate summary for topic ${page.topic_id} after publish toggle`);
      }
    }
    revalidatePath("/superadmin/contentMetadata");
    revalidatePath("/superadmin/contentManagement");
    revalidatePath("/admin/contentMetadata");
    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    logger.error({ err }, "updatePage error");
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update page",
    };
  }
}

/**
 * Delete a Page.
 */
export async function deletePage(pageId: number): Promise<ActionResult> {
  const session = await getAuthUser();
  if (!session) return { success: false, error: "Unauthorized" };
  if (!canManageMetadataActions(session.role)) {
    return { success: false, error: "Invalid role" };
  }
  const page = await prisma.page.findUnique({
    where: { id: pageId },
    include: {
      topic: { include: { chapter: { include: { book: { select: { class_subject_id: true } } } } } },
    },
  });
  if (!page) return { success: false, error: "Page not found" };
  const allowed = await canManageClassSubject(page.topic.chapter.book.class_subject_id, session);
  if (!allowed) return { success: false, error: "Access denied" };

  const topicIdForSummary = page.topic_id;
  try {
    await prisma.page.delete({
      where: { id: pageId },
    });
    try {
      await regenerateTopicSummary(topicIdForSummary);
    } catch (err) {
      console.warn(`Failed to regenerate summary for topic ${topicIdForSummary} after page delete:`, err);
    }
    revalidatePath("/superadmin/contentMetadata");
    revalidatePath("/superadmin/contentManagement");
    revalidatePath("/admin/contentMetadata");
    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    console.error("deletePage error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete page",
    };
  }
}