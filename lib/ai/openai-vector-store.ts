import OpenAI from "openai";
import { prisma } from "../prisma";
import { getRagScoreThreshold } from "@/lib/ai/rag-messages";
import { logger } from "@/lib/logger";
import { resolveOpenAIVectorStoreName } from "@/lib/ai/vector-store-config";

export { resolveOpenAIVectorStoreName } from "@/lib/ai/vector-store-config";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

type VectorSearchScope = {
  topicId?: number;
  chapterId?: number;
  bookId?: number;
  bookIds?: number[];
  classSubjectIds?: number[];
};

export type VectorSearchHit = {
  fileId: string;
  content: string;
  similarity: number;
  pageId?: number;
  topicId?: number;
  bookId?: number;
  bookTitle?: string;
  chapterTitle?: string;
  topicTitle?: string;
};

function parseVectorAttributes(
  attrs: Record<string, string | number | boolean> | null | undefined,
): Pick<
  VectorSearchHit,
  "pageId" | "topicId" | "bookId" | "bookTitle" | "chapterTitle" | "topicTitle"
> {
  if (!attrs || typeof attrs !== "object") return {};
  const num = (key: string): number | undefined => {
    const v = attrs[key];
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string") {
      const n = parseInt(v, 10);
      return Number.isFinite(n) ? n : undefined;
    }
    return undefined;
  };
  const str = (key: string): string | undefined => {
    const v = attrs[key];
    if (typeof v === "string" && v.trim()) return v;
    if (typeof v === "number") return String(v);
    return undefined;
  };
  return {
    pageId: num("page_id"),
    topicId: num("topic_id"),
    bookId: num("book_id"),
    bookTitle: str("book_title"),
    chapterTitle: str("chapter_title"),
    topicTitle: str("topic_title"),
  };
}

class OpenAIVectorStoreService {
  private vectorStoreId: string | null = null;

  async initializeVectorStore(): Promise<string> {
    try {
      if (this.vectorStoreId) {
        return this.vectorStoreId;
      }

      const storeName = resolveOpenAIVectorStoreName();

      const existingStores = await openai.vectorStores.list({ limit: 100 });
      const existingStore = existingStores.data.find(
        (store) => store.name === storeName,
      );

      if (existingStore) {
        this.vectorStoreId = existingStore.id;
        logger.info(
          { openaiVectorStoreName: storeName, openaiVectorStoreId: existingStore.id },
          "OpenAI vector store (existing)",
        );
        return existingStore.id;
      }

      const vectorStore = await openai.vectorStores.create({
        name: storeName,
        expires_after: {
          anchor: "last_active_at",
          days: 30,
        },
      });

      this.vectorStoreId = vectorStore.id;
      logger.info(
        { openaiVectorStoreName: storeName, openaiVectorStoreId: vectorStore.id },
        "OpenAI vector store (created)",
      );
      return vectorStore.id;
    } catch (error) {
      throw new Error(`Failed to initialize vector store: ${error}`);
    }
  }

  async syncPageToVectorStore(pageId: number, contentText: string): Promise<string | null> {
    try {
      if (!process.env.OPENAI_API_KEY) {
        return null;
      }

      const vectorStoreId = await this.initializeVectorStore();

      const page = await prisma.page.findUnique({
        where: { id: pageId },
        select: {
          vector_file_id: true,
          page_order: true,
          topic_id: true,
          topic: {
            select: {
              chapter_id: true,
              title: true,
              chapter: {
                select: {
                  id: true,
                  title: true,
                  book_id: true,
                  book: { select: { id: true, title: true, class_subject_id: true } },
                },
              },
            },
          },
        },
      });

      if (!page) throw new Error(`Page ${pageId} not found`);

      if (page.vector_file_id) {
        try {
          await (openai as any).vectorStores.files.delete(vectorStoreId, page.vector_file_id);
          await openai.files.delete(page.vector_file_id);
        } catch (delError) {
          logger.error({ err: delError }, `Could not delete old file ${page.vector_file_id}`);
        }
      }

      const filename = `page-${pageId}-${Date.now()}.txt`;
      const file = await openai.files.create({
        file: await OpenAI.toFile(Buffer.from(contentText, "utf-8"), filename, {
          type: "text/plain",
        }),
        purpose: "assistants",
      });

      await (openai as any).vectorStores.files.create(vectorStoreId, {
        file_id: file.id,
        attributes: {
          page_id: pageId,
          page_order: page.page_order ?? 0,
          topic_id: page.topic_id,
          chapter_id: page.topic.chapter_id,
          book_id: page.topic.chapter.book_id,
          class_subject_id: page.topic.chapter.book.class_subject_id,
          topic_title: page.topic.title,
          chapter_title: page.topic.chapter.title,
          book_title: page.topic.chapter.book.title,
        },
      });

      return file.id;
    } catch (error) {
      logger.error({ err: error }, `Error syncing page ${pageId} to vector store`);
      return null;
    }
  }

  async searchSimilarDocuments(
    query: string,
    limit = 5,
    scope?: VectorSearchScope,
  ): Promise<VectorSearchHit[]> {
    try {
      const vectorStoreId = await this.initializeVectorStore();
      const scoreThreshold = getRagScoreThreshold();

      const searchPayload: {
        query: string;
        max_num_results: number;
        filters?: unknown;
        ranking_options?: { ranker: string; score_threshold: number };
      } = {
        query,
        max_num_results: Math.min(Math.max(limit, 1), 50),
        ...(scoreThreshold > 0
          ? {
              ranking_options: {
                ranker: "auto",
                score_threshold: scoreThreshold,
              },
            }
          : {}),
      };

      const andFilters: Array<Record<string, unknown>> = [];
      if (scope?.topicId) andFilters.push({ type: "eq", key: "topic_id", value: scope.topicId });
      if (scope?.chapterId) andFilters.push({ type: "eq", key: "chapter_id", value: scope.chapterId });
      if (scope?.bookId) andFilters.push({ type: "eq", key: "book_id", value: scope.bookId });

      if (scope?.bookIds?.length) {
        const ids = [...new Set(scope.bookIds)].filter((id) => Number.isInteger(id));
        if (ids.length === 1) {
          andFilters.push({ type: "eq", key: "book_id", value: ids[0] });
        } else if (ids.length > 1) {
          andFilters.push({
            type: "or",
            filters: ids.map((id) => ({ type: "eq", key: "book_id", value: id })),
          });
        }
      }

      if (scope?.classSubjectIds?.length) {
        const ids = [...new Set(scope.classSubjectIds)].filter((id) => Number.isInteger(id));
        if (ids.length === 1) {
          andFilters.push({ type: "eq", key: "class_subject_id", value: ids[0] });
        } else if (ids.length > 1) {
          andFilters.push({
            type: "or",
            filters: ids.map((id) => ({ type: "eq", key: "class_subject_id", value: id })),
          });
        }
      }

      if (andFilters.length === 1) {
        searchPayload.filters = andFilters[0];
      } else if (andFilters.length > 1) {
        searchPayload.filters = { type: "and", filters: andFilters };
      }

      let searchResults: { data: unknown[] };
      try {
        searchResults = await (openai as any).vectorStores.search(vectorStoreId, searchPayload);
      } catch (rankErr) {
        if (scoreThreshold > 0 && searchPayload.ranking_options) {
          const { ranking_options: _ro, ...withoutRank } = searchPayload;
          logger.warn({ err: rankErr }, "Vector search with ranking_options failed, retrying without score_threshold");
          searchResults = await (openai as any).vectorStores.search(vectorStoreId, withoutRank);
        } else {
          throw rankErr;
        }
      }

      const mapped = (searchResults.data as any[])
        .map((result) => {
          const textParts = Array.isArray(result.content)
            ? result.content
                .map((chunk: any) => chunk?.text ?? "")
                .filter((t: string) => typeof t === "string" && t.length > 0)
            : [];

          const meta = parseVectorAttributes(result.attributes);
          const score =
            typeof result.score === "number" && Number.isFinite(result.score)
              ? result.score
              : Number.NaN;
          return {
            fileId: typeof result.file_id === "string" ? result.file_id : "",
            content: textParts.join("\n"),
            similarity: score,
            ...meta,
          } satisfies VectorSearchHit;
        })
        .filter((r) => {
          if (!r.content.length || !r.fileId) return false;
          if (!Number.isFinite(r.similarity)) return true;
          return r.similarity >= scoreThreshold;
        });

      return mapped.slice(0, limit);
    } catch (error) {
      logger.error({ err: error }, "Error searching vector store");
      return [];
    }
  }
}

function maxSimilarity(a: number, b: number): number {
  const fa = Number.isFinite(a);
  const fb = Number.isFinite(b);
  if (fa && fb) return Math.max(a, b);
  if (fa) return a;
  if (fb) return b;
  return Number.NaN;
}

export function mergeVectorSearchHitsByFile(hits: VectorSearchHit[]): VectorSearchHit[] {
  const map = new Map<string, VectorSearchHit>();
  for (const h of hits) {
    const key = h.fileId || `_anon_${map.size}`;
    const ex = map.get(key);
    if (!ex) {
      map.set(key, { ...h });
    } else {
      map.set(key, {
        ...ex,
        content: `${ex.content}\n\n${h.content}`.trim(),
        similarity: maxSimilarity(ex.similarity, h.similarity),
      });
    }
  }
  return [...map.values()];
}

export const openaiVectorStore = new OpenAIVectorStoreService();
