"use client";

import { getTimerColor, getTimerPercent } from "../utils/quiz.utils";

const R = 20;
const CIRCUMFERENCE = 2 * Math.PI * R;

type TimerRingProps = {
  timeLeft: number;
  totalSeconds?: number;
};

export function TimerRing({ timeLeft, totalSeconds = 60 }: TimerRingProps) {
  const color = getTimerColor(timeLeft);
  const pct = getTimerPercent(timeLeft, totalSeconds);
  const strokeDashoffset = CIRCUMFERENCE * (1 - pct / 100);

  return (
    <svg width="48" height="48" viewBox="0 0 48 48" className="shrink-0">
      <circle
        cx="24"
        cy="24"
        r={R}
        fill="none"
        stroke="#e8e0d0"
        strokeWidth="4"
      />
      <circle
        cx="24"
        cy="24"
        r={R}
        fill="none"
        stroke={color}
        strokeWidth="4"
        strokeDasharray={CIRCUMFERENCE}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
        transform="rotate(-90 24 24)"
        className="transition-[stroke-dashoffset,stroke] duration-1000 ease-linear"
      />
      <text
        x="24"
        y="28"
        textAnchor="middle"
        style={{
          fontSize: 13,
          fontFamily: "Georgia",
          fill: color,
          fontWeight: "bold",
        }}
      >
        {timeLeft}s
      </text>
    </svg>
  );
}
