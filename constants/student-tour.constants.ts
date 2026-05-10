import type { TourStepDef } from "@/types/tour.types";

/** Sidebar nav labels — hidden on mobile during tour (collapsed / different UI). */
export const STUDENT_TOUR_MOBILE_EXCLUDED_TARGETS = [
  // Sidebar items (hidden on mobile — sidebar collapses)
  "Dashboard",
  "Learn",
  "Practice",
  "Flashcard",
  "Leaderboard",
  "Shop",
  "Notes",
  // TopNav items hidden on mobile (sm:hidden or md:hidden)
  "Search",    // full search bar — hidden sm:flex
  "Calendar",  // inside hidden md:flex
  "XP",        // inside hidden md:flex
  "Accuracy",  // inside hidden md:flex
] as const;

export const STUDENT_TOUR_STEPS: TourStepDef[] = [
  {
    target: "Dashboard",
    title: "Dashboard",
    description: "Your home screen: overview of streak, XP, progress, and tasks.",
  },
  {
    target: "Learn",
    title: "Learn",
    description: "Study lessons and mark pages complete to track progress.",
  },
  {
    target: "Practice",
    title: "Practice",
    description: "Solve questions and improve your accuracy topic-by-topic.",
  },
  {
    target: "Flashcard",
    title: "Flashcard",
    description: "Use flashcards to quickly revise key concepts and definitions.",
  },
  {
    target: "Leaderboard",
    title: "Leaderboard",
    description: "Compare XP and streak with other students in your school.",
  },
  {
    target: "Shop",
    title: "Shop",
    description: "Redeem XP for rewards.",
  },
  {
    target: "Notes",
    title: "My Notes",
    description: "Open your saved highlights/notes for quick revision.",
  },
  {
    target: "Search",
    title: "Search",
    description: "Quickly find topics or keywords across subjects.",
  },
  {
    target: "XP",
    title: "XP",
    description: "Your total XP earned from learning and practice.",
  },
  {
    target: "Accuracy",
    title: "Accuracy",
    description: "Your overall accuracy across practice questions.",
  },
  {
    target: "Streak",
    title: "Streak panel",
    description: "Track your daily consistency and keep the streak going.",
  },
  {
    target: "Freezes",
    title: "Streak Freeze",
    description: "Use streak freezes to protect your streak when you miss a day.",
  },
  {
    target: "Trophies",
    title: "Trophy level",
    description: "Your current level and how much XP you need to reach the next one.",
  },
  {
    target: "Statistics",
    title: "Statistics",
    description: "See overall progress, accuracy and total XP at a glance.",
  },
  {
    target: "TodayRevisions",
    title: "Today's revisions",
    description: "Revisit topics scheduled for today to keep memory fresh.",
  },
  {
    target: "Backlogs",
    title: "Backlogs",
    description: "Clear overdue revisions so you don't fall behind.",
  },
  {
    target: "WeakTopics",
    title: "Weak topics",
    description: "Focus on topics where your accuracy is low to improve faster.",
  },
  {
    target: "SubjectPerformance",
    title: "Subject-wise performance",
    description: "Compare accuracy and progress across subjects.",
  },
];
