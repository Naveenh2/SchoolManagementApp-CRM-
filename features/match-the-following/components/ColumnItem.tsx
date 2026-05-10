"use client";

import type React from "react";
import { motion } from "framer-motion";
import { cn } from "../lib/cn";
import type { ItemStatus, OptionStatus } from "../utils/quiz.utils";

type Status = ItemStatus | OptionStatus;

const statusClasses: Record<string, string> = {
  idle: "border-[1.5px] border-[#d9cdb8] bg-[#faf8f2]",
  selected:
    "border-2 border-[#8b6914] bg-[#fef9ee] shadow-[0_0_0_3px_rgba(139,105,20,0.13)]",
  answered: "border-[1.5px] border-[#a0c4a0] bg-[#f0f7f0]",
  used: "border-[1.5px] border-[#a0c4a0] bg-[#f0f7f0]",
  correct: "border-2 border-[#2d6a4f] bg-[#f0faf4]",
  wrong: "border-2 border-[#8b0000] bg-[#fdf3f3]",
  missed: "border border-dashed border-[#8b6914] bg-[#fef9ee] opacity-70",
};

export type ColumnItemProps = {
  label: string;
  text: string;
  status: Status;
  answerTag?: string;
  tagUsedBy?: boolean;
  showTick?: boolean;
  showCross?: boolean;
  cursor?: "pointer" | "default" | "not-allowed";
  onClick?: () => void;
  animateShake?: boolean;
  draggable?: boolean;
  // Loosen drag event types to be compatible with Framer Motion's handlers
  onDragStart?: (event: any) => void;
  onDragOver?: (event: any) => void;
  onDrop?: (event: any) => void;
};

export function ColumnItem({
  label,
  text,
  status,
  answerTag,
  tagUsedBy,
  showTick,
  showCross,
  cursor = "pointer",
  onClick,
  animateShake,
  draggable,
  onDragStart,
  onDragOver,
  onDrop,
}: ColumnItemProps) {
  return (
    <motion.div
      animate={animateShake ? { x: [0, -6, 6, -4, 4, 0] } : undefined}
      transition={{ duration: 0.5 }}
      className={cn(
        "flex items-center gap-2.5 rounded-md border px-3.5 py-2.5 min-h-[52px] transition-all",
        "font-[family-name:var(--font-crimson),Georgia,serif] text-[15px] leading-snug",
        statusClasses[status] ?? statusClasses.idle,
        cursor === "pointer" && "cursor-pointer",
        cursor === "default" && "cursor-default",
        cursor === "not-allowed" && "cursor-not-allowed"
      )}
      onClick={onClick}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-[#2c1a0e] text-[12px] font-bold text-[#f5f0e8]">
        {label}
      </span>
      <span className="flex-1">{text}</span>
      {answerTag &&
        (tagUsedBy ? (
          <span className="shrink-0 rounded px-1.5 py-0.5 text-xs font-semibold text-[#7a5c2e] bg-[#f5edd5]">
            {answerTag} →
          </span>
        ) : (
          <span className="shrink-0 rounded px-1.5 py-0.5 text-xs font-semibold text-[#2d6a4f] bg-[#d4edda]">
            → {answerTag}
          </span>
        ))}
      {showTick && <span className="shrink-0 text-[16px] font-black text-[#2d6a4f]">✓</span>}
      {showCross && <span className="shrink-0 text-[16px] font-black text-[#8b0000]">✗</span>}
    </motion.div>
  );
}
