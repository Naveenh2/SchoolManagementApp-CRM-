/**
 * Calendar Feature Type Definitions
 * Mirrors the web calendar types for consistency
 */

export type EventType = 'completed' | 'today' | 'overdue' | 'upcoming';

export interface Topic {
  id: number;
  title: string;
  chapter_id: number;
}

export interface CalendarApiRevision {
  id: number;
  topic_id: number;
  last_revision_at: string;
  next_revision_at: string;
  postponed_counter: number;
  topic: Topic;
}

export interface RevisionEvent {
  id: string;
  title: string;
  date: string; // ISO date string (YYYY-MM-DD)
  topicId: number;
  chapterId: number;
  revision_id: number;
  postponed_counter: number;
  type: EventType;
}

export interface CalendarDay {
  date: string;
  events: RevisionEvent[];
}

export interface RescheduleRequest {
  revisionId: number;
  newDate: string;
  todayDate: string;
}

export interface RescheduleResponse {
  success: boolean;
  message?: string;
  type?: 'prepone' | 'postpone';
}

export interface MarkedDate {
  dots?: { key: string; color: string }[];
  selected?: boolean;
  selectedColor?: string;
}

export interface MarkedDates {
  [key: string]: MarkedDate;
}
