"use client";

import { useEffect } from "react";

const TICK_MS = 1000;

/**
 * Owns all timer side-effects. tick() decrements store timeLeft; onExpire is
 * called when time hits 0.
 */
export function useQuizTimer(
  active: boolean,
  tick: () => boolean,
  onExpire: () => void
): void {
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      const expired = tick();
      if (expired) {
        onExpire();
        clearInterval(id);
      }
    }, TICK_MS);
    return () => clearInterval(id);
  }, [active, tick, onExpire]);
}
