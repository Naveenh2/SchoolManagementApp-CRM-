"use server";

import { z } from "zod";

import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { UserComment } from "@/types/rich-text.types";

const createCommentSchema = z.object({
  pageId: z.number().int().min(1),
  fromPos: z.number().int().min(0),
  toPos: z.number().int().min(0),
  content: z.string().min(1, "Comment cannot be empty").max(2000),
});

export type CreatePageCommentInput = z.infer<typeof createCommentSchema>;

export type CreatePageCommentResult =
  | { success: true; comment: UserComment }
  | { success: false; error: string };

export async function createPageComment(
  input: CreatePageCommentInput,
): Promise<CreatePageCommentResult> {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false, error: "Unauthorized" };
  }

  const parsed = createCommentSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.message };
  }

  const { pageId, fromPos, toPos, content } = parsed.data;

  try {
    const row = await prisma.pageComment.create({
      data: {
        page_id: pageId,
        student_id: authUser.userId,
        from_pos: fromPos,
        to_pos: toPos,
        content: content.trim(),
      },
    });

    return {
      success: true,
      comment: {
        id: row.id,
        fromPos: row.from_pos,
        toPos: row.to_pos,
        content: row.content,
        createdAt: row.created_at,
      },
    };
  } catch (err) {
    console.error("createPageComment error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save comment",
    };
  }
}

const loadCommentsSchema = z.object({
  pageId: z.number().int().min(1),
});

export type LoadPageCommentsResult =
  | { success: true; comments: UserComment[] }
  | { success: false; error: string };

export async function loadPageComments(
  input: z.infer<typeof loadCommentsSchema>,
): Promise<LoadPageCommentsResult> {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false, error: "Unauthorized" };
  }

  const parsed = loadCommentsSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.message };
  }

  const { pageId } = parsed.data;

  try {
    const rows = await prisma.pageComment.findMany({
      where: {
        page_id: pageId,
        student_id: authUser.userId,
      },
      orderBy: [{ from_pos: "asc" }, { created_at: "asc" }],
    });

    const comments: UserComment[] = rows.map((r) => ({
      id: r.id,
      fromPos: r.from_pos,
      toPos: r.to_pos,
      content: r.content,
      createdAt: r.created_at,
    }));

    return { success: true, comments };
  } catch (err) {
    console.error("loadPageComments error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to load comments",
    };
  }
}

const deleteCommentSchema = z.object({
  commentId: z.string().min(1),
});

export type DeletePageCommentResult =
  | { success: true; pageId: number }
  | { success: false; error: string };

export async function deletePageComment(
  input: z.infer<typeof deleteCommentSchema>,
): Promise<DeletePageCommentResult> {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false, error: "Unauthorized" };
  }

  const parsed = deleteCommentSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.message };
  }

  try {
    const existing = await prisma.pageComment.findFirst({
      where: {
        id: parsed.data.commentId,
        student_id: authUser.userId,
      },
      select: { page_id: true },
    });

    if (!existing) {
      return { success: false, error: "Comment not found" };
    }

    await prisma.pageComment.delete({
      where: { id: parsed.data.commentId },
    });
    return { success: true, pageId: existing.page_id };
  } catch (err) {
    console.error("deletePageComment error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete comment",
    };
  }
}
