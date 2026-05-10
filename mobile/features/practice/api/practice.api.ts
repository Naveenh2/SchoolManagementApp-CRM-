import client from '@core/api/client';

export type MobileQuestionType = 'MCQ' | 'MSQ' | 'TRUE_FALSE';

export type MobileQuestionOption = {
  id: string;
  content: unknown;
  isCorrect: boolean;
  display_order: number;
};

export type MobilePracticeQuestion = {
  id: string;
  topic_id: number;
  type: MobileQuestionType;
  content: unknown;
  explanation: unknown;
  isFromWrongPool?: boolean;
  options: MobileQuestionOption[];
};

export type PracticeTopic = {
  id: number;
  title: string;
  questionCounts: Record<string, number>;
  _count: { questions: number };
};

export type PracticeChapter = {
  id: number;
  title: string;
  topics: PracticeTopic[];
};

export type PracticeBook = {
  id: number;
  title: string;
  class_subject_id: number;
  chapters: PracticeChapter[];
};

type CompletedBooksPayload = {
  books: PracticeBook[];
};

export type PracticeQuestionsPayload = {
  questions: MobilePracticeQuestion[];
};

export async function fetchPracticeTopics(): Promise<PracticeBook[]> {
  const { data } = await client.get<{
    success: boolean;
    data?: PracticeBook[] | { books: PracticeBook[]; studentId?: number };
    error?: string;
  }>('/practice/topics');

  if (!data?.success || !data.data) {
    throw new Error(data?.error || 'Failed to load practice scope');
  }

  return Array.isArray(data.data) ? data.data : data.data.books ?? [];
}

// keep old API name so existing screens don't break
export async function fetchCompletedBooksAndTopics(): Promise<CompletedBooksPayload> {
  const books = await fetchPracticeTopics();
  return { books };
}

export async function fetchPracticeQuestions(params: {
  topicIds: number[];
  limit: number;
  questionTypes?: MobileQuestionType[];
  studentId?: number;
}): Promise<PracticeQuestionsPayload> {
  const { data } = await client.post<{
    success: boolean;
    data?: { questions: MobilePracticeQuestion[] } | MobilePracticeQuestion[];
    error?: string;
  }>('/practice/questions', params);

  if (!data?.success || !data.data) {
    throw new Error(data?.error || 'Failed to load practice questions');
  }

  const questions = Array.isArray(data.data) ? data.data : data.data.questions;
  return { questions: questions ?? [] };
}

export async function submitPracticeSession(payload: {
  results: {
    topicId: number;
    classSubjectId?: number;
    correctCount: number;
    totalCount: number;
  }[];
  questionResults: {
    questionId: string;
    topicId: number;
    isCorrect: boolean;
    isFromWrongPool?: boolean;
  }[];
}) {
  const { data } = await client.post<{ success: boolean; error?: string }>('/practice/sync', payload);
  if (!data?.success) {
    throw new Error(data?.error || 'Failed to save practice session');
  }
}