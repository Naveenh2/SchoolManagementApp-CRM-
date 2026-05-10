import client from '@core/api/client';
import { resolveBaseUrl } from '@core/api/resolveBaseUrl';
import { ENV } from '@core/config/env';
import { getToken } from '@core/services/storage.service';

/** Shared citation type - mirrors web's DharaniCitation */
export interface DharaniCitation {
  index: number;
  label: string;
  pageId?: number;
  topicId?: number;
  href?: string;
}

/** @deprecated Use DharaniCitation instead */
export type Citation = DharaniCitation;

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  citations?: DharaniCitation[];
  /** True until citations are loaded (shows "Finding sources…"). */
  sourcesLoading?: boolean;
  /** Message timestamp */
  time?: string;
}

export interface Conversation {
  id: string;
  title: string;
  updatedAt: string;
  content: {
    messages: ChatMessage[];
  };
}

/** Chat limit response from /api/chat/limit */
export interface ChatLimit {
  remaining: number;
  beyondToday: number;
  totalRequestsOverall: number;
  totalRequestsToday: number;
  nextCost: number;
}

/** Response header for quota tracking */
const RAG_RESPONSE_QUOTA_CONSUMED_HEADER = 'X-Consumed-Chat-Quota';

/** Decode the base64 X-Dharani-Citations header (same as web's decodeDharaniCitationsHeader) */
function decodeCitationsHeader(header: string): DharaniCitation[] {
  try {
    const binary = atob(header);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isDharaniCitation);
  } catch {
    return [];
  }
}

function isDharaniCitation(x: unknown): x is DharaniCitation {
  if (!x || typeof x !== 'object') return false;
  const c = x as Record<string, unknown>;
  return (
    typeof c.index === 'number' &&
    typeof c.label === 'string' &&
    (c.pageId === undefined || typeof c.pageId === 'number') &&
    (c.topicId === undefined || typeof c.topicId === 'number') &&
    (c.href === undefined || typeof c.href === 'string')
  );
}

const BRACKET_CITATION_RE = /\[(\d+)\]/g;

/**
 * Filter citations to only those actually used in the answer text.
 * Matches web's filterCitationsUsedInAnswer.
 */
export function filterCitationsUsedInAnswer(
  citations: DharaniCitation[],
  answerText: string,
): DharaniCitation[] {
  if (!citations.length || !answerText.trim()) return [];
  const byIndex = new Map(citations.map((c) => [c.index, c]));
  const order: number[] = [];
  const seen = new Set<number>();
  BRACKET_CITATION_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = BRACKET_CITATION_RE.exec(answerText)) !== null) {
    const n = parseInt(m[1]!, 10);
    if (!Number.isFinite(n) || n <= 0) continue;
    if (!byIndex.has(n) || seen.has(n)) continue;
    seen.add(n);
    order.push(n);
  }
  return order.map((i) => byIndex.get(i)!).filter(Boolean);
}

/**
 * Renumber citations after filtering to 1..n in order of appearance.
 * Matches web's renumberDharaniCitationsForDisplay.
 */
export function renumberDharaniCitationsForDisplay(
  answerText: string,
  citations: DharaniCitation[],
): { body: string; citations: DharaniCitation[] } {
  if (!citations.length) return { body: answerText, citations };
  const oldToNew = new Map<number, number>();
  citations.forEach((c, i) => oldToNew.set(c.index, i + 1));
  const olds = [...oldToNew.keys()].sort((a, b) => b - a);
  let body = answerText;
  for (const old of olds) {
    const nu = oldToNew.get(old)!;
    const re = new RegExp(`\\[${old}\\](?!\\d)`, 'g');
    body = body.replace(re, `[${nu}]`);
  }
  const reindexed = citations.map((c, i) => ({ ...c, index: i + 1 }));
  return { body, citations: reindexed };
}

export const dharaniApi = {
  getConversations: async (): Promise<Conversation[]> => {
    // Use conversations endpoint with dharani scope
    const response = await client.get('/conversations?scope=dharani');
    return response.data;
  },

  /** Get chat limit / quota info - mirrors web's loadChatLimit */
  getChatLimit: async (): Promise<ChatLimit | null> => {
    try {
      const response = await client.get('/chat/limit');
      return response.data;
    } catch {
      return null;
    }
  },

  /**
   * Send message with real-time streaming support.
   * Calls onChunk for each stream chunk, returns final metadata.
   * Mirrors web's streaming implementation.
   */
  sendMessageStreaming: async (
    message: string,
    conversationId: string | undefined,
    onChunk: (chunk: string) => void,
    abortSignal?: AbortSignal,
  ): Promise<{
    text: string;
    conversationId: string;
    citations?: DharaniCitation[];
    quotaConsumed: boolean;
  }> => {
    const token = await getToken();
    const baseUrl = resolveBaseUrl();

    const res = await fetch(`${baseUrl}/dharani-ai`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/plain',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        'x-client-key': ENV.CLIENT_KEY,
      },
      body: JSON.stringify({ message, conversationId }),
      signal: abortSignal,
    });

    if (!res.ok) {
      let errorMsg = `Request failed (${res.status})`;
      try {
        const errorData = await res.json();
        if (errorData?.error) errorMsg = errorData.error;
      } catch {
        // response wasn't JSON, use default message
      }
      throw new Error(errorMsg);
    }

    // Read stream chunk by chunk (real-time streaming)
    const reader = (res.body as any)?.getReader?.();
    let fullText = '';

    if (reader) {
      // Use TextDecoder if available, otherwise fallback to basic string conversion
      const decoder = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;

      while (true) {
        if (abortSignal?.aborted) {
          throw new Error('Request aborted');
        }

        const { done, value } = await reader.read();

        if (done) break;

        let chunk = '';
        if (decoder) {
          chunk = decoder.decode(value, { stream: true });
        } else if (value instanceof Uint8Array) {
          // Basic fallback for environments without TextDecoder
          chunk = Array.from(value).map(b => String.fromCharCode(b)).join('');
        }
        
        fullText += chunk;
        onChunk(fullText);
      }
    } else {
      // Fallback for environments without stream support (like standard React Native fetch)
      fullText = await res.text();
      onChunk(fullText);
    }

    // Extract headers after stream completes
    const headerConversationId = res.headers.get('X-Conversation-Id');
    const resConversationId = headerConversationId || conversationId || '';

    const headerCitations = res.headers.get('X-Dharani-Citations');
    const citations = headerCitations ? decodeCitationsHeader(headerCitations) : undefined;

    const quotaConsumed = res.headers.get(RAG_RESPONSE_QUOTA_CONSUMED_HEADER) !== '0';

    return {
      text: fullText,
      conversationId: resConversationId,
      citations: citations && citations.length > 0 ? citations : undefined,
      quotaConsumed,
    };
  },

  /** Legacy non-streaming version - kept for compatibility if needed */
  sendMessage: async (message: string, conversationId?: string): Promise<{ text: string, conversationId: string, citations?: DharaniCitation[] }> => {
    const token = await getToken();
    const baseUrl = resolveBaseUrl();

    const res = await fetch(`${baseUrl}/dharani-ai`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/plain',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        'x-client-key': ENV.CLIENT_KEY,
      },
      body: JSON.stringify({ message, conversationId }),
    });

    if (!res.ok) {
      let errorMsg = `Request failed (${res.status})`;
      try {
        const errorData = await res.json();
        if (errorData?.error) errorMsg = errorData.error;
      } catch {
        // response wasn't JSON, use default message
      }
      throw new Error(errorMsg);
    }

    const text = await res.text();
    const headerConversationId = res.headers.get('X-Conversation-Id');
    const resConversationId = headerConversationId || conversationId || '';
    const headerCitations = res.headers.get('X-Dharani-Citations');
    const citations = headerCitations ? decodeCitationsHeader(headerCitations) : undefined;

    return {
      text,
      conversationId: resConversationId,
      citations: citations && citations.length > 0 ? citations : undefined,
    };
  },

  createConversation: async (title: string): Promise<Conversation> => {
    const response = await client.post('/conversations', {
      title,
      topic: null,
    });
    return response.data;
  },

  deleteConversation: async (id: string): Promise<void> => {
    // Use conversations/[id] endpoint for deletion
    await client.delete(`/conversations/${id}`);
  },

  /** Get individual conversation by id - mirrors web's fetch behavior */
  getConversation: async (id: string): Promise<Conversation | null> => {
    try {
      const response = await client.get(`/conversations/${id}`);
      return response.data;
    } catch {
      return null;
    }
  }
};