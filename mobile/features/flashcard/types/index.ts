import { JSONContent } from '@tiptap/react';

export interface ReviewState {
  id: number;
  student_id: number;
  flashcard_id: number;
  repetition: number;
  lapses: number;
  interval_factor: number;
  next_review_at: Date;
  last_reviewed_at?: Date;
  last_quality?: 'again' | 'hard' | 'good' | 'easy';
  created_at: Date;
  updated_at?: Date;
}

export interface AnswerContent {
  correct: JSONContent | string;
  explanation?: JSONContent | string;
}

export interface Flashcard {
  id: string | number;
  question: JSONContent | string;
  answer: AnswerContent | JSONContent | string;
  hint?: string;
  chapterId?: string;
  topicId?: string;
  topic_id?: number;
  scope?: 'global' | 'personal' | 'ai';
  student_id?: number | null;
  reviewState?: ReviewState | null;
  isRepeat?: boolean;
  dueAt?: number;
  type?: 'review' | 'new';
}

export type DifficultyLevel = 'again' | 'hard' | 'good' | 'easy';

export interface DifficultyOption {
  level: DifficultyLevel;
  label: string;
  time: string;
  color: string;
  bgColor: string;
  borderColor: string;
}

export interface FlashcardSession {
  id: string;
  userId: string;
  chapterId: string;
  totalCards: number;
  completedCards: number;
  xpEarned: number;
  createdAt: Date;
}

export interface CardReview {
  cardId: string | number;
  difficulty: DifficultyLevel;
  reviewedAt: Date;
  nextReviewAt: Date;
  accuracy?: number;
  lapses?: number;
  repetition?: number;
  interval_factor?: number;
}
