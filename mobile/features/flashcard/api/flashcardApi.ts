import client from '@core/api/client';
import { Flashcard, FlashcardSession, CardReview, ReviewState } from '@features/flashcard/types';
import { JSONContent } from '@tiptap/react';

/**
 * Extract plain text from Tiptap JSON document
 * Used as fallback for text-only displays
 */
function extractTextFromTiptap(json: any): string {
  if (!json) return '';
  if (typeof json === 'string') return json;

  // Handle TipTap document structure
  if (json.content && Array.isArray(json.content)) {
    return json.content
      .map((node: any) => {
        // Extract text from text nodes
        if (node.type === 'text' && node.text) {
          return node.text;
        }
        // Extract text from paragraph nodes
        if (node.type === 'paragraph' && node.content) {
          return node.content
            .map((child: any) => child.text || '')
            .join('');
        }
        // Handle nested content
        if (node.content && Array.isArray(node.content)) {
          return node.content
            .map((child: any) => child.text || '')
            .join('');
        }
        return node.text || '';
      })
      .join(' ')
      .trim();
  }

  return '';
}

/**
 * Convert answer structure to AnswerContent format
 */
function normalizeAnswerContent(answer: any): any {
  if (!answer) return { correct: '' };
  
  // If already in correct format
  if (answer.correct !== undefined || answer.explanation !== undefined) {
    return answer;
  }
  
  // If it's raw JSON content, wrap it
  if (answer.type === 'doc' || Array.isArray(answer.content)) {
    return { correct: answer };
  }
  
  // If it's a string, wrap it
  if (typeof answer === 'string') {
    return { correct: answer };
  }
  
  return answer;
}

export interface GetFlashcardsResponse {
  ok: boolean;
  flashcards: Flashcard[];
  error?: string;
}

export interface SaveReviewRequest {
  flashcard_id: number;
  difficulty: DifficultyLevel;
  interval_factor: number;
  next_review_at: string;
  repetition: number;
  lapses: number;
}

export interface SaveReviewResponse {
  ok: boolean;
  nextReviewAt?: string;
  xpEarned?: number;
  error?: string;
}

export interface CreateSessionResponse {
  ok: boolean;
  session: FlashcardSession;
  error?: string;
}


export const flashcardApi = {
  /**
   * Get due and new flashcards using smart scheduling
   * Mirrors web /flashcard/v1/refill endpoint
   */
  async getFlashcardsByChapter(chapterId: string): Promise<GetFlashcardsResponse> {
    try {
      const { getToken } = await import('@core/services/storage.service');
      const token = await getToken();
      const headers: Record<string, string> = { 'x-client-key': 'demo-mobile-key' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const response = await client.get('/flashcard/v1/refill', { headers });
      const data = response.data;

      if (data.data && Array.isArray(data.data)) {
        const flashcards = data.data.map((item: any) => ({
          id: item.flashcard.id,
          question: item.flashcard.question || 'Question',
          answer: normalizeAnswerContent(item.flashcard.answer),
          hint: item.flashcard.hint || '',
          topic_id: item.flashcard.topic_id,
          scope: item.flashcard.scope,
          student_id: item.flashcard.student_id,
          reviewState: item.reviewState || null,
          type: item.type, // 'review' or 'new'
          isRepeat: item.isRepeat || false,
          dueAt: item.dueAt,
        }));

        return {
          ok: true,
          flashcards,
        };
      }

      return {
        ok: false,
        flashcards: [],
        error: 'No flashcards available',
      };
    } catch (error: any) {
      console.error('[Flashcard API] Error fetching flashcards:', error);
      return {
        ok: false,
        flashcards: [],
        error: error.response?.data?.error || 'Failed to fetch flashcards',
      };
    }
  },

  /**
   * Get only due flashcards (already reviewed before)
   * Uses smart scheduling
   */
  async getDueFlashcards(): Promise<GetFlashcardsResponse> {
    try {
      const { getToken } = await import('@core/services/storage.service');
      const token = await getToken();
      const headers: Record<string, string> = { 'x-client-key': 'demo-mobile-key' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const response = await client.get('/flashcard/v1/refill', { headers });
      const data = response.data;

      if (data.data && Array.isArray(data.data)) {
        const flashcards = data.data.map((item: any) => ({
          id: item.flashcard.id,
          question: item.flashcard.question || 'Question',
          answer: normalizeAnswerContent(item.flashcard.answer),
          hint: item.flashcard.hint || '',
          scope: item.flashcard.scope,
          student_id: item.flashcard.student_id,
          reviewState: item.reviewState || null,
          type: item.type,
          isRepeat: item.isRepeat || false,
          dueAt: item.dueAt,
        }));

        return {
          ok: true,
          flashcards,
        };
      }

      return {
        ok: false,
        flashcards: [],
        error: 'No flashcards available',
      };
    } catch (error: any) {
      console.error('[Flashcard API] Error fetching due flashcards:', error);
      return {
        ok: false,
        flashcards: [],
        error: error.response?.data?.error || 'Failed to fetch flashcards',
      };
    }
  },

  /**
   * Get all flashcards (for browsing only, not for review)
   */
  async getAllFlashcards(): Promise<GetFlashcardsResponse> {
    try {
      const { getToken } = await import('@core/services/storage.service');
      const token = await getToken();
      const headers: Record<string, string> = { 'x-client-key': 'demo-mobile-key' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const response = await client.get('/api/flashcard/v1/all', { headers });
      const data = response.data;

      if (data.flashcards && Array.isArray(data.flashcards)) {
        const flashcards = data.flashcards.map((item: any) => ({
          id: item.id,
          question: item.question || 'Question',
          answer: normalizeAnswerContent(item.answer),
          hint: item.hint || '',
          topic_id: item.topic_id,
          scope: item.scope,
          student_id: item.student_id,
        }));

        return {
          ok: true,
          flashcards,
        };
      }

      return {
        ok: false,
        flashcards: [],
        error: 'No flashcards found in database',
      };
    } catch (error: any) {
      console.error('[Flashcard API] Error fetching all flashcards:', error);
      return {
        ok: false,
        flashcards: [],
        error: error.response?.data?.error || 'Failed to fetch flashcards',
      };
    }
  },

  /**
   * Save review for a flashcard
   * Persists to StudentFlashcardState table
   */
  async saveReview(data: SaveReviewRequest): Promise<SaveReviewResponse> {
    try {
      const response = await client.post('/flashcard/v1/review', {
        flashcardId: data.flashcard_id,
        rating: data.difficulty,
      });

      return {
        ok: true,
        nextReviewAt: response.data?.data?.nextReviewAt,
        xpEarned: response.data?.data?.xpEarned || 4,
      };
    } catch (error: any) {
      console.error('[Flashcard API] Error saving review:', error);
      return {
        ok: false,
        error: error.response?.data?.error || 'Failed to save review',
      };
    }
  },

  /**
   * Create a flashcard review session
   */
  async createSession(chapterId: string): Promise<CreateSessionResponse> {
    try {
      const { getToken } = await import('@core/services/storage.service');
      const token = await getToken();
      const headers: Record<string, string> = { 'x-client-key': 'demo-mobile-key' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const response = await client.post('/flashcard/session', { chapterId }, { headers });
      return response.data;
    } catch (error: any) {
      console.error('[Flashcard API] Error creating session:', error);
      return {
        ok: false,
        session: {} as FlashcardSession,
        error: error.response?.data?.error || 'Failed to create session',
      };
    }
  },

  /**
   * Sync offline reviews when online
   */
  async syncOfflineReviews(reviews: CardReview[]): Promise<{ ok: boolean; error?: string }> {
    try {
      const { getToken } = await import('@core/services/storage.service');
      const token = await getToken();
      const headers: Record<string, string> = { 'x-client-key': 'demo-mobile-key' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const response = await client.post('/flashcard/sync', { reviews }, { headers });
      return response.data;
    } catch (error: any) {
      console.error('[Flashcard API] Error syncing reviews:', error);
      return {
        ok: false,
        error: error.response?.data?.error || 'Failed to sync reviews',
      };
    }
  },

  /**
   * Extract plain text from TipTap JSON (for fallback display)
   */
  extractTextFromTiptap,
};

export default flashcardApi;

