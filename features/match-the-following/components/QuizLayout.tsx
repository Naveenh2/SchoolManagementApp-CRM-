"use client";

import { ReactNode } from "react";
import { cn } from "../lib/cn";

const fontClasses =
  "font-[family-name:var(--font-eb-garamond),Georgia,serif]";
const fontCrimson = "font-[family-name:var(--font-crimson),Georgia,serif]";

export function QuizLayout({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "min-h-screen flex flex-col items-center text-[#2c1a0e]",
        "bg-gradient-to-br from-[#f5f0e8] to-[#ede4d0]",
        fontClasses,
        className
      )}
    >
      {children}
    </div>
  );
}

export function useCrimsonClass() {
  return fontCrimson;
}
