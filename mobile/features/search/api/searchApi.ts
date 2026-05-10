import client from '@core/api/client';
import { AxiosError } from 'axios';

export type SearchType = 'chapters' | 'notes' | 'content';

export interface SearchResult {
  topic_id: number;
  page_id: number;
  topic_title: string;
  chapter_title: string;
  snippet: string;
  content_text?: string;
  type: SearchType;
  metadata?: Record<string, unknown>;
}

interface SearchApiError {
  message: string;
  status?: number;
  type: 'network' | 'server' | 'client' | 'unknown';
}

const isSearchResult = (data: unknown): data is SearchResult => {
  if (!data || typeof data !== 'object') return false;
  const item = data as Record<string, unknown>;
  return (
    typeof item.topic_id === 'number' &&
    typeof item.page_id === 'number' &&
    typeof item.topic_title === 'string' &&
    typeof item.chapter_title === 'string' &&
    typeof item.snippet === 'string' &&
    (item.content_text === undefined || typeof item.content_text === 'string') &&
    (item.metadata === undefined || typeof item.metadata === 'object')
  );
};

const validateSearchResponse = (data: unknown): SearchResult[] => {
  if (!Array.isArray(data)) {
    console.warn('[searchApi] Response is not an array:', data);
    return [];
  }
  const validResults = data.filter(isSearchResult);
  if (validResults.length !== data.length) {
    console.warn(`[searchApi] Filtered ${data.length - validResults.length} invalid results`);
  }
  return validResults;
};

const parseApiError = (error: unknown): SearchApiError => {
  if (error instanceof AxiosError) {
    if (error.response) {
      return {
        message: error.response.data?.error || `Server error: ${error.response.status}`,
        status: error.response.status,
        type: error.response.status >= 500 ? 'server' : 'client',
      };
    }
    if (error.request) {
      return {
        message: 'Network error - check your connection',
        type: 'network',
      };
    }
  }
  if (error instanceof Error) {
    return { message: error.message, type: 'unknown' };
  }
  return { message: 'An unexpected error occurred', type: 'unknown' };
};

export const search = async (
  query: string,
  type: SearchType,
  signal?: AbortSignal
): Promise<SearchResult[]> => {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) {
    return [];
  }

  try {
    const response = await client.get<unknown>('/search', {
      params: { q: trimmedQuery, type },
      timeout: 10000,
      signal,
    });

    return validateSearchResponse(response.data);
  } catch (error) {
    // Don't throw for cancelled requests
    if (error instanceof Error && error.name === 'CanceledError') {
      return [];
    }
    const parsedError = parseApiError(error);
    throw new Error(parsedError.message);
  }
};