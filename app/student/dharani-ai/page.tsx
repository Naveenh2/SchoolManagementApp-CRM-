"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Bot,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  MessageSquarePlus,
  Send,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import Link from "next/link";
import { parseJsonSafe } from "@/lib/utils";
import { calculateQueryCost, DAILY_QUERY_LIMIT } from "@/lib/ai/config";
import { RAG_RESPONSE_QUOTA_CONSUMED_HEADER } from "@/lib/ai/rag-messages";
import {
  decodeDharaniCitationsHeader,
  filterCitationsUsedInAnswer,
  renumberDharaniCitationsForDisplay,
  type DharaniCitation,
} from "@/lib/ai/dharani-citations";
import { normalizeMarkdownMathForKatex } from "@/lib/markdown/normalize-math-for-katex";
import { useRouter } from "next/navigation";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  time: string;
  citations?: DharaniCitation[];
  /** True until the API response headers are received (shows “Finding sources…”). */
  sourcesLoading?: boolean;
};

type StoredMessage = {
  role: "user" | "assistant" | "system";
  content: string;
  citations?: DharaniCitation[];
};

type Conversation = {
  id: string;
  title: string;
  updatedAt: string;
  content?: {
    messages?: StoredMessage[];
  };
};

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/** Split "Book › Chapter › Topic" into a scannable primary (topic) + trail (book › chapter). */
function splitCitationLabel(label: string): { primary: string; secondary?: string } {
  const parts = label
    .split(" › ")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return { primary: label };
  if (parts.length === 1) return { primary: parts[0]! };
  return {
    primary: parts[parts.length - 1]!,
    secondary: parts.slice(0, -1).join(" › "),
  };
}

function DharaniSourcesPanel({
  messageId,
  citations,
  sourcesLoading,
  expanded,
  onToggle,
}: {
  messageId: string;
  citations?: DharaniCitation[];
  sourcesLoading?: boolean;
  expanded: boolean;
  onToggle: () => void;
}) {
  const listId = `dharani-sources-${messageId}`;

  if (sourcesLoading) {
    return (
      <section
        className="mt-3 rounded-xl border border-gray-200/90 bg-gray-50/95 px-3 py-2.5 shadow-sm"
        aria-label="Looking up syllabus sources"
      >
        <div className="flex items-center gap-2 text-xs text-gray-600">
          <BookOpen className="h-3.5 w-3.5 shrink-0 text-violet-500" aria-hidden />
          <span className="font-medium">Finding sources…</span>
        </div>
        <div className="mt-2.5 space-y-2" aria-hidden>
          <div className="h-2 w-[88%] animate-pulse rounded-full bg-gray-200/90" />
          <div className="h-2 w-[72%] animate-pulse rounded-full bg-gray-200/90" />
          <div className="h-2 w-[55%] animate-pulse rounded-full bg-gray-200/80" />
        </div>
      </section>
    );
  }

  if (!citations?.length) return null;

  return (
    <section
      className="mt-3 overflow-hidden rounded-xl border border-gray-200/90 bg-gray-50/95 shadow-sm"
      aria-label="Sources used in this answer"
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex min-h-[44px] w-full items-center gap-2 px-3 py-2.5 text-left transition-colors hover:bg-gray-100/90"
        aria-expanded={expanded}
        aria-controls={listId}
      >
        <BookOpen className="h-3.5 w-3.5 shrink-0 text-violet-600" aria-hidden />
        <span className="flex-1 text-xs font-semibold text-gray-800">
          Sources{" "}
          <span className="font-normal text-gray-500">({citations.length})</span>
        </span>
        {expanded ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-gray-500" aria-hidden />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-gray-500" aria-hidden />
        )}
      </button>
      {expanded ? (
        <ul
          id={listId}
          className="space-y-3 border-t border-gray-200/80 bg-white/70 px-3 py-3"
          role="list"
        >
          {citations.map((c) => {
            const { primary, secondary } = splitCitationLabel(c.label);
            return (
              <li key={c.index} className="flex gap-2.5 text-xs leading-snug">
                <span
                  className="mt-0.5 inline-flex h-6 min-w-[1.5rem] shrink-0 items-center justify-center rounded-md bg-violet-100 text-[11px] font-bold tabular-nums text-violet-800"
                  aria-hidden
                >
                  {c.index}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-gray-900">{primary}</div>
                  {secondary ? (
                    <div className="mt-0.5 text-[11px] text-gray-500">{secondary}</div>
                  ) : null}
                  {c.href ? (
                    <Link
                      href={c.href}
                      className="mt-1.5 inline-flex min-h-[36px] items-center gap-1 text-[11px] font-medium text-violet-700 underline-offset-2 hover:text-violet-900 hover:underline"
                    >
                      Open in syllabus
                      <ExternalLink className="h-3 w-3 shrink-0 opacity-80" aria-hidden />
                    </Link>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}

export default function DharaniAiPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [chatLimit, setChatLimit] = useState<{ remaining: number; beyondToday: number; nextCost: number } | null>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  /** Collapsed by default; keyed by message id. */
  const [sourcesExpanded, setSourcesExpanded] = useState<Record<string, boolean>>({});

  const quickPrompts = [
    "Explain this topic with a simple real-world example",
    "Ask me 3 practice questions",
    "Summarize this concept in 5 bullets",
  ];

  const scrollToEnd = () => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const el = chatScrollRef.current;
        if (!el) return;
        el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      });
    });
  };

  const toUiMessages = (stored: StoredMessage[] | undefined): ChatMessage[] => {
    if (!stored?.length) return [];
    return stored
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map((m, idx) => {
        const filtered =
          m.role === "assistant" && Array.isArray(m.citations) && m.citations.length > 0
            ? filterCitationsUsedInAnswer(m.citations as DharaniCitation[], m.content)
            : [];
        return {
          id: `${Date.now()}-${idx}`,
          role: m.role as "user" | "assistant",
          content: m.content,
          time: "",
          ...(filtered.length > 0 ? { citations: filtered } : {}),
        };
      });
  };

  const loadHistory = async () => {
    try {
      const res = await fetch("/api/conversations?scope=dharani");
      if (!res.ok) return;
      const data = await parseJsonSafe<Conversation[]>(res);
      setConversations(Array.isArray(data) ? data : []);
    } catch {
      // Keep the page usable even if history fetch fails.
    }
  };

  const loadChatLimit = async () => {
    try {
      const limitRes = await fetch("/api/chat/limit");
      const limitData = await parseJsonSafe<{ remaining: number; beyondToday: number; nextCost: number }>(limitRes);
      if (limitData) setChatLimit(limitData);
    } catch {
      // Ignore initial load failure
    }
  };

  useEffect(() => {
    loadHistory();
    loadChatLimit();
  }, []);

  const handleStartNewChat = () => {
    setConversationId(null);
    setMessages([]);
    setInput("");
  };

  const handleSelectConversation = async (conversation: Conversation) => {
    setConversationId(conversation.id);
    let msgs = toUiMessages(conversation.content?.messages);
    if (msgs.length === 0) {
      try {
        const res = await fetch(`/api/conversations/${conversation.id}`);
        if (res.ok) {
          const full = await parseJsonSafe<Conversation>(res);
          if (full?.content?.messages?.length) {
            msgs = toUiMessages(full.content.messages);
            setConversations((prev) =>
              prev.map((c) => (c.id === full.id ? { ...c, ...full } : c)),
            );
          }
        }
      } catch {
        // Keep empty; sidebar entry may be stale.
      }
    }
    setMessages(msgs);
    scrollToEnd();
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    setIsLoading(true);
    const userId = Date.now().toString();
    const aiId = (Date.now() + 1).toString();

    setMessages((prev) => [
      ...prev,
      { id: userId, role: "user", content: trimmed, time: nowTime() },
      { id: aiId, role: "assistant", content: "", time: nowTime(), sourcesLoading: true },
    ]);
    setInput("");
    scrollToEnd();

    try {
      const res = await fetch("/api/dharani-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          conversationId: conversationId ?? undefined,
        }),
      });

      if (!res.ok) {
        const errorData = await parseJsonSafe<{ error?: string }>(res);
        throw new Error(errorData?.error || "Failed to get response");
      }

      const headerConversationId = res.headers.get("X-Conversation-Id");
      if (headerConversationId) {
        setConversationId(headerConversationId);
      }

      const reader = res.body?.getReader();
      if (!reader) {
        throw new Error("No stream received");
      }

      const decoder = new TextDecoder();
      let fullText = "";
      const headerCitations = res.headers.get("X-Dharani-Citations");
      const parsedCitations = headerCitations
        ? decodeDharaniCitationsHeader(headerCitations)
        : [];
      const hasRetrievalCitations = parsedCitations.length > 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        fullText += decoder.decode(value, { stream: true });
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiId
              ? {
                  ...m,
                  content: fullText,
                  sourcesLoading: hasRetrievalCitations,
                  citations: undefined,
                }
              : m,
          ),
        );
      }

      const displayed =
        hasRetrievalCitations ? filterCitationsUsedInAnswer(parsedCitations, fullText) : [];
      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiId
            ? {
                ...m,
                content: fullText,
                sourcesLoading: false,
                citations: displayed.length > 0 ? displayed : undefined,
              }
            : m,
        ),
      );

      if (res.headers.get(RAG_RESPONSE_QUOTA_CONSUMED_HEADER) !== "0") {
        setChatLimit((prev) => {
          if (!prev) return prev;
          const newRemaining = prev.remaining > 0 ? prev.remaining - 1 : 0;
          const newBeyondToday = prev.remaining > 0 ? prev.beyondToday : prev.beyondToday + 1;
          const nextCost = newRemaining === 0 ? calculateQueryCost(newBeyondToday) : 0;
          return { remaining: newRemaining, beyondToday: newBeyondToday, nextCost };
        });
      }
      window.dispatchEvent(new CustomEvent("refresh-student-data"));
      router.refresh();

    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiId
            ? {
                ...m,
                content: `Sorry, I ran into an error: ${message}`,
                sourcesLoading: false,
                citations: undefined,
              }
            : m,
        ),
      );
      void loadChatLimit(); // Refresh actual limit after failure
    } finally {
      setIsLoading(false);
      void loadHistory();
      scrollToEnd();
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden bg-background">
      <div className="mx-auto flex h-full min-h-0 w-full min-w-0 max-w-6xl flex-1 flex-col overflow-hidden px-4 py-6 sm:px-6 sm:py-8">
        <div className="grid min-h-0 w-full flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm md:grid-cols-[280px_1fr] md:grid-rows-1">
          <aside className="flex max-h-[42vh] min-h-0 flex-col overflow-hidden border-b border-gray-100 bg-gray-50/60 p-3 sm:p-4 md:h-full md:max-h-none md:border-b-0 md:border-r">
            <button
              onClick={handleStartNewChat}
              className="mb-3 flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-sm font-medium text-white hover:bg-violet-700"
            >
              <MessageSquarePlus className="w-4 h-4" />
              New chat
            </button>
            <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
              {conversations.map((c) => {
                const active = c.id === conversationId;
                return (
                  <button
                    key={c.id}
                    onClick={() => handleSelectConversation(c)}
                    className={[
                      "w-full text-left px-3 py-2 rounded-lg border text-sm transition-colors",
                      active
                        ? "bg-violet-50 border-violet-200 text-violet-800"
                        : "bg-white border-gray-200 text-gray-700 hover:bg-gray-100",
                    ].join(" ")}
                  >
                    <div className="truncate font-medium">{c.title || "Untitled chat"}</div>
                    <div className="text-[11px] text-gray-500 mt-0.5">
                      {new Date(c.updatedAt).toLocaleString()}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden md:min-h-0">
            <div
              ref={chatScrollRef}
              className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-gutter:stable]"
            >
              <header className="sticky top-0 z-10 flex shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 py-3 shadow-[0_1px_0_0_rgba(15,23,42,0.06)]">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-800">Dharani AI</p>
                    <p className="text-xs text-gray-500">Ask anything from your syllabus</p>
                  </div>
                </div>
                {chatLimit ? (
                  <span
                    className={`shrink-0 tabular-nums text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                      chatLimit.remaining > 0
                        ? "border-violet-200 bg-violet-50 text-violet-900 dark:border-violet-700 dark:bg-violet-950/70 dark:text-violet-100"
                        : "border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
                    }`}
                  >
                    {chatLimit.remaining > 0
                      ? `${chatLimit.remaining} / ${DAILY_QUERY_LIMIT} `
                      : `Next: ${chatLimit.nextCost} XP`}
                  </span>
                ) : null}
              </header>

              <div className="space-y-4 p-4 sm:p-5">
            {messages.length === 0 && (
              <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                <p className="text-sm font-medium text-gray-700 mb-2">Try asking:</p>
                <div className="flex flex-wrap gap-2">
                  {quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => sendMessage(prompt)}
                      disabled={isLoading}
                      className="px-3 py-1.5 rounded-full text-xs border border-gray-200 bg-white hover:bg-gray-100 text-gray-600 disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => {
              const assistantDisplay =
                m.role === "assistant" && m.content && m.citations?.length
                  ? renumberDharaniCitationsForDisplay(m.content, m.citations)
                  : null;
              const markdownBody =
                assistantDisplay?.body ?? m.content;
              const citationsForPanel =
                assistantDisplay?.citations ?? m.citations;

              return (
              <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div
                  className={
                    m.role === "user"
                      ? "max-w-[85%] rounded-2xl rounded-br-md px-3.5 py-2.5 bg-violet-600 text-white text-sm"
                      : "max-w-[85%] rounded-2xl rounded-bl-md px-3.5 py-2.5 bg-gray-100 text-gray-800 text-sm"
                  }
                >
                  {m.role === "assistant" ? (
                    <>
                      {m.content ? (
                        <div className="prose prose-sm max-w-none [&_.katex-display]:my-3 [&_.katex-display]:max-w-full [&_.katex-display]:overflow-x-auto">
                          <ReactMarkdown
                            remarkPlugins={[remarkMath]}
                            rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }]]}
                            components={{
                              ul: ({ children }) => <ul className="list-disc list-outside ml-4">{children}</ul>,
                              ol: ({ children }) => <ol className="list-decimal list-outside ml-4">{children}</ol>,
                            }}
                          >
                            {normalizeMarkdownMathForKatex(markdownBody)}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-500 [animation-delay:-0.2s]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-500 [animation-delay:-0.1s]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-500" />
                        </span>
                      )}
                      <DharaniSourcesPanel
                        messageId={m.id}
                        citations={citationsForPanel}
                        sourcesLoading={m.sourcesLoading}
                        expanded={Boolean(sourcesExpanded[m.id])}
                        onToggle={() =>
                          setSourcesExpanded((prev) => ({
                            ...prev,
                            [m.id]: !prev[m.id],
                          }))
                        }
                      />
                    </>
                  ) : (
                    m.content
                  )}
                  <div className={m.role === "user" ? "mt-1 text-[10px] text-violet-200" : "mt-1 text-[10px] text-gray-500"}>
                    {m.time}
                  </div>
                </div>
              </div>
            );
            })}
              </div>
            </div>

          <div className="shrink-0 border-t border-gray-100 bg-white p-3">
            <div className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 focus-within:ring-2 focus-within:ring-violet-200">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage(input)}
                disabled={isLoading}
                placeholder="Ask about your subjects, topics, or revision…"
                className="flex-1 bg-transparent outline-none text-sm text-gray-700 placeholder:text-gray-400"
              />
              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || isLoading}
                className="w-8 h-8 rounded-lg bg-violet-600 text-white flex items-center justify-center disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}
