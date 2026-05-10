"use client";

import { motion } from "framer-motion";
import { ColumnItem } from "./ColumnItem";
import { AnswerKey } from "./AnswerKey";
import { QuizLayout } from "./QuizLayout";
import type { MatchQuestion } from "../types/match-the-following.types";
import {
  getColumnIItemStatus,
  getColumnIIOptionStatus,
} from "../utils/quiz.utils";
import { Button } from "@/components/ui/button";
import { cn } from "../lib/cn";

type QuizScreenProps = {
  question: MatchQuestion;
  questionIndex: number;
  totalQuestions: number;
  answers: Record<string, string>;
  selectedItemId: string | null;
  phase: "quiz" | "submitted";
  score: number | null;
  shakeOptionId: string | null;
  onSelectItem: (itemId: string) => void;
  onSelectOption: (optionId: string) => void;
  onSubmit: () => void;
  onNext: () => void;
};

export function QuizScreen({
  question,
  questionIndex,
  totalQuestions,
  answers,
  selectedItemId,
  phase,
  score,
  shakeOptionId,
  onSelectItem,
  onSelectOption,
  onSubmit,
  onNext,
}: QuizScreenProps) {
  const submitted = phase === "submitted";
  const instruction = submitted
    ? "Review your answers below."
    : selectedItemId
      ? `Now click or drop the correct match for "${question.items.find((i) => i.id === selectedItemId)?.text}"`
      : "Drag a left item onto a right item to match, or click an item in Column I, then click its match in Column II.";
  const progressPct = (questionIndex / totalQuestions) * 100;

  return (
    <QuizLayout>
      <header className="w-full max-w-[860px] flex justify-between items-center pt-6 px-6 pb-3 border-b-2 border-[#8b6914]">
        <div className="flex items-center gap-3.5">
          <div className="text-[28px] text-[#8b6914] leading-none">✦</div>
          <div>
            <div className="text-[17px] font-bold text-[#2c1a0e] tracking-wide">
              UPSC Civil Services Examination
            </div>
            <div className="text-[13px] text-[#7a5c2e] italic">
              General Studies — Match the Following
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-baseline gap-0.5 bg-[#2c1a0e] px-3.5 py-1.5 rounded">
            <span className="text-[22px] font-bold text-[#f5f0e8]">{questionIndex + 1}</span>
            <span className="text-sm text-[#c4a45a]">/ {totalQuestions}</span>
          </div>
        </div>
      </header>

      <div className="w-full max-w-[860px] h-1 bg-[#d9cdb8]">
        <motion.div
          className="h-full bg-[#8b6914]"
          initial={false}
          animate={{ width: `${progressPct}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>

      <main className="w-full max-w-[860px] py-7 px-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="rounded-lg border-[1.5px] border-[#c8b078] bg-[#fffef9] p-8 shadow-[0_4px_32px_rgba(44,26,14,0.1),0_1px_4px_rgba(44,26,14,0.06)]"
        >
          <div className="flex items-start gap-3.5 mb-2">
            <span className="shrink-0 mt-1 rounded px-2.5 py-1 text-[13px] font-bold tracking-wide bg-[#2c1a0e] text-[#f5f0e8]">
              Q{questionIndex + 1}
            </span>
            <h2 className="text-[20px] font-semibold leading-snug text-[#2c1a0e]">
              Match Column I ({question.title}) with Column II
            </h2>
          </div>
          <p className="text-sm italic text-[#7a5c2e] mb-6 ml-12 min-h-5">
            {instruction}
          </p>

          <div className="grid grid-cols-[1fr_24px_1fr] gap-0 mb-6">
            <div className="flex flex-col gap-2.5">
              <div className="mb-1.5 pb-1.5 border-b border-[#c8b078]">
                <span className="text-xs uppercase tracking-widest font-bold text-[#8b6914] font-[family-name:var(--font-crimson),Georgia,serif]">
                  Column I
                </span>
              </div>
              {question.items.map(({ id, label, text }) => {
                const status = getColumnIItemStatus(
                  id,
                  selectedItemId,
                  answers,
                  question.correct,
                  submitted
                );
                return (
                  <ColumnItem
                    key={id}
                    label={label}
                    text={text}
                    status={status}
                    answerTag={answers[id]}
                    showTick={submitted && status === "correct"}
                    showCross={submitted && status === "wrong"}
                    cursor={submitted ? "default" : "pointer"}
                    onClick={() => !submitted && onSelectItem(id)}
                    draggable={!submitted}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", id);
                    }}
                  />
                );
              })}
            </div>

            <div className="flex flex-col items-center justify-center gap-2.5 pt-9">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="h-1.5 w-1.5 rounded-full bg-[#c8b078]"
                />
              ))}
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="mb-1.5 pb-1.5 border-b border-[#c8b078]">
                <span className="text-xs uppercase tracking-widest font-bold text-[#8b6914] font-[family-name:var(--font-crimson),Georgia,serif]">
                  Column II
                </span>
              </div>
              {question.options.map(({ id, text }) => {
                const status = getColumnIIOptionStatus(
                  id,
                  answers,
                  question.correct,
                  question.items.map((i) => i.id),
                  submitted
                );
                const usedBy = Object.entries(answers).find(([, v]) => v === id)?.[0];
                return (
                  <ColumnItem
                    key={id}
                    label={id}
                    text={text}
                    status={status}
                    answerTag={usedBy}
                    tagUsedBy={!!usedBy}
                    showTick={submitted && status === "correct"}
                    showCross={submitted && status === "wrong"}
                    cursor={submitted ? "default" : selectedItemId ? "pointer" : "not-allowed"}
                    onClick={() => onSelectOption(id)}
                    animateShake={shakeOptionId === id}
                    onDragOver={(e) => {
                      if (submitted) return;
                      e.preventDefault();
                    }}
                    onDrop={(e) => {
                      if (submitted) return;
                      e.preventDefault();
                      const itemId = e.dataTransfer.getData("text/plain");
                      if (!itemId) return;
                      onSelectItem(itemId);
                      onSelectOption(id);
                    }}
                  />
                );
              })}
            </div>
          </div>

          {submitted && <AnswerKey question={question} />}

          {submitted ? (
            <div className="flex justify-between items-center pt-5 border-t border-[#d9cdb8]">
              <div className="flex items-baseline gap-1">
                <span className="text-[36px] font-bold text-[#2c1a0e]">{score}</span>
                <span className="text-base italic text-[#7a5c2e]">/4 correct</span>
              </div>
              <Button
                onClick={onNext}
                className={cn(
                  "bg-[#8b6914] text-[#fffef9] border-0 px-7 py-3 rounded-md text-[15px] font-semibold",
                  "font-[family-name:var(--font-eb-garamond),Georgia,serif] tracking-wide",
                  "hover:bg-[#7a5c12]"
                )}
              >
                {questionIndex + 1 >= totalQuestions ? "View Results" : "Next Question"} →
              </Button>
            </div>
          ) : (
            <div className="flex justify-between items-center pt-5 border-t border-[#d9cdb8]">
              <span className="text-sm italic text-[#7a5c2e]">
                {Object.keys(answers).length}/4 matched
              </span>
              <Button
                onClick={onSubmit}
                disabled={Object.keys(answers).length < 4}
                className={cn(
                  "bg-[#2c1a0e] text-[#f5f0e8] border-0 px-7 py-3 rounded-md text-[15px] font-semibold",
                  "font-[family-name:var(--font-eb-garamond),Georgia,serif] tracking-wide",
                  "hover:bg-[#3d2a1a] disabled:opacity-50"
                )}
              >
                Submit Answer
              </Button>
            </div>
          )}
        </motion.div>
      </main>
    </QuizLayout>
  );
}
