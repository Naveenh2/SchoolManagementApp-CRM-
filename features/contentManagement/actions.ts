"use server";

import { prisma } from "@/lib/prisma";
import { hashText } from "@/lib/hash";
import type { JSONContent } from "@tiptap/react";
import type { Role } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { openaiVectorStore } from "@/lib/ai/openai-vector-store";
import { regenerateTopicSummary } from "@/lib/ai/topic-summary";

function computeJsonHash(content: JSONContent): string {
  // We store a json-based hash in `Page.content_hash` in this repo so republishing older
  // versions isn't blocked when only formatting changes.
  return hashText(JSON.stringify(content));
}

export async function publishPage(
  pageId: number,
  userId: number,
  content: {
    json?: JSONContent;
    html?: string;
    text?: string;
  },
) {
  if (!content.json) {
    throw new Error("Content JSON is required for publishing.");
  }
  if (typeof content.text !== "string") {
    throw new Error("Content text is required for publishing.");
  }

  const user = await prisma.user.findFirst({
    where: { id: userId },
    select: { role: true },
  });

  const role = user?.role as Role | null;
  if (!role || (role !== "superadmin" && role !== "admin")) {
    throw new Error("You are not authorized to publish content.");
  }

  const newJsonHash = computeJsonHash(content.json);

  const currentPage = await prisma.page.findUnique({
    where: { id: pageId },
    select: { content_hash: true, content_text: true, topic_id: true },
  });

  if (!currentPage) {
    throw new Error("Page not found.");
  }

  const currentHash = currentPage.content_hash ?? hashText(currentPage.content_text ?? "");
  if (currentHash === newJsonHash) {
    throw new Error("No changes to publish.");
  }

  const vectorFileId = content.text
    ? await openaiVectorStore.syncPageToVectorStore(pageId, content.text)
    : null;

  await prisma.$transaction(async (tx) => {
    await tx.page.update({
      where: { id: pageId },
      data: {
        content_json: content.json as any,
        content_html: content.html ?? null,
        content_text: content.text,
        content_hash: newJsonHash,
        is_published: true,
        vector_file_id: vectorFileId,
        // keep draft aligned so editor remains consistent after publish
        draft_content_json: content.json as any,
      },
    });

    // Reset completion progress for this page after a publish update.
    await tx.studentPageProgress.deleteMany({
      where: { page_id: pageId },
    });

    const lastVersion = await tx.pageHistory.findFirst({
      where: { page_id: pageId },
      orderBy: { version_number: "desc" },
      select: { version_number: true },
    });

    const nextVersion = (lastVersion?.version_number ?? 0) + 1;

    await tx.pageHistory.create({
      data: {
        page_id: pageId,
        version_number: nextVersion,
        content_json: content.json as any,
        content_html: content.html ?? null,
        content_text: content.text,
        created_by: userId,
      },
    });

    const oldVersions = await tx.pageHistory.findMany({
      where: { page_id: pageId },
      orderBy: { created_at: "desc" },
      skip: 3,
      select: { id: true },
    });

    if (oldVersions.length > 0) {
      await tx.pageHistory.deleteMany({
        where: { id: { in: oldVersions.map((v) => v.id) } },
      });
    }

    // Keep topic revision pipeline in sync (used by other parts of your app).
    const updatedTopic = await tx.topic.update({
      where: { id: currentPage.topic_id },
      data: { curr_version: { increment: 1 } },
      select: { curr_version: true },
    });

    const previousVersion = Math.max(updatedTopic.curr_version - 1, 1);
    await tx.topicFeedback.deleteMany({
      where: {
        topic_id: currentPage.topic_id,
        curr_version: { notIn: [updatedTopic.curr_version, previousVersion] },
      },
    });
  });

  // Refresh topic summary after successful publish/republish.
  try {
    await regenerateTopicSummary(currentPage.topic_id);
  } catch (err) {
    console.warn(`Failed to regenerate summary for topic ${currentPage.topic_id}:`, err);
  }

  revalidatePath(`/superadmin/contentManagement/pages/${pageId}`);
  revalidatePath("/superadmin/contentManagement/pages");
}

