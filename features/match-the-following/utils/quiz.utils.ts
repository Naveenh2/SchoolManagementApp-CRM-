/**
 * Pure utility functions for quiz logic. Testable without React.
 */

const TIMER_GREEN = "#2d6a4f";
const TIMER_ORANGE = "#b5651d";
const TIMER_RED = "#8b0000";

export function getTimerColor(timeLeft: number): string {
  if (timeLeft > 30) return TIMER_GREEN;
  if (timeLeft > 15) return TIMER_ORANGE;
  return TIMER_RED;
}

export function getTimerPercent(timeLeft: number, totalSeconds: number = 60): number {
  return (timeLeft / totalSeconds) * 100;
}

export type ItemStatus = "idle" | "selected" | "answered" | "correct" | "wrong" | "missed";

export function getColumnIItemStatus(
  itemId: string,
  selectedItem: string | null,
  answers: Record<string, string>,
  correct: Record<string, string>,
  submitted: boolean
): ItemStatus {
  const isSelected = selectedItem === itemId;
  const isAnswered = !!answers[itemId];
  if (submitted) {
    if (!isAnswered) return "missed";
    return answers[itemId] === correct[itemId] ? "correct" : "wrong";
  }
  if (isAnswered) return "answered";
  if (isSelected) return "selected";
  return "idle";
}

export type OptionStatus = "idle" | "used" | "correct" | "wrong";

export function getColumnIIOptionStatus(
  optionId: string,
  answers: Record<string, string>,
  correct: Record<string, string>,
  itemIds: string[],
  submitted: boolean
): OptionStatus {
  const usedBy = Object.entries(answers).find(([, v]) => v === optionId)?.[0];
  const isUsed = !!usedBy;
  const correctItemId = itemIds.find((id) => correct[id] === optionId);
  const wasCorrectlyMatched = submitted && correctItemId && answers[correctItemId] === optionId;

  if (submitted) {
    if (wasCorrectlyMatched) return "correct";
    if (isUsed) return "wrong";
    return "idle";
  }
  if (isUsed) return "used";
  return "idle";
}

export function getBreakdownScoreColor(score: number): string {
  if (score === 4) return "#2d6a4f";
  if (score >= 2) return "#b5651d";
  return "#8b0000";
}

export function computeScore(answers: Record<string, string>, correct: Record<string, string>, itemIds: string[]): number {
  return itemIds.filter((id) => answers[id] === correct[id]).length;
}
