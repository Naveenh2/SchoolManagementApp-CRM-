"use client";

import { motion } from "framer-motion";
import type { MatchQuestion } from "../types/match-the-following.types";

type AnswerKeyProps = {
  question: MatchQuestion;
};

export function AnswerKey({ question }: AnswerKeyProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-md border border-[#c8b078] bg-[#f5f0e8] px-5 py-4 mb-5"
    >
      <div className="mb-3 text-[11px] uppercase tracking-[0.15em] font-bold text-[#8b6914]">
        Answer Key
      </div>
      <div className="flex flex-col gap-1.5">
        {question.items.map(({ id, text }) => (
          <div key={id} className="flex items-center gap-2.5 text-sm">
            <span className="flex-1 text-[15px] text-[#4a3520] font-[family-name:var(--font-crimson),Georgia,serif]">
              {id}. {text}
            </span>
            <span className="font-bold text-[#8b6914]">→</span>
            <span className="flex-1 text-[15px] font-semibold text-[#2d6a4f] font-[family-name:var(--font-crimson),Georgia,serif]">
              {question.options.find((o) => o.id === question.correct[id])?.text}
            </span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
