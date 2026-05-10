import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth/auth";
import { getMobileAuthUser } from "@/lib/auth/mobile-auth";
import { logger } from "@/lib/logger";
import {
  mergeVectorSearchHitsByFile,
  openaiVectorStore,
  resolveOpenAIVectorStoreName,
  type VectorSearchHit,
} from "@/lib/ai/openai-vector-store";
import {
  buildCitationLabel,
  filterCitationsUsedInAnswer,
  topicStudyHref,
  type DharaniCitation,
} from "@/lib/ai/dharani-citations";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { checkAndUpdateChatLimit } from "@/lib/ai/chat-limit";
import {
  DHARANI_RAG_EMPTY_MESSAGE,
  DHARANI_RAG_GENERATION_EMPTY_FALLBACK,
  RAG_RESPONSE_QUOTA_CONSUMED_HEADER,
  RAG_COMPLETION_TEMPERATURE,
  buildStrictRagInstructions,
  getRagScoreThreshold,
} from "@/lib/ai/rag-messages";
import OpenAI from "openai";
import type { Prisma } from "@prisma/client";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
const geminiModel = genAI.getGenerativeModel(
  { model: process.env.GEMINI_MODEL ?? "gemini-2.0-flash" },
  { apiVersion: "v1beta" },
);
const openai =
  process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim().length > 0
    ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
    : null;

type ChatMessage = {
  role: "user" | "assistant" | "system";
  content: string;
  citations?: DharaniCitation[];
};

type DharaniPayload = {
  message?: string;
  conversationId?: string;
};

function isCitationEntry(x: unknown): boolean {
  if (!x || typeof x !== "object") return false;
  const c = x as Record<string, unknown>;
  return typeof c.index === "number" && typeof c.label === "string";
}

function isChatHistory(value: unknown): value is { messages: ChatMessage[] } {
  if (!value || typeof value !== "object") return false;
  const maybe = value as { messages?: unknown };
  if (!Array.isArray(maybe.messages)) return false;
  return maybe.messages.every((msg) => {
    if (!msg || typeof msg !== "object") return false;
    const m = msg as { role?: unknown; content?: unknown; citations?: unknown };
    if (m.citations !== undefined) {
      if (!Array.isArray(m.citations) || !m.citations.every(isCitationEntry)) return false;
    }
    return (
      (m.role === "user" || m.role === "assistant" || m.role === "system") &&
      typeof m.content === "string"
    );
  });
}

function vectorHitsToContext(hits: VectorSearchHit[]): {
  context: string;
  citations: DharaniCitation[];
} {
  const merged = mergeVectorSearchHitsByFile(hits);
  const citations: DharaniCitation[] = [];
  const blocks: string[] = [];
  merged.forEach((hit, i) => {
    const index = i + 1;
    const label = buildCitationLabel({
      bookTitle: hit.bookTitle,
      chapterTitle: hit.chapterTitle,
      topicTitle: hit.topicTitle,
    });
    citations.push({
      index,
      label,
      pageId: hit.pageId,
      topicId: hit.topicId,
      href: hit.topicId ? topicStudyHref(hit.topicId) : undefined,
    });
    blocks.push(`### Source [${index}] — ${label}\n${hit.content}`);
  });
  return { context: blocks.join("\n\n---\n\n"), citations };
}

async function* geminiStream(
  history: ChatMessage[],
  systemInstruction: string,
  parsedMessage: string,
): AsyncGenerator<string> {
  const chat = geminiModel.startChat({
    history: history
      .filter((msg) => msg.role !== "system")
      .map((msg) => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }],
      })),
    generationConfig: {
      maxOutputTokens: 1500,
      temperature: RAG_COMPLETION_TEMPERATURE,
    },
  });

  const stream = await chat.sendMessageStream(
    `System Instruction: ${systemInstruction}\n\nStudent Question: ${parsedMessage}`,
  );

  for await (const chunk of stream.stream) {
    const text = chunk.text();
    if (text) yield text;
  }
}

async function* openAiStream(
  history: ChatMessage[],
  systemInstruction: string,
  parsedMessage: string,
): AsyncGenerator<string> {
  if (!openai) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: "system", content: systemInstruction },
    ...history
      .filter((msg) => msg.role !== "system")
      .map((msg): OpenAI.Chat.Completions.ChatCompletionMessageParam => {
        if (msg.role === "assistant") {
          return { role: "assistant", content: msg.content };
        }
        return { role: "user", content: msg.content };
      }),
    { role: "user", content: parsedMessage },
  ];

  const stream = await openai.chat.completions.create({
    model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    messages,
    stream: true,
    temperature: RAG_COMPLETION_TEMPERATURE,
    max_tokens: 1500,
  });

  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content ?? "";
    if (text) yield text;
  }
}

type UserScope = {
  classSubjectIds: number[];
};

/**
 * Resolves the class-subject and book scope a user can access.
 */
async function getUserScope(userId: number, role: string): Promise<UserScope> {
  if (role === "superadmin") {
    const allClassSubjects = await prisma.classSubject.findMany({ select: { id: true } });
    return {
      classSubjectIds: allClassSubjects.map((cs) => cs.id),
    };
  }

  const links = await prisma.userClassSubject.findMany({
    where: { user_id: userId },
    select: {
      class_subject_id: true,
    },
  });

  const classSubjectIds = links.map((l) => l.class_subject_id);
  return {
    classSubjectIds: [...new Set(classSubjectIds)],
  };
}

/**
 * POST /api/dharani-ai
 * RAG over the vector store filtered by the user's class subjects (`class_subject_id`).
 * Each user message consumes one chat quota (free slot or XP), including out-of-scope refusals
 * when retrieval returns no chunks (no LLM call, but still one “query”).
 */
export async function POST(req: NextRequest) {
  try {
    let session = await getAuthUser();
    if (!session || !session.userId) {
      session = await getMobileAuthUser(req);
    }
    
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as DharaniPayload;
    const { message, conversationId } = body;
    const parsedMessage = typeof message === "string" ? message.trim() : "";

    if (!parsedMessage) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const { classSubjectIds } = await getUserScope(session.userId, session.role);
    if (!classSubjectIds.length) {
      return NextResponse.json(
        { error: "No class subjects assigned. Contact your school admin." },
        { status: 403 },
      );
    }

    const limitResult = await checkAndUpdateChatLimit(session.userId);
    if (!limitResult.allowed) {
      return NextResponse.json({ error: limitResult.error }, { status: 403 });
    }

    let activeConversationId = conversationId;

    if (!activeConversationId) {
      const conversation = await prisma.chatConversation.create({
        data: {
          userId: session.userId,
          title: parsedMessage.slice(0, 80),
          topic: null,
          content: { messages: [] } as Prisma.InputJsonValue,
        },
      });
      activeConversationId = conversation.id;
    }

    const conversation = await prisma.chatConversation.findUnique({
      where: { id: activeConversationId, userId: session.userId },
    });

    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    const history = isChatHistory(conversation.content)
      ? conversation.content.messages
      : [];

    let searchHits: VectorSearchHit[] = [];
    try {
      const searchResults = await openaiVectorStore.searchSimilarDocuments(parsedMessage, 5, {
        classSubjectIds,
      });
      searchHits = searchResults.filter((h) => h.content.trim().length > 0);
    } catch (err) {
      logger.warn({ err }, "Dharani AI vector search failed");
    }

    if (searchHits.length === 0) {
      logger.warn(
        {
          userId: session.userId,
          openaiVectorStoreName: resolveOpenAIVectorStoreName(),
          nodeEnv: process.env.NODE_ENV,
          prepdhaVectorStoreMode: process.env.PREPDHA_VECTOR_STORE_MODE ?? null,
          classSubjectIds,
          ragScoreThreshold: getRagScoreThreshold(),
          queryPreview: parsedMessage.slice(0, 120),
        },
        "Dharani RAG: zero chunks (wrong store vs indexed data, class_subject mismatch, empty store, threshold too high, or search error)",
      );
      const encoder = new TextEncoder();
      const emptyStream = new ReadableStream({
        async start(controller) {
          const text = DHARANI_RAG_EMPTY_MESSAGE;
          controller.enqueue(encoder.encode(text));
          const assistantMsg: ChatMessage = {
            role: "assistant",
            content: text,
          };
          const updatedMessages: ChatMessage[] = [
            ...history,
            { role: "user", content: parsedMessage },
            assistantMsg,
          ];
          await prisma.chatConversation.update({
            where: { id: activeConversationId! },
            data: {
              content: { messages: updatedMessages } as Prisma.InputJsonValue,
              updatedAt: new Date(),
            },
          });
          controller.close();
        },
      });
      return new Response(emptyStream, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Transfer-Encoding": "chunked",
          "X-Conversation-Id": activeConversationId!,
          [RAG_RESPONSE_QUOTA_CONSUMED_HEADER]: "1",
        },
      });
    }

    const { context, citations } = vectorHitsToContext(searchHits);

    const mathFormatting = `For mathematics, use LaTeX in Markdown: inline math as $x^2$, display (own line) as $$\\int f(x)\\,dx$$. Do not wrap formulas in square brackets like [y = mx + b]—use dollar delimiters instead. Citation markers stay as plain [1], [2] only for source references.`;

    const strictScope = buildStrictRagInstructions(
      "the numbered curriculum excerpts below (your class subjects only)",
      DHARANI_RAG_EMPTY_MESSAGE,
    );
    const vagueRequestHint =
      "Short questions are valid: if the student asks vaguely for “an equation”, “a formula”, “an example”, or similar, and the excerpts contain relevant equations or examples, answer using those excerpts and cite them. Do not refuse solely because the question is brief.";
    const systemInstruction = `You are Dharani AI for Prepdha School. You only teach from the numbered sources below—not from general knowledge.\n\n${vagueRequestHint}\n\n${strictScope}\n\nCitation rules: use [1], [2], etc. only for claims grounded in those excerpts—never invent citation numbers.\n\n${mathFormatting}\n\n${context}`;

    let streamIterator: AsyncGenerator<string>;
    try {
      const geminiIterator = geminiStream(history, systemInstruction, parsedMessage);
      const first = await geminiIterator.next();
      async function* withFirst() {
        if (!first.done && first.value) yield first.value;
        for await (const chunk of geminiIterator) yield chunk;
      }
      streamIterator = withFirst();
    } catch (geminiErr) {
      logger.error({ err: geminiErr }, "Gemini Dharani failed, falling back to OpenAI");
      streamIterator = openAiStream(history, systemInstruction, parsedMessage);
    }

    const encoder = new TextEncoder();
    const customStream = new ReadableStream({
      async start(controller) {
        let fullText = "";
        try {
          for await (const chunkText of streamIterator) {
            fullText += chunkText;
            controller.enqueue(encoder.encode(chunkText));
          }

          if (!fullText.trim()) {
            fullText = DHARANI_RAG_GENERATION_EMPTY_FALLBACK;
            controller.enqueue(encoder.encode(fullText));
          }

          const usedCitations = filterCitationsUsedInAnswer(citations, fullText);
          const assistantMsg: ChatMessage = {
            role: "assistant",
            content: fullText,
            ...(usedCitations.length > 0 ? { citations: usedCitations } : {}),
          };
          const updatedMessages: ChatMessage[] = [
            ...history,
            { role: "user", content: parsedMessage },
            assistantMsg,
          ];
          await prisma.chatConversation.update({
            where: { id: activeConversationId },
            data: {
              content: { messages: updatedMessages } as Prisma.InputJsonValue,
              updatedAt: new Date(),
            },
          });
          controller.close();
        } catch (err) {
          logger.error({ err }, "Dharani AI streaming error");
          controller.error(err);
        }
      },
    });

    const streamHeaders: Record<string, string> = {
      "Content-Type": "text/plain; charset=utf-8",
      "Transfer-Encoding": "chunked",
      "X-Conversation-Id": activeConversationId!,
      [RAG_RESPONSE_QUOTA_CONSUMED_HEADER]: "1",
    };
    if (citations.length > 0) {
      streamHeaders["X-Dharani-Citations"] = Buffer.from(
        JSON.stringify(citations),
        "utf-8",
      ).toString("base64");
    }

    return new Response(customStream, {
      headers: streamHeaders,
    });
  } catch (error: unknown) {
    const err = error as { message?: string; status?: number };
    logger.error({ err: error }, "Dharani AI error");
    const errorMessage = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 },
    );
  }
}
