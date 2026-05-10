/**
 * Navigation types for the mobile app
 * Based on the web sidebar navigation items
 */

export type NavTab =
  | 'dashboard'
  | 'learn'
  | 'dharani'
  | 'practice'
  | 'flashcard'
  | 'leaderboard'
  | 'notes'
  | 'shop'
  | 'calendar';

export interface NavItem {
  key: NavTab;
  label: string;
  icon: string; // Icon name from @expo/vector-icons (MaterialIcons)
}

export const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard',   label: 'Dashboard',   icon: 'dashboard' },
  { key: 'learn',       label: 'Learn',        icon: 'menu-book' },
  { key: 'dharani',     label: 'Dharani AI',   icon: 'auto-awesome' },
  { key: 'practice',   label: 'Practice',     icon: 'fitness-center' },
  { key: 'flashcard',  label: 'Flashcard',    icon: 'style' },
  { key: 'leaderboard', label: 'Leaderboard', icon: 'leaderboard' },
  { key: 'notes',       label: 'Notes',       icon: 'sticky-note-2' },
];

export type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  MainTab: { tab?: NavTab };
  RevisionNotes: undefined;
  Calendar: undefined;
  Search: { initialQuery?: string };
  TopicDetail: {
    title?: string;
    html?: string;
    bookId?: number;
    topicIds?: number[];
    topicId?: number;
    revision?: boolean;
  };
  Chapters: {
    bookId: number;
    bookTitle: string;
    subjectName: string;
  };
};