"use server";

import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { createPage } from "@/features/contentMetadata/actions/metadata.actions";
import { extractTextWithLatex } from "@/lib/ai/tiptap-utils";
import { openaiVectorStore } from "@/lib/ai/openai-vector-store";
import { regenerateTopicSummary } from "@/lib/ai/topic-summary";
import { hashText } from "@/lib/hash";
import { logger } from "@/lib/logger";

const saveDocumentSchema = z.object({
  pageId: z.number().int().min(1).optional(),
  topicId: z.number().int().min(1).optional(),
  content: z.record(z.string(), z.unknown()),
  publish: z.boolean().optional(),
  userId: z.number().int().min(1).optional(),
  metadata: z
    .object({
      grade: z.number().int().min(1).optional(),
      subject: z.string().optional(),
      textbookName: z.string().optional(),
      chapter: z.string().optional(),
      pageNumber: z.number().int().min(1).optional(),
      title: z.string().optional(),
      schoolId: z.number().int().optional(),
    })
    .optional(),
});

export type SaveDocumentInput = z.infer<typeof saveDocumentSchema>;

export type SaveDocumentResult =
  | { success: true; pageId: number }
  | { success: false; error: string };

const MAX_VERSIONS = 3;

/**
 * Runs the publish-specific steps inside a transaction:
 * 1. Hash-check to reject no-op publishes
 * 2. Update the page row with published content + hash
 * 3. Create a PageHistory snapshot
 * 4. Prune old versions beyond MAX_VERSIONS
 * 5. Bump topic curr_version
 *
 * Vector store sync must happen BEFORE calling this (outside the tx)
 * because it makes external HTTP calls that shouldn't hold a DB tx open.
 */
async function publishPageWithHistory(
  pageId: number,
  topicId: number,
  content: object,
  contentText: string,
  vectorFileId: string | null,
  userId: number | undefined,
  nextVersion: number,
) {
  // Use both plain-text and full TipTap JSON hashes:
  // - plain-text keeps backwards compatibility with older `content_hash` values
  // - JSON hash lets republishing older versions work even if formatting differs
  const newPlainHash = hashText(contentText);
  const newJsonHash = hashText(JSON.stringify(content));

  await prisma.$transaction(async (tx) => {
    const current = await tx.page.findUnique({
      where: { id: pageId },
      select: { content_hash: true, content_text: true },
    });

    const currentStoredHash = current?.content_hash ?? null;
    const currentPlainHash = current?.content_text
      ? hashText(current.content_text)
      : null;

    const isNoOp =
      // If the DB already has a hash, compare against either representation.
      (currentStoredHash !== null &&
        (currentStoredHash === newJsonHash ||
          currentStoredHash === newPlainHash)) ||
      // Back-compat: if content_hash is null/missing, fall back to plain-text hash.
      (currentStoredHash === null && currentPlainHash === newPlainHash);

    if (isNoOp) {
      throw new Error("No changes to publish.");
    }

    await tx.page.update({
      where: { id: pageId },
      data: {
        content_json: content,
        draft_content_json: content,
        content_html: null,
        content_text: contentText,
        content_hash: newJsonHash,
        vector_file_id: vectorFileId,
        is_published: true,
        updated_at: new Date(),
      },
    });

    // Reset completion progress for this page after a publish update.
    await tx.studentPageProgress.deleteMany({
      where: { page_id: pageId },
    });

    const createdBy = userId ?? 0;

    await tx.pageHistory.create({
      data: {
        page_id: pageId,
        version_number: nextVersion,
        content_json: content,
        content_html: null,
        content_text: contentText,
        created_by: createdBy,
      },
    });

    const oldVersions = await tx.pageHistory.findMany({
      where: { page_id: pageId },
      orderBy: { created_at: "desc" },
      skip: MAX_VERSIONS,
      select: { id: true },
    });

    if (oldVersions.length > 0) {
      await tx.pageHistory.deleteMany({
        where: { id: { in: oldVersions.map((v) => v.id) } },
      });
    }

    const updatedTopic = await tx.topic.update({
      where: { id: topicId },
      data: { curr_version: { increment: 1 } },
      select: { curr_version: true },
    });

    const previousVersion = Math.max(updatedTopic.curr_version - 1, 1);
    await tx.topicFeedback.deleteMany({
      where: {
        topic_id: topicId,
        curr_version: { notIn: [updatedTopic.curr_version, previousVersion] },
      },
    });
  });

  // Refresh topic summary after successful publish/republish.
  try {
    await regenerateTopicSummary(topicId);
  } catch (err) {
    logger.warn({ err, topicId }, "Failed to regenerate topic summary");
  }
}

const SAFE_FILENAME_RE = /^[\w\-.]+$/;

/** Extracts basename from a URL and validates it contains no path-traversal characters. */
function safeBaseName(url: string): string {
  const name = path.basename(url);
  if (!SAFE_FILENAME_RE.test(name)) {
    throw new Error(`Unsafe filename rejected: ${name}`);
  }
  return name;
}

function extractImagesFromTiptap(content: any, depth = 0): string[] {
  if (depth > 50 || !content || typeof content !== "object") return [];

  const images: string[] = [];

  if (content.type === "image" && typeof content.attrs?.src === "string") {
    images.push(content.attrs.src);
  }

  if (Array.isArray(content.content)) {
    for (const child of content.content) {
      images.push(...extractImagesFromTiptap(child, depth + 1));
    }
  }

  return images;
}

// Rewrites image src attributes in TipTap JSON from one URL prefix to another.
function rewriteContentImageUrls(content: any, fromPrefix: string, toPrefix: string, depth = 0): any {
  if (depth > 50 || !content) return content;
  if (content.type === "image" && typeof content.attrs?.src === "string" && content.attrs.src.startsWith(fromPrefix)) {
    return { ...content, attrs: { ...content.attrs, src: content.attrs.src.replace(fromPrefix, toPrefix) } };
  }
  if (Array.isArray(content.content)) {
    return { ...content, content: content.content.map((c: any) => rewriteContentImageUrls(c, fromPrefix, toPrefix, depth + 1)) };
  }
  return content;
}

// Copies draft images referenced in content to a version folder and updates URLs in content.
async function promoteImagesToVersion(pageId: number, nextVersion: number, content: any): Promise<any> {
  const draftPrefix = `/uploads/page_${pageId}/draft/`;
  const versionPrefix = `/uploads/page_${pageId}/version_${nextVersion}/`;
  const draftDir = path.join(process.cwd(), "public", "uploads", `page_${pageId}`, "draft");
  const versionDir = path.join(process.cwd(), "public", "uploads", `page_${pageId}`, `version_${nextVersion}`);

  const draftImages = extractImagesFromTiptap(content).filter((url) => url.startsWith(draftPrefix));
  if (draftImages.length === 0) return content;

  await fs.mkdir(versionDir, { recursive: true });
  await Promise.all(
    draftImages.map((imageUrl) => {
      const fileName = safeBaseName(imageUrl);
      return fs.copyFile(path.join(draftDir, fileName), path.join(versionDir, fileName));
    }),
  );

  return rewriteContentImageUrls(content, draftPrefix, versionPrefix);
}

// Deletes files in the draft folder that are not referenced in the given content.
async function cleanDraftFolder(pageId: number, content: any) {
  const draftDir = path.join(process.cwd(), "public", "uploads", `page_${pageId}`, "draft");
  const stats = await fs.stat(draftDir).catch(() => null);
  if (!stats?.isDirectory()) return;

  const referencedImages = new Set(extractImagesFromTiptap(content));
  const files = await fs.readdir(draftDir);
  const unreferenced = files.filter(
    (fileName) => !referencedImages.has(`/uploads/page_${pageId}/draft/${fileName}`),
  );
  await Promise.all(
    unreferenced.map((fileName) =>
      fs.unlink(path.join(draftDir, fileName)).catch((err) =>
        logger.error({ err }, `Failed to delete draft image: ${fileName}`),
      ),
    ),
  );
}

// Removes version folders on disk whose PageHistory rows have been pruned.
async function cleanOrphanedVersionFolders(pageId: number) {
  const pageDir = path.join(process.cwd(), "public", "uploads", `page_${pageId}`);
  const stats = await fs.stat(pageDir).catch(() => null);
  if (!stats?.isDirectory()) return;

  const rows = await prisma.pageHistory.findMany({
    where: { page_id: pageId },
    select: { version_number: true },
  });
  const keepVersions = new Set(rows.map((r) => r.version_number));

  const entries = await fs.readdir(pageDir, { withFileTypes: true });
  const orphaned = entries.filter((entry) => {
    if (!entry.isDirectory()) return false;
    const match = entry.name.match(/^version_(\d+)$/);
    return match ? !keepVersions.has(parseInt(match[1], 10)) : false;
  });
  await Promise.all(
    orphaned.map((entry) =>
      fs.rm(path.join(pageDir, entry.name), { recursive: true, force: true }).catch((err) =>
        logger.error({ err }, `Failed to delete orphaned version folder: ${entry.name}`),
      ),
    ),
  );
}

// Returns the next version number for a page (max existing + 1).
async function getNextVersionNumber(pageId: number): Promise<number> {
  const latest = await prisma.pageHistory.findFirst({
    where: { page_id: pageId },
    orderBy: { version_number: "desc" },
    select: { version_number: true },
  });
  return (latest?.version_number ?? 0) + 1;
}

// Runs all publish-time file-system and DB steps:
// promotes draft images → version_N/, calls publishPageWithHistory,
// rolls back the version folder on failure, then prunes orphaned version folders.
async function publishWithFileManagement(
  pageId: number,
  topicId: number,
  content: any,
  userId: number | undefined,
): Promise<void> {
  const contentText = extractTextWithLatex(content);
  const vectorFileId = contentText
    ? await openaiVectorStore.syncPageToVectorStore(pageId, contentText)
    : null;
  const nextVersion = await getNextVersionNumber(pageId);
  const promotedContent = await promoteImagesToVersion(pageId, nextVersion, content);
  try {
    await publishPageWithHistory(
      pageId, topicId, promotedContent as object, contentText, vectorFileId, userId, nextVersion,
    );
  } catch (err) {
    const versionDir = path.join(process.cwd(), "public", "uploads", `page_${pageId}`, `version_${nextVersion}`);
    await fs.rm(versionDir, { recursive: true, force: true }).catch(() => {});
    throw err;
  }
  await cleanOrphanedVersionFolders(pageId);
}

/**
 * Restores a published version as the current draft.
 * - Clears the draft folder and replaces it with copies of the version's images.
 * - Rewrites image URLs in content from version_<N> → draft.
 * - Saves the rewritten content as draft_content_json.
 * - Returns the rewritten content for the editor to load.
 *
 * Edge cases handled:
 * - Version has no images → draft folder cleared, content saved as-is (no URL rewrite needed)
 * - Version folder missing on disk → copy skipped, URL rewrite still applied (old flat-path images unaffected)
 * - Individual file copy failure → logged, restore continues (partial copy is better than full abort)
 * - DB update failure → error returned, draft folder already modified (acceptable; next restore/save fixes it)
 */
export async function restoreDraftFromVersion(
  pageId: number,
  versionNumber: number,
): Promise<{ success: true; content: object } | { success: false; error: string }> {
  try {
    const history = await prisma.pageHistory.findUnique({
      where: { page_id_version_number: { page_id: pageId, version_number: versionNumber } },
      select: { content_json: true },
    });
    if (!history?.content_json) return { success: false, error: "Version not found" };

    const content = history.content_json as any;

    // Wipe draft folder entirely — restore replaces it with the chosen version's assets
    const draftDir = path.join(process.cwd(), "public", "uploads", `page_${pageId}`, "draft");
    await fs.rm(draftDir, { recursive: true, force: true });
    await fs.mkdir(draftDir, { recursive: true });

    // Copy version images to draft folder (only images stored under version_<N>/)
    const versionPrefix = `/uploads/page_${pageId}/version_${versionNumber}/`;
    const draftPrefix = `/uploads/page_${pageId}/draft/`;
    const versionDir = path.join(process.cwd(), "public", "uploads", `page_${pageId}`, `version_${versionNumber}`);

    const versionImages = extractImagesFromTiptap(content).filter((url) => url.startsWith(versionPrefix));

    // Check if version folder actually exists before attempting copies
    const versionDirExists = (await fs.stat(versionDir).catch(() => null))?.isDirectory() ?? false;

    if (versionImages.length > 0 && versionDirExists) {
      await Promise.all(
        versionImages.map((imageUrl) => {
          const fileName = safeBaseName(imageUrl);
          return fs.copyFile(
            path.join(versionDir, fileName),
            path.join(draftDir, fileName),
          ).catch((err) =>
            logger.warn({ err, fileName }, "restoreDraftFromVersion: could not copy image, continuing"),
          );
        }),
      );
    }

    // Rewrite version URLs → draft URLs in content (no-op if no version images)
    const draftContent = versionImages.length > 0
      ? rewriteContentImageUrls(content, versionPrefix, draftPrefix)
      : content;

    await prisma.page.update({
      where: { id: pageId },
      data: { draft_content_json: draftContent, updated_at: new Date() },
    });

    return { success: true, content: draftContent };
  } catch (err) {
    logger.error({ err }, "restoreDraftFromVersion error");
    return { success: false, error: err instanceof Error ? err.message : "Restore failed" };
  }
}

export async function saveDocument(
  input: SaveDocumentInput,
): Promise<SaveDocumentResult> {
  const parsed = saveDocumentSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.message };
  }

  const { pageId, topicId, content, metadata, publish, userId } = parsed.data;
  const isPublish = publish === true;

  // Path 1: Create new page by topicId
  if (topicId && !pageId) {
    try {
      const createResult = await createPage(topicId);
      if (!createResult.success) {
        return { success: false, error: createResult.error };
      }
      if (!createResult.pageId) {
        return { success: false, error: "Page creation failed" };
      }
      const newPageId = createResult.pageId;

      if (isPublish) {
        await publishWithFileManagement(newPageId, topicId, content, userId);
      } else {
        await prisma.page.update({
          where: { id: newPageId },
          data: { draft_content_json: content as object, updated_at: new Date() },
        });
        await cleanDraftFolder(newPageId, content);
      }

      revalidatePath("/superadmin/contentManagement");
      revalidatePath("/admin/contentManagement");
      return { success: true, pageId: newPageId };
    } catch (err) {
      logger.error({ err }, "saveDocument (create by topicId) error");
      return {
        success: false,
        error: err instanceof Error ? err.message : "Failed to create and save page",
      };
    }
  }

  // Path 2: Update existing page by pageId
  if (pageId) {
    try {
      const page = await prisma.page.findUnique({ where: { id: pageId } });
      if (!page) {
        return { success: false, error: "Page not found" };
      }

      if (isPublish) {
        await publishWithFileManagement(pageId, page.topic_id, content, userId);
      } else {
        await prisma.page.update({
          where: { id: pageId },
          data: { draft_content_json: content as object, updated_at: new Date() },
        });
        await cleanDraftFolder(pageId, content);
      }

      return { success: true, pageId };
    } catch (err) {
      logger.error({ err }, "saveDocument (by pageId) error");
      return {
        success: false,
        error: err instanceof Error ? err.message : "Failed to save document",
      };
    }
  }

  // Path 3: Find page by metadata
  const meta = metadata;
  if (
    meta &&
    meta.grade != null &&
    meta.subject &&
    meta.chapter != null &&
    meta.pageNumber != null
  ) {
    try {
      const page = await prisma.page.findFirst({
        where: {
          page_order: meta.pageNumber,
          topic: {
            title: meta.chapter,
            chapter: {
              is: {
                book: {
                  ...(meta.textbookName && { title: meta.textbookName }),
                  class_subject: {
                    class_id: meta.grade,
                    subject: { name: meta.subject },
                  },
                },
              },
            },
          },
        },
      });
      if (!page) {
        return {
          success: false,
          error: "No page found for this metadata. Create the page first.",
        };
      }

      if (isPublish) {
        await publishWithFileManagement(page.id, page.topic_id, content, userId);
      } else {
        await prisma.page.update({
          where: { id: page.id },
          data: { draft_content_json: content as object, updated_at: new Date() },
        });
        await cleanDraftFolder(page.id, content);
      }

      return { success: true, pageId: page.id };
    } catch (err) {
      logger.error({ err }, "saveDocument (by metadata) error");
      return {
        success: false,
        error: err instanceof Error ? err.message : "Failed to save document",
      };
    }
  }

  return {
    success: false,
    error:
      "Provide pageId, topicId (to create new page), or metadata with grade, subject, chapter, pageNumber (to update existing page)",
  };
}
