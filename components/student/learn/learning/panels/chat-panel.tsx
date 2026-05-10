"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Send, X, FileText, ChevronLeft, MessageSquarePlus } from "lucide-react"
import ReactMarkdown from "react-markdown"
import remarkMath from "remark-math"
import rehypeKatex from "rehype-katex"
import "katex/dist/katex.min.css"
import { parseJsonSafe } from "@/lib/utils"
import { normalizeMarkdownMathForKatex } from "@/lib/markdown/normalize-math-for-katex"
import { LearningToolsDrawerCloseButton } from "./learning-tools-panel-layout-context"
import { calculateQueryCost, DAILY_QUERY_LIMIT } from "@/lib/ai/config"
import { RAG_RESPONSE_QUOTA_CONSUMED_HEADER } from "@/lib/ai/rag-messages"
import { useRouter } from "next/navigation"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  time: string
  reference?: string
  image?: string
}

interface ConversationItem {
  id: string;
  title?: string;
  updatedAt?: string;
  content?: { messages?: Array<{ role?: "user" | "assistant" | "system"; content?: string }> };
}

interface ChatPanelProps {
  topicId: number;
  topicTitle: string;
  onOpenHistory?: () => void;
}

export function ChatPanel({
  topicId,
  topicTitle,
  onOpenHistory,
}: ChatPanelProps) {
  const router = useRouter()
  const [messages, setMessages] = useState<Message[]>([])
  const [suggestions] = useState<string[]>([
    "Summarize topic",
    "Explain this slowly step by step",
    "Give me 3 practice questions on this topic",
  ])
  const [contextReference, setContextReference] = useState<string | null>(null)
  const [summary, setSummary] = useState<string | null>(null)
  /** User asked for summary but CMS has not generated one yet */
  const [summaryMissingFromCms, setSummaryMissingFromCms] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [recentConversations, setRecentConversations] = useState<ConversationItem[]>([])
  const [input, setInput] = useState("")
  const [chatLimit, setChatLimit] = useState<{ remaining: number; beyondToday: number; nextCost: number } | null>(null)

  const messagesEndRef = useRef<HTMLDivElement>(null)

  const mapStoredMessages = (
    stored?: Array<{ role?: "user" | "assistant" | "system"; content?: string }>
  ): Message[] => {
    if (!stored?.length) return [];
    return stored
      .filter((msg): msg is { role: "user" | "assistant"; content: string } =>
        (msg.role === "user" || msg.role === "assistant") && typeof msg.content === "string"
      )
      .map((msg, index) => ({
        id: `${Date.now()}-${index}`,
        role: msg.role,
        content: msg.content,
        time: "",
      }));
  };

  const loadTopicConversations = useCallback(async () => {
    const res = await fetch(`/api/conversations?topicId=${topicId}`);
    const data = await parseJsonSafe<ConversationItem[]>(res);
    if (!data || !Array.isArray(data)) return [];
    setRecentConversations(data.slice(0, 2));
    return data;
  }, [topicId]);

  // Load or create conversation on mount
  useEffect(() => {
    setSummary(null);
    setSummaryMissingFromCms(false);
    const initChat = async () => {
      try {
        const data = await loadTopicConversations();
        if (data && Array.isArray(data) && data.length > 0) {
          setConversationId(data[0].id);
          setMessages(mapStoredMessages(data[0].content?.messages));
        } else {
          // Create new conversation
          const newRes = await fetch("/api/conversations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: topicTitle,
              topic: String(topicId),
            }),
          });
          const newData = await parseJsonSafe<{ id: string }>(newRes);
          if (newData?.id) setConversationId(newData.id);
          await loadTopicConversations();
        }

        // Fetch cached summary silently
        const summaryRes = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "summary", topicId }),
        });
        const summaryData = await parseJsonSafe<{ content?: string | null }>(summaryRes);
        if (summaryData?.content) {
          setSummary(summaryData.content);
          setSummaryMissingFromCms(false);
        }

        // Fetch chat limit
        const limitRes = await fetch("/api/chat/limit");
        const limitData = await parseJsonSafe<{ remaining: number; beyondToday: number; nextCost: number }>(limitRes);
        if (limitData) setChatLimit(limitData);

      } catch (err) {
        console.error("Failed to initialize chat:", err);
      }
    };
    initChat();
  }, [topicId, topicTitle, loadTopicConversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const ensureConversationId = async (): Promise<string | null> => {
    if (conversationId) return conversationId;

    const newRes = await fetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: topicTitle,
        topic: String(topicId),
      }),
    });
    const newData = await parseJsonSafe<{ id: string }>(newRes);
    if (!newData?.id) return null;
    setConversationId(newData.id);
    await loadTopicConversations();
    return newData.id;
  };

  const handleNewChat = async () => {
    if (isLoading) return;
    try {
      const newRes = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: topicTitle,
          topic: String(topicId),
        }),
      });
      const newData = await parseJsonSafe<{ id: string }>(newRes);
      if (newData?.id) {
        setConversationId(newData.id);
        await loadTopicConversations();
      }
      setMessages([]);
      setContextReference(null);
    } catch (err) {
      console.error("Failed to start new chat:", err);
    }
  };

  const handleOpenConversation = async (id: string) => {
    if (!id || isLoading) return;
    try {
      const res = await fetch(`/api/conversations?topicId=${topicId}`);
      const data = await parseJsonSafe<ConversationItem[]>(res);
      const selected = Array.isArray(data) ? data.find((c) => c.id === id) : null;
      if (!selected) return;
      setConversationId(selected.id);
      setMessages(mapStoredMessages(selected.content?.messages));
      setContextReference(null);
      setRecentConversations((Array.isArray(data) ? data : []).slice(0, 2));
    } catch (err) {
      console.error("Failed to open conversation:", err);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const isSummaryRequest = text === "Summarize topic";
    setIsLoading(true);

    const aiMsgId = (Date.now() + 1).toString();
    try {
      if (isSummaryRequest) {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "summary", topicId }),
        });

        if (!response.ok) {
          const errorData = await parseJsonSafe<{ error?: string }>(response);
          throw new Error(errorData?.error || "Failed to fetch summary");
        }

        const data = await parseJsonSafe<{ content?: string | null }>(response);
        const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        if (data?.content) {
          const summaryBody = data.content;
          setSummary(summaryBody);
          setSummaryMissingFromCms(false);
          if (messages.length > 0) {
            setMessages((prev) => [
              ...prev,
              { id: Date.now().toString(), role: "user", content: "Summarize topic", time },
              {
                id: (Date.now() + 1).toString(),
                role: "assistant",
                content: summaryBody,
                time,
              },
            ]);
          }
        } else {
          setSummary(null);
          setSummaryMissingFromCms(true);
          if (messages.length > 0) {
            setMessages((prev) => [
              ...prev,
              { id: Date.now().toString(), role: "user", content: "Summarize topic", time },
              {
                id: (Date.now() + 1).toString(),
                role: "assistant",
                content:
                  "No topic summary is available yet. Your school generates this when pages for this topic are published.",
                time,
              },
            ]);
          }
        }
        return;
      }

      const userMsg: Message = {
        id: Date.now().toString(),
        role: "user",
        content: text,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      // Add user message and a placeholder AI message
      const placeholderAiMsg: Message = {
        id: aiMsgId,
        role: "assistant",
        content: "",
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages(prev => [...prev, userMsg, placeholderAiMsg]);

      const activeConversationId = await ensureConversationId();

      if (!activeConversationId) {
        throw new Error("Could not initialize conversation");
      }

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicId,
          conversationId: activeConversationId ?? undefined,
          message: text,
          type: isSummaryRequest ? "summary" : "chat"
        }),
      });

      if (!response.ok) {
        const errorData = await parseJsonSafe<{ error?: string }>(response);
        const errorMsg = errorData?.error || "Failed to communicate with AI";
        throw new Error(errorMsg);
      }

      const reader = response.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      let fullText = "";
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        fullText += chunk;
        
        setMessages(prev => prev.map(msg => 
          msg.id === aiMsgId ? { ...msg, content: fullText } : msg
        ));
      }
      await loadTopicConversations();

      if (response.headers.get(RAG_RESPONSE_QUOTA_CONSUMED_HEADER) !== "0") {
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
      console.error("Failed to send message:", err);
      setMessages(prev => prev.map(msg =>
        msg.id === aiMsgId
          ? { ...msg, content: err instanceof Error ? err.message : "Sorry, I encountered an error. Please try again." }
          : msg
      ));
      // Refresh actual limit — server may have rejected due to quota/XP
      try {
        const limitRes = await fetch("/api/chat/limit");
        const limitData = await parseJsonSafe<{ remaining: number; beyondToday: number; nextCost: number }>(limitRes);
        if (limitData) setChatLimit(limitData);
      } catch { /* ignore secondary fetch failure */ }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = () => {
    if (!input.trim() || isLoading) return
    handleSendMessage(input.trim())
    setInput("")
  }

  // If we have a summary and no conversation yet, show AISummaryPanel style?
  // Actually let's just use the integrated view.
  
  if (!messages.length) {
     return <AISummaryPanel 
        onSendMessage={handleSendMessage}
        summaryText={summary}
        summaryMissingFromCms={summaryMissingFromCms}
        isLoading={isLoading}
        contextReference={contextReference}
        onClearReference={() => setContextReference(null)}
        onNewChat={handleNewChat}
        recentConversations={recentConversations}
        activeConversationId={conversationId}
        onOpenConversation={handleOpenConversation}
        chatLimit={chatLimit}
     />
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Chat Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2 min-w-0">
          {onOpenHistory && (
            <button
              onClick={onOpenHistory}
              className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
              aria-label="View chat history"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
          <span className="text-sm font-medium text-foreground truncate">
            {topicTitle}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleNewChat}
            disabled={isLoading}
            className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-md border border-border bg-card hover:bg-muted disabled:opacity-50"
            >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            New chat
          </button>
         
            {chatLimit && (
             <span className={`tabular-nums text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
               chatLimit.remaining > 0
                 ? "border-violet-200 bg-violet-50 text-violet-900 dark:border-violet-700 dark:bg-violet-950/70 dark:text-violet-100"
                 : "border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
             }`}>
               {chatLimit.remaining > 0
                 ? `${chatLimit.remaining} / ${DAILY_QUERY_LIMIT} `
                 : `Next: ${chatLimit.nextCost} XP`}
             </span>
           )}
          <LearningToolsDrawerCloseButton />
        </div>
      </div>
      {recentConversations.length > 0 && (
        <div className="px-4 py-2 border-b border-border bg-muted/20">
          <div className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">
            Recent chats
          </div>
          <div className="flex flex-wrap gap-2">
            {recentConversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => handleOpenConversation(conv.id)}
                className={[
                  "max-w-[220px] truncate px-2.5 py-1 rounded-full border text-xs",
                  conversationId === conv.id
                    ? "bg-primary/10 border-primary/20 text-primary"
                    : "bg-card border-border text-muted-foreground hover:bg-muted",
                ].join(" ")}
              >
                {conv.title?.trim() || "Untitled chat"}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-4">
        {messages.map((msg) => (
          <div key={msg.id}>
            {msg.role === "user" ? (
              <div className="flex flex-col items-end gap-1">
                {msg.reference && (
                  <div className="max-w-[85%] px-3 py-2 rounded-lg bg-primary/10 text-xs text-primary border border-primary/20">
                    <span className="font-medium">Reference: </span>
                    {msg.reference}
                  </div>
                )}
                <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-br-md bg-primary text-primary-foreground text-sm leading-relaxed whitespace-pre-wrap">
                  {msg.content}
                </div>
                <span className="text-[10px] text-muted-foreground mt-0.5">
                  {msg.time}
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-start gap-1">
                {msg.image && (
                  <div className="max-w-[85%] rounded-lg overflow-hidden border border-border">
                    <img
                      src={msg.image}
                      alt="AI shared reference"
                      className="w-full h-auto"
                    />
                  </div>
                )}
                <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-bl-md bg-muted text-foreground text-sm leading-relaxed">
                  {msg.content ? (
                    <div className="markdown-content [&_.katex-display]:my-2 [&_.katex-display]:max-w-full [&_.katex-display]:overflow-x-auto">
                      <ReactMarkdown
                        remarkPlugins={[remarkMath]}
                        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }]]}
                        components={{
                          ol: ({ children }) => <ol className="list-decimal list-outside ml-4 space-y-1">{children}</ol>,
                          ul: ({ children }) => <ul className="list-disc list-outside ml-4 space-y-1">{children}</ul>,
                          li: ({ children }) => <li>{children}</li>
                        }}
                      >
                        {normalizeMarkdownMathForKatex(msg.content)}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/70 animate-bounce [animation-delay:-0.2s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/70 animate-bounce [animation-delay:-0.1s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/70 animate-bounce" />
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-muted-foreground mt-0.5">
                  {msg.time}
                </span>
              </div>
            )}
          </div>
        ))}
        {isLoading && messages[messages.length - 1]?.role === "user" && (
           <div className="flex flex-col items-start gap-1">
             <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-bl-md bg-muted text-foreground text-sm leading-relaxed">
                <span className="inline-flex items-center gap-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/70 animate-bounce [animation-delay:-0.2s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/70 animate-bounce [animation-delay:-0.1s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/70 animate-bounce" />
                </span>
             </div>
           </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestions */}
      {suggestions.length > 0 && messages.length <= 1 && (
        <div className="px-4 pb-2 flex flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              onClick={() => handleSendMessage(suggestion)}
              disabled={isLoading}
              className="px-3 py-1.5 rounded-full border border-border bg-card text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-50"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {/* Context Reference */}
      {contextReference && (
        <div className="px-4 pb-2">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800">
            <FileText className="w-3.5 h-3.5 text-yellow-600 dark:text-yellow-400 shrink-0" />
            <span className="text-xs text-yellow-700 dark:text-yellow-300 truncate flex-1">
              {contextReference}
            </span>
            <button
              onClick={() => setContextReference(null)}
              className="shrink-0 text-yellow-500 hover:text-yellow-700 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Input */}
      <div className="px-4 py-3 border-t border-border mt-auto">
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-card focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary transition-colors">
          <input
            type="text"
            placeholder="Ask anything about this chapter"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            disabled={isLoading}
            className="flex-1 text-sm text-foreground placeholder:text-muted-foreground bg-transparent outline-none disabled:cursor-not-allowed"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

/* AI Summary Panel */
interface AISummaryPanelProps {
  onSendMessage: (text: string) => void
  contextReference: string | null
  onClearReference: () => void
  onOpenHistory?: () => void
  summaryText?: string | null
  /** True after user requested summary but `topic.summary` is still null (CMS) */
  summaryMissingFromCms?: boolean
  isLoading?: boolean
  onNewChat: () => void
  recentConversations: ConversationItem[]
  activeConversationId: string | null
  onOpenConversation: (id: string) => void
  chatLimit?: { remaining: number; beyondToday: number; nextCost: number } | null
}

export function AISummaryPanel({
  onSendMessage,
  contextReference,
  onClearReference,
  onOpenHistory,
  summaryText,
  summaryMissingFromCms = false,
  isLoading = false,
  onNewChat,
  recentConversations,
  activeConversationId,
  onOpenConversation,
  chatLimit,
}: AISummaryPanelProps) {
  const [input, setInput] = useState("")

  const handleSend = () => {
    if (!input.trim() || isLoading) return
    onSendMessage(input.trim())
    setInput("")
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          {onOpenHistory && (
            <button
              onClick={onOpenHistory}
              className="text-muted-foreground hover:text-foreground transition-colors"
              aria-label="View chat history"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          <span className="text-sm font-medium text-foreground">AI Assistant</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onNewChat}
            disabled={isLoading}
            className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-md border border-border bg-card hover:bg-muted disabled:opacity-50"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            New chat
          </button>
          {chatLimit && (
            <span className={`tabular-nums text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
              chatLimit.remaining > 0
                ? "border-violet-200 bg-violet-50 text-violet-900 dark:border-violet-700 dark:bg-violet-950/70 dark:text-violet-100"
                : "border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
            }`}>
              {chatLimit.remaining > 0
                ? `${chatLimit.remaining} / ${DAILY_QUERY_LIMIT} `
                : `Next: ${chatLimit.nextCost} XP`}
            </span>
          )}
          <LearningToolsDrawerCloseButton />
        </div>
      </div>
      {recentConversations.length > 0 && (
        <div className="px-4 py-2 border-b border-border bg-muted/20">
          <div className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">
            Recent chats
          </div>
          <div className="flex flex-wrap gap-2">
            {recentConversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => onOpenConversation(conv.id)}
                className={[
                  "max-w-[220px] truncate px-2.5 py-1 rounded-full border text-xs",
                  activeConversationId === conv.id
                    ? "bg-primary/10 border-primary/20 text-primary"
                    : "bg-card border-border text-muted-foreground hover:bg-muted",
                ].join(" ")}
              >
                {conv.title?.trim() || "Untitled chat"}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* AI Summary Card */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {summaryText ? (
          <div className="rounded-xl border border-border bg-card p-4">
             <div className="text-sm text-foreground leading-relaxed">
              <span className="font-semibold text-primary">Summary: </span>
              <div className="markdown-content inline [&_.katex-display]:my-2 [&_.katex-display]:max-w-full [&_.katex-display]:overflow-x-auto">
                <ReactMarkdown
                  remarkPlugins={[remarkMath]}
                  rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }]]}
                  components={{
                    ol: ({ children }) => <ol className="list-decimal list-outside ml-4 space-y-1">{children}</ol>,
                    ul: ({ children }) => <ul className="list-disc list-outside ml-4 space-y-1">{children}</ul>,
                    li: ({ children }) => <li>{children}</li>
                  }}
                >
                  {normalizeMarkdownMathForKatex(summaryText)}
                </ReactMarkdown>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card p-6 flex flex-col items-center justify-center text-center gap-4">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <FileText className="w-6 h-6 text-primary" />
            </div>
            <div className="space-y-1">
              <p className="font-medium">Topic Summary</p>
              <p className="text-sm text-muted-foreground">
                Summaries are built when your school publishes pages for this topic. Load the saved summary from your course materials here.
              </p>
              {summaryMissingFromCms && (
                <p className="text-sm text-amber-800 dark:text-amber-200 pt-1">
                  No summary is available yet. It will appear after published pages exist and your school has regenerated content.
                </p>
              )}
            </div>
            <button
              onClick={() => onSendMessage("Summarize topic")}
              disabled={isLoading}
              className="px-4 py-2 rounded-lg bg-amber-400 text-amber-900 text-sm font-semibold hover:bg-amber-500 transition-colors disabled:opacity-50"
            >
              {isLoading ? "Loading…" : "Show topic summary"}
            </button>
          </div>
        )}

        {/* Quick action suggestions */}
        <div className="mt-8 flex flex-col gap-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Quick Actions</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={() => onSendMessage("Explain this slowly step by step")}
              disabled={isLoading}
              className="px-3 py-1.5 rounded-full border border-border bg-card text-xs font-medium text-muted-foreground hover:bg-muted transition-colors disabled:opacity-50"
            >
              Step‑by‑step explanation
            </button>
            <button
              onClick={() => onSendMessage("Explain like I'm five with a simple story")}
              disabled={isLoading}
              className="px-3 py-1.5 rounded-full border border-border bg-card text-xs font-medium text-muted-foreground hover:bg-muted transition-colors disabled:opacity-50"
            >
              Explain like I&apos;m five
            </button>
            <button
              onClick={() => onSendMessage("Give me 3 practice questions on this topic")}
              disabled={isLoading}
              className="px-3 py-1.5 rounded-full border border-border bg-card text-xs font-medium text-muted-foreground hover:bg-muted transition-colors disabled:opacity-50"
            >
              Practice questions
            </button>
          </div>
        </div>
      </div>

      {/* Context Reference */}
      {contextReference && (
        <div className="px-4 pb-2">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800">
            <FileText className="w-3.5 h-3.5 text-yellow-600 dark:text-yellow-400 shrink-0" />
            <span className="text-xs text-yellow-700 dark:text-yellow-300 truncate flex-1">
              {contextReference}
            </span>
            <button
              onClick={onClearReference}
              className="shrink-0 text-yellow-500 hover:text-yellow-700 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Input */}
      <div className="px-4 py-3 border-t border-border mt-auto">
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-card focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary transition-colors">
          <input
            type="text"
            placeholder="Ask anything about this chapter"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            disabled={isLoading}
            className="flex-1 text-sm text-foreground placeholder:text-muted-foreground bg-transparent outline-none disabled:cursor-not-allowed"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
