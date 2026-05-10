"use client";

import { Shield, Zap, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { STREAK_FREEZE_CONFIG, TEXT_PRIMARY, TEXT_MUTED } from "@/features/shop/shop.config";

interface StreakFreezeBannerProps {
  owned: number;
  onBuy: () => void;
  isPending: boolean;
  totalXp: number;
}

export function StreakFreezeBanner({
  owned,
  onBuy,
  isPending,
  totalXp,
}: StreakFreezeBannerProps) {
  const isMaxed = owned >= 5;
  const cfg = STREAK_FREEZE_CONFIG;
  const canAfford = totalXp >= 100;

  return (
    <div
      className={`
        relative overflow-hidden rounded-3xl border-2 border-b-4
        bg-linear-to-br ${cfg.circleBg}
        transition-all duration-200 shadow-md
        ${
          isMaxed
            ? `${cfg.borderColor} border-b-blue-400 dark:border-b-blue-700 opacity-85`
            : `${cfg.borderColor} border-b-blue-400 dark:border-b-blue-700 hover:shadow-lg hover:-translate-y-1`
        }
      `}
    >
      {/* ── Animated background gradient ── */}
      <div className="absolute inset-0 bg-linear-to-r from-blue-400/10 via-cyan-400/5 to-transparent opacity-60" />
      
      {/* ── Content ── */}
      <div className="relative px-6 sm:px-8 md:px-10 py-6 sm:py-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        
        {/* ── Left side: Icon + Text ── */}
        <div className="flex items-start sm:items-center gap-4 flex-1">
          {/* Icon circle */}
          <div
            className={`
              w-16 h-16 sm:w-20 sm:h-20
              rounded-2xl flex items-center justify-center
              bg-linear-to-br from-blue-100 to-cyan-100 dark:from-blue-900/40 dark:to-cyan-900/40
              border-2 ${cfg.borderColor}
              shrink-0 shadow-sm
            `}
          >
            <Shield className={`w-8 h-8 sm:w-10 sm:h-10 ${cfg.iconColor}`} />
          </div>

          {/* Text content */}
          <div className="flex-1 min-w-0 space-y-1 sm:space-y-2">
            <h3 className={`text-lg sm:text-2xl font-black ${TEXT_PRIMARY} leading-tight`}>
              Streak Freezes
            </h3>
            <p className={`text-xs sm:text-sm font-medium ${TEXT_MUTED}`}>
              Save your learning streak on busy days
            </p>
            
            {/* Stats row */}
            <div className="flex items-center gap-4 mt-3 flex-wrap">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className={cfg.badgeBg}>
                  {owned}/5 owned
                </Badge>
              </div>
              <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold px-3 py-1.5 rounded-lg bg-white/50 dark:bg-slate-800/50 border border-blue-200 dark:border-blue-800/50 ${cfg.textColor}">
                <Zap className="w-4 h-4" />
                100 XP each
              </div>
            </div>
          </div>
        </div>

        {/* ── Right side: Buy button ── */}
        <div className="flex flex-col sm:flex-col gap-2 sm:gap-3 w-full sm:w-auto sm:shrink-0">
          {isMaxed ? (
            <div className="flex items-center justify-center h-12 px-6 rounded-xl bg-blue-100 dark:bg-blue-900/30 border-2 border-blue-300 dark:border-blue-700">
              <span className={`text-sm font-bold ${cfg.textColor}`}>
                Maxed Out
              </span>
            </div>
          ) : (
            <Button
              onClick={onBuy}
              disabled={isPending || isMaxed}
              className={`
                h-12 px-6 sm:px-8 rounded-xl font-bold text-sm sm:text-base
                bg-linear-to-r ${cfg.btnGradient}
                text-white hover:shadow-lg
                transition-all duration-200 shadow-md
                disabled:opacity-50 disabled:cursor-not-allowed
                flex items-center justify-center gap-2 whitespace-nowrap
              `}
            >
              {isPending ? (
                <>
                  <span>Buying...</span>
                </>
              ) : (
                <>
                  <span>Buy Now</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>
          )}
          
          {!canAfford && !isMaxed && (
            <p className="text-xs text-center text-red-500 dark:text-red-400 font-medium">
              Need 100 XP
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
