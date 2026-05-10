"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { QuizLayout } from "./QuizLayout";
import type { MatchQuestion } from "../types/match-the-following.types";
import { getBreakdownScoreColor } from "../utils/quiz.utils";
import { cn } from "../lib/cn";

type ResultsScreenProps = {
  questions: MatchQuestion[];
  allScores: number[];
  onRestart: () => void;
};

export function ResultsScreen({
  questions,
  allScores,
  onRestart,
}: ResultsScreenProps) {
  const totalScore = allScores.reduce((a, b) => a + b, 0);
  const maxScore = questions.length * 4;
  const pct = Math.round((totalScore / maxScore) * 100);

  return (
    <QuizLayout>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-[520px] mx-auto my-16 rounded-[10px] border-2 border-[#8b6914] bg-[#fffef9] px-10 py-12 text-center shadow-[0_8px_40px_rgba(44,26,14,0.12)]"
      >
        <div className="w-[110px] h-[110px] rounded-full border-4 border-[#8b6914] flex flex-col items-center justify-center mx-auto mb-6 bg-[#f5f0e8]">
          <span className="text-[30px] font-bold text-[#2c1a0e] leading-none">
            {pct}%
          </span>
          <span className="text-[11px] uppercase tracking-[0.15em] text-[#8b6914] mt-0.5">
            Score
          </span>
        </div>
        <h2 className="text-[26px] font-bold mb-2 text-[#2c1a0e]">
          Examination Complete
        </h2>
        <p className="text-base italic text-[#7a5c2e] mb-7 font-[family-name:var(--font-crimson),Georgia,serif]">
          You scored <strong>{totalScore}</strong> out of{" "}
          <strong>{maxScore}</strong> marks
        </p>
        <div className="rounded-md border border-[#c8b078] bg-[#f5f0e8] p-4 mb-7 text-left">
          {questions.map((q, i) => (
            <div
              key={q.id}
              className="flex justify-between py-1.5 border-b border-dashed border-[#d9cdb8] text-[15px] font-[family-name:var(--font-crimson),Georgia,serif]"
            >
              <span className="text-[#4a3520]">
                Q{i + 1}: {q.title}
              </span>
              <span
                className="font-bold"
                style={{ color: getBreakdownScoreColor(allScores[i]) }}
              >
                {allScores[i]}/4
              </span>
            </div>
          ))}
        </div>
        <Button
          onClick={onRestart}
          className={cn(
            "bg-[#2c1a0e] text-[#f5f0e8] border-0 px-9 py-3.5 rounded-md text-base font-semibold",
            "font-[family-name:var(--font-eb-garamond),Georgia,serif] tracking-wide",
            "hover:bg-[#3d2a1a]"
          )}
        >
          Attempt Again
        </Button>
      </motion.div>
    </QuizLayout>
  );
}
