"use client";

import { create } from "zustand";
import type { MatchQuestion } from "../types/match-the-following.types";
import { computeScore } from "../utils/quiz.utils";

export type QuizPhase = "quiz" | "submitted" | "completed";

type MatchTheFollowingState = {
  phase: QuizPhase;
  currentIndex: number;
  answers: Record<string, string>;
  selectedItemId: string | null;
  score: number | null;
  allScores: number[];
  timeLeft: number;
  timerActive: boolean;
  shakeOptionId: string | null;
  questions: MatchQuestion[];
};

type MatchTheFollowingActions = {
  setQuestions: (questions: MatchQuestion[]) => void;
  selectItem: (itemId: string) => void;
  selectOption: (optionId: string) => void;
  submit: () => void;
  goNext: () => void;
  restart: () => void;
  setTimeLeft: (n: number) => void;
  setTimerActive: (active: boolean) => void;
  tickTimer: () => boolean;
  triggerShake: (optionId: string) => void;
  resetForQuestion: () => void;
};

const TOTAL_SECONDS = 60;

export const useMatchTheFollowingStore = create<MatchTheFollowingState & MatchTheFollowingActions>((set, get) => ({
  phase: "quiz",
  currentIndex: 0,
  answers: {},
  selectedItemId: null,
  score: null,
  allScores: [],
  timeLeft: TOTAL_SECONDS,
  timerActive: true,
  shakeOptionId: null,
  questions: [],

  setQuestions: (questions) => set({ questions }),

  selectItem: (itemId) => {
    const { selectedItemId } = get();
    set({ selectedItemId: selectedItemId === itemId ? null : itemId });
  },

  selectOption: (optionId) => {
    const { selectedItemId, answers, phase } = get();
    if (phase !== "quiz") return;
    if (!selectedItemId) {
      get().triggerShake(optionId);
      return;
    }
    const updated = { ...answers };
    Object.keys(updated).forEach((k) => {
      if (updated[k] === optionId) delete updated[k];
    });
    updated[selectedItemId] = optionId;
    set({ answers: updated, selectedItemId: null });
  },

  submit: () => {
    const { questions, currentIndex, answers } = get();
    const q = questions[currentIndex];
    if (!q) return;
    const score = computeScore(answers, q.correct, q.items.map((i) => i.id));
    set({
      phase: "submitted",
      score,
      timerActive: false,
    });
  },

  goNext: () => {
    const { questions, currentIndex, score, allScores } = get();
    const newScores = [...allScores, score ?? 0];
    const isLast = currentIndex + 1 >= questions.length;
    set({
      phase: isLast ? "completed" : "quiz",
      currentIndex: isLast ? currentIndex : currentIndex + 1,
      allScores: newScores,
      answers: {},
      selectedItemId: null,
      score: null,
      timeLeft: TOTAL_SECONDS,
      timerActive: true,
    });
  },

  restart: () =>
    set({
      phase: "quiz",
      currentIndex: 0,
      allScores: [],
      answers: {},
      selectedItemId: null,
      score: null,
      timeLeft: TOTAL_SECONDS,
      timerActive: true,
      shakeOptionId: null,
    }),

  setTimeLeft: (n) => set({ timeLeft: n }),
  setTimerActive: (active) => set({ timerActive: active }),
  tickTimer: () => {
    const state = get();
    const newLeft = Math.max(0, state.timeLeft - 1);
    set({ timeLeft: newLeft });
    return newLeft === 0;
  },
  triggerShake: (optionId) => {
    set({ shakeOptionId: optionId });
    setTimeout(() => set({ shakeOptionId: null }), 600);
  },
  resetForQuestion: () =>
    set({
      answers: {},
      selectedItemId: null,
      score: null,
      timeLeft: TOTAL_SECONDS,
      timerActive: true,
    }),
}));
