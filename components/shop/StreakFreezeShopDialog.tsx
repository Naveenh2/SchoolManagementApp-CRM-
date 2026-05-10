"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Shield, Coins, Plus, Minus } from "lucide-react";
import { STREAK_FREEZE_CONFIG, TEXT_PRIMARY, TEXT_MUTED, MAX_STREAK_FREEZES, STREAK_FREEZE_PRICE_XP } from "@/features/shop/shop.config";

interface StreakFreezeShopDialogProps {
  open: boolean;
  owned: number;
  totalXp: number;
  isPending: boolean;
  onBuy: (quantity: number) => void;
  onOpenChange: (open: boolean) => void;
}

export function StreakFreezeShopDialog({
  open,
  owned,
  totalXp,
  isPending,
  onBuy,
  onOpenChange,
}: StreakFreezeShopDialogProps) {
  const [quantity, setQuantity] = useState(1);
  const maxPurchasable = MAX_STREAK_FREEZES - owned;
  const totalCost = quantity * STREAK_FREEZE_PRICE_XP;
  const canAfford = totalXp >= totalCost;
  const cfg = STREAK_FREEZE_CONFIG;

  const handleBuy = () => {
    if (canAfford && quantity > 0 && quantity <= maxPurchasable) {
      onBuy(quantity);
    }
  };

  // Reset quantity when dialog opens
  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      setQuantity(1);
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl p-6 border-none shadow-2xl bg-white dark:bg-slate-900">
        <DialogHeader className="mb-4">
          <div className="flex items-center gap-3 mb-2">
            <div
              className={`
                w-12 h-12 rounded-full flex items-center justify-center
                bg-linear-to-br ${cfg.circleBg}
              `}
            >
              <Shield className={`w-6 h-6 ${cfg.iconColor}`} />
            </div>
            <div>
              <DialogTitle className={`text-xl font-bold ${TEXT_PRIMARY}`}>
                Buy Streak Freezes
              </DialogTitle>
            </div>
          </div>
          <DialogDescription className={`text-sm font-medium ${TEXT_MUTED}`}>
            Prevent your learning streak from resetting when you miss a day
          </DialogDescription>
        </DialogHeader>

        {/* Content */}
        <div className="space-y-4">
          {/* Current owned */}
          <div
            className={`
              p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50
              border border-slate-200 dark:border-slate-700
            `}
          >
            <div className="flex items-center justify-between">
              <span className={`text-sm font-medium ${TEXT_MUTED}`}>
                Currently owned:
              </span>
              <Badge variant="secondary" className={cfg.badgeBg}>
                {owned}/{MAX_STREAK_FREEZES}
              </Badge>
            </div>
          </div>

          {/* Quantity selector */}
          {maxPurchasable > 0 ? (
            <div className="space-y-3">
              <label className={`text-sm font-bold ${TEXT_PRIMARY}`}>
                How many to buy?
              </label>
              <div className="flex items-center justify-center gap-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={isPending || quantity <= 1}
                  className={`
                    p-3 rounded-lg flex items-center justify-center
                    transition-all duration-150 border-2
                    ${
                      quantity <= 1
                        ? "bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-400 cursor-not-allowed"
                        : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:border-red-300 dark:hover:border-red-600 hover:text-red-500 dark:hover:text-red-400"
                    }
                  `}
                >
                  <Minus className="w-5 h-5" />
                </button>

                <div className="text-center min-w-20">
                  <div className={`text-4xl font-black ${cfg.textColor}`}>
                    {quantity}
                  </div>
                  <span className={`text-xs font-bold ${TEXT_MUTED}`}>
                    Freeze{quantity > 1 ? "s" : ""}
                  </span>
                </div>

                <button
                  onClick={() => setQuantity(Math.min(maxPurchasable, quantity + 1))}
                  disabled={isPending || quantity >= maxPurchasable}
                  className={`
                    p-3 rounded-lg flex items-center justify-center
                    transition-all duration-150 border-2
                    ${
                      quantity >= maxPurchasable
                        ? "bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-400 cursor-not-allowed"
                        : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:border-green-300 dark:hover:border-green-600 hover:text-green-500 dark:hover:text-green-400"
                    }
                  `}
                  title={quantity >= maxPurchasable ? `Maximum ${MAX_STREAK_FREEZES} streak freezes allowed` : ""}
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
              {quantity >= maxPurchasable && maxPurchasable > 0 && (
                <div className="text-center p-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50">
                  <p className="text-xs font-bold text-amber-700 dark:text-amber-300">
                    You can have no more than {MAX_STREAK_FREEZES} streak freezes
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div
              className={`
                p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20
                border border-amber-200 dark:border-amber-800/50
              `}
            >
              <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                You&apos;ve reached the maximum of {MAX_STREAK_FREEZES} streak freezes!
              </p>
            </div>
          )}

          {/* Cost breakdown */}
          {maxPurchasable > 0 && (
            <div className="space-y-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between text-sm">
                <span className={TEXT_MUTED}>Price per freeze:</span>
                <span className={`font-bold ${cfg.textColor}`}>
                  {STREAK_FREEZE_PRICE_XP} XP
                </span>
              </div>
              <div className="flex items-center justify-between text-sm font-bold">
                <span className={TEXT_PRIMARY}>Total cost:</span>
                <span
                  className={`
                    ${canAfford ? cfg.textColor : "text-red-500 dark:text-red-400"}
                  `}
                >
                  {totalCost} XP
                </span>
              </div>
            </div>
          )}

          {/* XP balance */}
          <div
            className={`
              p-3 rounded-lg flex items-center justify-between
              ${
                canAfford
                  ? "bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/50"
                  : "bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50"
              }
            `}
          >
            <div className="flex items-center gap-2">
              <Coins className={`w-4 h-4 ${canAfford ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`} />
              <span className="text-sm font-medium">Your XP:</span>
            </div>
            <span
              className={`
                font-bold text-sm
                ${canAfford ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}
              `}
            >
              {totalXp} XP
            </span>
          </div>

          {!canAfford && maxPurchasable > 0 && (
            <div className="text-xs font-medium text-red-600 dark:text-red-400 text-center">
              You need {totalCost - totalXp} more XP
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-6">
          <DialogClose asChild>
            <Button
              variant="outline"
              className="flex-1"
              disabled={isPending}
            >
              Cancel
            </Button>
          </DialogClose>
          {maxPurchasable > 0 && (
            <Button
              onClick={handleBuy}
              disabled={!canAfford || isPending || quantity <= 0}
              className={`
                flex-1 bg-linear-to-r ${cfg.btnGradient}
                text-white font-bold
                hover:shadow-lg transition-all duration-200
                disabled:opacity-50 disabled:cursor-not-allowed
              `}
            >
              {isPending ? "Buying..." : `Buy ${quantity} Freeze${quantity > 1 ? "s" : ""}`}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
