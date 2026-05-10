"use client";

import { Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CARD_BASE,
  STREAK_FREEZE_CONFIG,
  TEXT_PRIMARY,
  TEXT_MUTED,
  MAX_STREAK_FREEZES,
} from "@/features/shop/shop.config";

interface StreakFreezeCardProps {
  owned: number;
  onBuy: () => void;
  isPending: boolean;
}

export function StreakFreezeCard({
  owned,
  onBuy,
  isPending,
}: StreakFreezeCardProps) {
  const isMaxed = owned >= MAX_STREAK_FREEZES;
  const cfg = STREAK_FREEZE_CONFIG;

  return (
    <div
      className={`
        relative group flex flex-col items-center rounded-2xl border-2 border-b-4 overflow-hidden
        transition-all duration-200 shadow-sm pt-4 pb-3 px-3
        ${CARD_BASE}
        ${
          isMaxed
            ? `${cfg.borderColor} border-b-blue-400 dark:border-b-blue-700 opacity-75 cursor-not-allowed`
            : `${cfg.borderColor} border-b-blue-400 dark:border-b-blue-700 hover:-translate-y-1 hover:shadow-md ${cfg.cardGlow}`
        }
      `}
    >
      {/* Circle background with icon */}
      <div
        className={`
          w-16 h-16 sm:w-18 sm:h-18
          rounded-full flex items-center justify-center
          bg-gradient-to-br ${cfg.circleBg}
          mb-3 transition-transform duration-200
          ${!isMaxed && "group-hover:scale-110"}
        `}
      >
        <Shield className={`w-8 h-8 sm:w-9 sm:h-9 ${cfg.iconColor}`} />
      </div>

      {/* Title and subtitle */}
      <h3 className={`text-sm font-bold ${TEXT_PRIMARY} text-center`}>
        Streak Freeze
      </h3>
      <p className={`text-xs ${TEXT_MUTED} text-center mt-0.5`}>
        Prevents streak loss
      </p>

      {/* Owned badge */}
      <div className="mt-3 mb-3">
        <Badge variant="outline" className={cfg.badgeBg}>
          {owned}/{MAX_STREAK_FREEZES} owned
        </Badge>
      </div>

      {/* Action button */}
      {isMaxed ? (
        <div className={`text-xs font-semibold ${cfg.textColor}`}>
          Max owned
        </div>
      ) : (
        <Button
          onClick={onBuy}
          disabled={isPending || isMaxed}
          className={`
            w-full text-xs sm:text-sm font-bold
            bg-gradient-to-r ${cfg.btnGradient}
            text-white hover:shadow-lg
            transition-all duration-200
            disabled:opacity-50 disabled:cursor-not-allowed
            h-8 sm:h-9
          `}
        >
          {isPending ? "Buying..." : "Buy Freeze"}
        </Button>
      )}
    </div>
  );
}
