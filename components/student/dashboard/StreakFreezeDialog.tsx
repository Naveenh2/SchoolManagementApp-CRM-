"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { applyStreakFreezeLogic } from "@/lib/gamification/streak";
import { updateStreakWithFreeze } from "@/lib/gamification/actions";
import { playSuccessSound } from "@/lib/gamification/sound";
import { logger } from "@/lib/logger";
import confetti from "canvas-confetti";
import { cn } from "@/lib/utils";
import { Zap, Trophy, ShieldAlert, Coins, CheckCircle2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { MAX_STREAK_FREEZES } from "@/features/shop/shop.config";

interface StreakFreezeDialogProps {
  open: boolean;
  missingDays: number;
  currentStreak: number;
  longestStreak: number;
  streakFreezes: number;
  totalXp: number;
  onClose: () => void;
  onBuyMoreFreezes?: () => void;
}

export function StreakFreezeDialog({
  open,
  missingDays,
  currentStreak,
  longestStreak,
  streakFreezes,
  totalXp,
  onClose,
  onBuyMoreFreezes,
}: StreakFreezeDialogProps) {
  const [localFreezes, setLocalFreezes] = useState(streakFreezes);
  const [appliedFreeze, setAppliedFreeze] = useState(false);
  const [freezeResult, setFreezeResult] = useState<{
    newStreak: number;
    freezesUsed: number;
    freezeApplied: boolean;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const freezesNeeded = missingDays;
  const freezesShortfall = Math.max(0, freezesNeeded - localFreezes);
  const maxPurchasable = Math.max(0, MAX_STREAK_FREEZES - localFreezes);
  const canRecoverWithPurchase = localFreezes + maxPurchasable >= missingDays;

  const handleApplyFreeze = async () => {
    if (missingDays === 0) {
      logger.info("[StreakFreezeDialog] No missing days, skipping freeze");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = applyStreakFreezeLogic(currentStreak, localFreezes, missingDays);
      
      const dbResult = await updateStreakWithFreeze(
        missingDays,
        result.freezesUsed,
        0,
        currentStreak,
      );

      setFreezeResult({
        newStreak: dbResult.current_streak,
        freezesUsed: result.freezesUsed,
        freezeApplied: result.freezeApplied,
      });

      setAppliedFreeze(true);
      setLocalFreezes(dbResult.streak_freeze);

      // TRIGGER CONFETTI AND SOUND ON SUCCESS
      if (result.freezeApplied) {
        playSuccessSound();
        confetti({
          particleCount: 100,
          angle: 60,
          spread: 55,
          origin: { x: 0, y: 0.6 }
        });
        confetti({
          particleCount: 100,
          angle: 120,
          spread: 55,
          origin: { x: 1, y: 0.6 }
        });
      }

    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Failed to apply freeze";
      console.error("[StreakFreezeDialog] Error applying freeze:", errorMsg);
      setError(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const resultStreak = freezeResult?.newStreak ?? currentStreak;
  const freezesAfterApply = localFreezes;

  const handleDialogOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      logger.info("[StreakFreezeDialog] Dialog closing via onOpenChange");
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="sm:max-w-md rounded-xl p-6 border-none shadow-xl bg-white dark:bg-slate-900 select-none">
        
        <DialogHeader className="mb-4">
          <DialogTitle className="text-xl font-bold text-gray-800 dark:text-gray-100">
            {appliedFreeze ? (freezeResult?.freezeApplied ? "Streak Preserved!" : "Streak Reset") : "Streak Status"}
          </DialogTitle>
          <DialogDescription className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {missingDays > 0 && !appliedFreeze 
              ? `You have ${missingDays} missing day(s)` 
              : "Manage your consistency stats"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Error Message */}
          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800/50 rounded-xl flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-500 dark:text-red-400 shrink-0 mt-0.5" />
              <p className="text-sm font-bold text-red-700 dark:text-red-300 leading-tight">{error}</p>
            </div>
          )}

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-blue-50/50 dark:bg-blue-900/20 rounded-2xl border-2 border-b-4 border-blue-100 dark:border-blue-800/50">
              <div className="flex items-center gap-2 mb-1">
                <Zap className="w-4 h-4 text-blue-500 dark:text-blue-400 fill-blue-500 dark:fill-blue-400" />
                <span className="text-[10px] font-bold text-blue-400 dark:text-blue-300 uppercase tracking-widest">Current</span>
              </div>
              <p className="text-2xl font-black text-blue-600 dark:text-blue-400">
                {resultStreak}
              </p>
            </div>
            <div className="p-4 bg-orange-50/50 dark:bg-orange-900/20 rounded-2xl border-2 border-b-4 border-orange-100 dark:border-orange-800/50">
              <div className="flex items-center gap-2 mb-1">
                <Trophy className="w-4 h-4 text-orange-500 dark:text-orange-400" />
                <span className="text-[10px] font-bold text-orange-400 dark:text-orange-300 uppercase tracking-widest">Longest</span>
              </div>
              <p className="text-2xl font-black text-orange-600 dark:text-orange-400">
                {longestStreak < resultStreak ? resultStreak : longestStreak}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {!appliedFreeze ? (
              <>
                {/* Information Area */}
                <div className="bg-gray-50 dark:bg-slate-800/50 rounded-2xl p-5 border border-gray-100 dark:border-slate-700 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                       <ShieldAlert className="w-5 h-5 text-amber-500 dark:text-amber-400" />
                       <span className="text-sm font-bold text-gray-700 dark:text-gray-300">Freezes: {freezesAfterApply}/5</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-bold text-gray-600 dark:text-gray-400">
                      <Coins className="w-4 h-4" />
                      <span className="text-sm">{totalXp} XP</span>
                    </div>
                  </div>

                  {missingDays > 0 && (
                    <div className="pt-2 border-t border-gray-200 dark:border-slate-700">
                       {freezesShortfall > 0 ? (
                         <p className={cn("text-sm font-bold", canRecoverWithPurchase ? "text-orange-500" : "text-red-500")}>
                           {canRecoverWithPurchase 
                             ? `Need ${freezesShortfall} more freeze(s) to save streak.` 
                             : "Not enough freezes available to recover."}
                         </p>
                       ) : (
                         <p className="text-sm font-bold text-green-600">
                           Streak can be recovered with your freezes!
                         </p>
                       )}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  {freezesShortfall > 0 && canRecoverWithPurchase ? (
                    <>
                    <Link href="shop">
                      <Button
                        onClick={onBuyMoreFreezes}
                        className="w-full py-6 rounded-xl border-b-4 font-bold text-base transition-all bg-blue-600 hover:bg-blue-700 border-blue-800 text-white"
                      >
                        Go to Shop
                      </Button>
                    </Link>
                      <Button
                        variant="ghost"
                        onClick={handleApplyFreeze}
                        disabled={isLoading}
                        className="text-gray-400 dark:text-gray-500 font-bold hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                      >
                        Acknowledge Streak Reset
                      </Button>
                    </>
                  ) : (
                    <Button
                      onClick={handleApplyFreeze}
                      disabled={missingDays === 0 || isLoading}
                      className={cn(
                        "w-full py-6 rounded-xl border-b-4 font-bold text-base transition-all",
                        missingDays > 0
                          ? "bg-primary hover:bg-primary/90 border-primary-border text-white active:translate-y-0.5 active:border-b-2"
                          : "bg-gray-200 text-gray-400 border-gray-300 pointer-events-none"
                      )}
                    >
                      {isLoading 
                        ? "Applying..." 
                        : missingDays === 0 
                          ? "Up to date" 
                          : freezesShortfall > 0 
                            ? "Reset Streak" 
                            : "Restore Streak"}
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    onClick={onClose}
                    className="text-gray-400 dark:text-gray-500 text-xs font-bold uppercase tracking-widest hover:bg-gray-100 dark:hover:bg-slate-800"
                  >
                    Close
                  </Button>
                </div>
              </>
            ) : (
              <div className="text-center py-4 space-y-6">
                <div className={cn(
                  "w-16 h-16 mx-auto rounded-full flex items-center justify-center border-2",
                  freezeResult?.freezeApplied 
                    ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800/50 text-green-600 dark:text-green-400" 
                    : "bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800/50 text-orange-600 dark:text-orange-400"
                )}>
                  {freezeResult?.freezeApplied 
                    ? <CheckCircle2 className="w-8 h-8" /> 
                    : <AlertTriangle className="w-8 h-8" />}
                </div>
                
                <div className="space-y-1">
                  <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">
                    {freezeResult?.freezeApplied ? "Success!" : "Reset Finished"}
                  </h3>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400 px-4">
                    {freezeResult?.freezeApplied 
                      ? "Used streak freezes to preserve your progress." 
                      : "Your streak was reset to 1. Start fresh from today!"}
                  </p>
                </div>

                <Button
                  onClick={onClose}
                  className="w-full py-6 bg-primary hover:bg-primary/90 border-primary-border text-white rounded-xl border-b-4 font-bold"
                >
                  Continue
                </Button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
