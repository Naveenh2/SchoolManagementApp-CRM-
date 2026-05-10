import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth/auth";
import { openaiVectorStore } from "@/lib/ai/openai-vector-store";
import { openai } from "@/lib/ai/openai";
import { checkAndUpdateChatLimit } from "@/lib/ai/chat-limit";
import { logger } from "@/lib/logger";
import {
  TOPIC_CHAT_RAG_EMPTY_MESSAGE,
  TOPIC_CHAT_RAG_GENERATION_EMPTY_FALLBACK,
  RAG_RESPONSE_QUOTA_CONSUMED_HEADER,
  RAG_COMPLETION_TEMPERATURE,
  buildStrictRagInstructions,
} from "@/lib/ai/rag-messages";
import type { Prisma } from "@prisma/client";

const OPENAI_MODEL = process.env.OPENAI_MODEL ?? "gpt-4o";

type ChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  time: string;
};

type ChatPayload = {
  message?: string;
  conversationId?: string;
  topicId?: number | string;
  type?: string;
};

function isChatHistory(value: unknown): value is { messages: ChatMessage[] } {
  if (!value || typeof value !== "object") return false;
  const maybe = value as { messages?: unknown };
  if (!Array.isArray(maybe.messages)) return false;
  return maybe.messages.every((msg) => {
    if (!msg || typeof msg !== "object") return false;
    const m = msg as { role?: unknown; content?: unknown; id?: unknown; time?: unknown };
    return (
      (m.role === "user" || m.role === "assistant" || m.role === "system") &&
      typeof m.content === "string" &&
      typeof m.id === "string" &&
      typeof m.time === "string"
    );
  });
}

/**
 * POST /api/chat
 * Topic summary: read-only `topic.summary` (generated in CMS on publish).
 * Regular chat: topic-scoped vector RAG + OpenAI Responses.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getAuthUser();
    if (!session || !session.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as ChatPayload;
    const { message, conversationId, topicId, type } = body;
    const parsedTopicId =
      topicId !== undefined && topicId !== null ? Number(topicId) : undefined;
    const parsedMessage = typeof message === "string" ? message : "";

    // Redundancy: If message is "Summarize topic", force type to "summary"
    const isExtractingSummary =
      type === "summary" || parsedMessage === "Summarize topic";

    // 1. Topic summary — DB only (regenerated in CMS when pages are published)
    if (isExtractingSummary && parsedTopicId) {
      const topic = await prisma.topic.findUnique({
        where: { id: parsedTopicId },
        select: { summary: true },
      });

      if (!topic) return NextResponse.json({ error: "Topic not found" }, { status: 404 });

      return NextResponse.json({
        content: topic.summary,
        cached: Boolean(topic.summary),
      });
    }

    // 2. Handle Regular Chat (strict topic-scoped vector RAG only)
    if (!conversationId) return NextResponse.json({ error: "Conversation ID required" }, { status: 400 });

    if (
      parsedTopicId === undefined ||
      !Number.isFinite(parsedTopicId) ||
      parsedTopicId <= 0
    ) {
      return NextResponse.json({ error: "Topic is required for chat." }, { status: 400 });
    }

    const conversation = await prisma.chatConversation.findUnique({
      where: { id: conversationId, userId: session.userId }
    });

    if (!conversation) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });

    const limitResult = await checkAndUpdateChatLimit(session.userId);
    if (!limitResult.allowed) {
      return NextResponse.json({ error: limitResult.error }, { status: 403 });
    }

    const history = isChatHistory(conversation.content)
      ? conversation.content.messages
      : [];

    let context = "";
    try {
      const searchResults = await openaiVectorStore.searchSimilarDocuments(
        parsedMessage, 3, { topicId: parsedTopicId },
      );
      context = searchResults
        .filter((r) => r.content.trim().length > 0)
        .map((r) => r.content)
        .join("\n---\n");
    } catch (err) {
      logger.warn({ err }, "Vector search failed");
    }

    const mathFormatting =
      "For mathematics, use LaTeX in Markdown: inline math as $x^2$, display on its own line as $$\\sum_{i=1}^n i$$. Prefer dollar delimiters over square brackets for equations.";

    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userTurn: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: parsedMessage,
      time: timeNow,
    };

    if (!context.trim()) {
      const encoder = new TextEncoder();
      const outText = TOPIC_CHAT_RAG_EMPTY_MESSAGE;
      const assistantTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const emptyStream = new ReadableStream({
        async start(controller) {
          controller.enqueue(encoder.encode(outText));
          const updatedMessages: ChatMessage[] = [
            ...history,
            userTurn,
            {
              id: (Date.now() + 1).toString(),
              role: "assistant",
              content: outText,
              time: assistantTime,
            },
          ];
          await prisma.chatConversation.update({
            where: { id: conversationId },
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
          [RAG_RESPONSE_QUOTA_CONSUMED_HEADER]: "1",
        },
      });
    }

    const strictScope = buildStrictRagInstructions(
      "the excerpts in Context below (this topic’s published material only)",
      TOPIC_CHAT_RAG_EMPTY_MESSAGE,
    );
    const vagueRequestHint =
      "Short questions are valid: if the student asks vaguely for “an equation”, “a formula”, or “an example” and the Context contains a good match, answer from that material. Do not refuse solely because the question is brief.";
    const instructions = `You are a topic tutor for Prepdha School. You only explain what appears in the supplied material. ${mathFormatting}\n\n${vagueRequestHint}\n\n${strictScope}\n\nContext:\n${context}`;

    const input: ChatMessage[] = [...history, userTurn];

    const stream = openai.responses.stream({
      model: OPENAI_MODEL,
      instructions,
      input: input.map(msg => ({ role: msg.role, content: msg.content })),
      temperature: RAG_COMPLETION_TEMPERATURE,
      max_output_tokens: 1200,
    });

    const encoder = new TextEncoder();
    const customStream = new ReadableStream({
      async start(controller) {
        let fullText = "";
        try {
          for await (const event of stream) {
            if (event.type === "response.output_text.delta") {
              const chunkText = event.delta;
              fullText += chunkText;
              controller.enqueue(encoder.encode(chunkText));
            }
          }

          if (!fullText.trim()) {
            fullText = TOPIC_CHAT_RAG_GENERATION_EMPTY_FALLBACK;
            controller.enqueue(encoder.encode(fullText));
          }

          const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const updatedMessages: ChatMessage[] = [
            ...history,
            { id: Date.now().toString(), role: "user", content: parsedMessage, time },
            { id: (Date.now() + 1).toString(), role: "assistant", content: fullText, time },
          ];
          await prisma.chatConversation.update({
            where: { id: conversationId },
            data: {
              content: { messages: updatedMessages } as Prisma.InputJsonValue,
              updatedAt: new Date()
            }
          });
          logger.info(`Saved ${updatedMessages.length} messages to conversation ${conversationId}`);
          controller.close();
        } catch (err) {
          logger.error({ err }, "Chat streaming error in start()");
          controller.error(err);
        }
      }
    });

    return new Response(customStream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
        [RAG_RESPONSE_QUOTA_CONSUMED_HEADER]: "1",
      },
    });
  } catch (error: unknown) {
    const err = error as {
      message?: string;
      status?: number;
      statusText?: string;
      errorDetails?: unknown;
    };
    console.error("Chat API Error Detailed:", {
      message: err.message,
      status: err.status,
      statusText: err.statusText,
      details: err.errorDetails
    });

    return NextResponse.json(
      { error: err.message || "Internal Server Error" },
      { status: err.status || 500 }
    );
  }
}