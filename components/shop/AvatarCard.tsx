"use client";

import { Zap, ShoppingBag, Lock as LockIcon, CheckCircle2 } from "lucide-react";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip";
import {
  AvatarData,
  RARITY_CONFIG,
  CARD_BASE,
  CARD_SURFACE,
  BORDER_SUBTLE,
  TEXT_PRIMARY,
  TEXT_MUTED,
  getInitials,
} from "@/features/shop/shop.config";

// ── Shared selected-state card decorations ────────────────────────────────────

function SelectedTopBar() {
  return (
    <div className="absolute top-0 left-0 right-0 h-0.5 bg-linear-to-r from-violet-400 via-blue-400 to-violet-400 opacity-80" />
  );
}

function SelectedCheckIcon() {
  return (
    <div className="absolute top-1.5 right-1.5 z-10">
      <CheckCircle2
        className="w-4 h-4 text-violet-500 dark:text-violet-400 drop-shadow-sm fill-background dark:fill-card"
        strokeWidth={2.5}
      />
    </div>
  );
}

// ── AvatarCard ────────────────────────────────────────────────────────────────

interface AvatarCardProps {
  avatar: AvatarData;
  isOwned: boolean;
  isSelected: boolean;
  canAfford: boolean;
  isPending: boolean;
  optimisticXp: number;
  onBuy: (id: string, name: string, price: number) => void;
  onSelect: (id: string | null, name: string) => void;
}

export function AvatarCard({
  avatar,
  isOwned,
  isSelected,
  canAfford,
  isPending,
  optimisticXp,
  onBuy,
  onSelect,
}: AvatarCardProps) {
  const cfg = RARITY_CONFIG[avatar.rarity];

  return (
    <div
      className={`
        relative group flex flex-col items-center rounded-2xl border-2 border-b-4 overflow-hidden
        transition-all duration-200 shadow-sm pt-4 pb-3 px-3
        ${CARD_BASE}
        ${
          isSelected
            ? "border-violet-400 dark:border-violet-500 border-b-violet-500 dark:border-b-violet-600 shadow-xl shadow-violet-200/60 dark:shadow-violet-950/60 scale-[1.04] z-10"
            : `${cfg.borderColor} ${cfg.borderBottom} hover:-translate-y-1 hover:shadow-md ${cfg.cardGlow}`
        }
      `}
    >
      {isSelected && <SelectedTopBar />}
      {isSelected && <SelectedCheckIcon />}

      {/* Circular image */}
      <div
        className={`relative w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-linear-to-br ${cfg.circleBg} flex items-center justify-center overflow-hidden border-2 ${
          isSelected ? "border-violet-300 dark:border-violet-600" : cfg.borderColor
        } mb-2 shadow-sm`}
      >
        <img
          src={avatar.imageUrl}
          alt={avatar.name}
          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-110"
          onError={(e) => {
            const t = e.target as HTMLImageElement;
            t.style.display = "none";
            const fb = t.parentElement?.querySelector(".av-fallback") as HTMLElement;
            if (fb) fb.style.display = "flex";
          }}
        />
        <div className={`av-fallback absolute inset-0 hidden items-center justify-center ${cfg.textColor}`}>
          <span className="text-sm font-black">{getInitials(avatar.name)}</span>
        </div>
      </div>

      {/* Name */}
      <p className={`text-[9px] sm:text-[10px] font-extrabold truncate w-full text-center leading-tight mb-1 ${TEXT_PRIMARY}`}>
        {avatar.name.replace(/^(Boy |Girl )/, "")}
      </p>

      {/* XP price badge */}
      {!isOwned && (
        <div className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[8px] font-black mb-1.5 ${cfg.priceBg}`}>
          <Zap className="w-2 h-2 fill-current shrink-0" />
          <span>{avatar.priceXP} XP</span>
        </div>
      )}
      {isOwned && !isSelected && <div className="mb-1.5 h-4.5" />}

      {/* Action button */}
      <div className="w-full mt-auto">
        {isSelected ? (
          <div className="w-full h-6 rounded-lg bg-linear-to-r from-violet-500 to-blue-500 text-white text-[8px] font-black flex items-center justify-center gap-1 shadow-sm">
            <CheckCircle2 className="w-3 h-3" strokeWidth={2.5} /> Wearing
          </div>
        ) : isOwned ? (
          <button
            onClick={() => onSelect(avatar.id, avatar.name)}
            disabled={isPending}
            className={`w-full h-6 rounded-lg border-2 ${BORDER_SUBTLE} ${CARD_BASE} ${TEXT_PRIMARY} hover:border-violet-400 dark:hover:border-violet-500 hover:text-violet-600 dark:hover:text-violet-400 text-[8px] font-black transition-all duration-150 disabled:opacity-50 cursor-pointer`}
          >
            Equip
          </button>
        ) : (
          <TooltipProvider>
            <Tooltip delayDuration={200}>
              <TooltipTrigger asChild>
                <button
                  onClick={() => onBuy(avatar.id, avatar.name, avatar.priceXP)}
                  disabled={isPending || !canAfford}
                  className={`
                    w-full h-6 rounded-lg text-[8px] font-black transition-all duration-150 flex items-center justify-center gap-0.5 cursor-pointer
                    ${
                      canAfford
                        ? `bg-linear-to-r ${cfg.btnGradient} text-white shadow-sm hover:shadow-md hover:-translate-y-0.5`
                        : `${CARD_SURFACE} ${TEXT_MUTED} border border-dashed ${BORDER_SUBTLE} cursor-not-allowed`
                    }
                    ${isPending ? "opacity-60 animate-pulse" : ""}
                  `}
                >
                  {!canAfford ? (
                    <>
                      <LockIcon className="w-2.5 h-2.5 shrink-0" />
                      <span>{avatar.priceXP} XP</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-2.5 h-2.5 shrink-0" />
                      <span>Buy</span>
                    </>
                  )}
                </button>
              </TooltipTrigger>
              {!canAfford && (
                <TooltipContent
                  side="top"
                  className="bg-gray-950 dark:bg-card text-white border border-border px-3 py-2 rounded-xl shadow-xl text-xs font-semibold"
                >
                  <div className="flex items-center gap-1.5">
                    <Zap className="w-3 h-3 fill-blue-400 text-blue-400" />
                    <span>
                      Need{" "}
                      <span className="text-blue-400 font-black">
                        {avatar.priceXP - optimisticXp} more XP
                      </span>
                    </span>
                  </div>
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>
        )}
      </div>
    </div>
  );
}

// ── DefaultCard ───────────────────────────────────────────────────────────────

interface DefaultCardProps {
  isSelected: boolean;
  isPending: boolean;
  userName: string;
  onSelect: (id: null, name: string) => void;
}

export function DefaultCard({ isSelected, isPending, userName, onSelect }: DefaultCardProps) {
  return (
    <div
      className={`
        relative group flex flex-col items-center rounded-2xl border-2 border-b-4 overflow-hidden
        transition-all duration-200 shadow-sm pt-4 pb-3 px-3
        ${CARD_BASE}
        ${
          isSelected
            ? "border-violet-400 dark:border-violet-500 border-b-violet-500 dark:border-b-violet-600 shadow-xl shadow-violet-200/60 dark:shadow-violet-950/60 scale-[1.04] z-10"
            : `${BORDER_SUBTLE} border-b-border hover:-translate-y-1 hover:shadow-md`
        }
      `}
    >
      {isSelected && <SelectedTopBar />}
      {isSelected && <SelectedCheckIcon />}

      <div
        className={`relative w-16 h-16 sm:w-18 sm:h-18 rounded-full ${CARD_SURFACE} flex items-center justify-center border-2 ${BORDER_SUBTLE} mb-2 shadow-sm`}
      >
        <span className={`text-base font-black ${TEXT_MUTED}`}>{getInitials(userName)}</span>
      </div>

      <p className={`text-[9px] sm:text-[10px] font-extrabold text-center mb-1 ${TEXT_PRIMARY}`}>
        Default
      </p>
      <div className="mb-1.5 h-4.5" />

      <div className="w-full mt-auto">
        {isSelected ? (
          <div className="w-full h-6 rounded-lg bg-linear-to-r from-violet-500 to-blue-500 text-white text-[8px] font-black flex items-center justify-center gap-1 shadow-sm">
            <CheckCircle2 className="w-3 h-3" strokeWidth={2.5} /> Wearing
          </div>
        ) : (
          <button
            onClick={() => onSelect(null, "Default")}
            disabled={isPending}
            className={`w-full h-6 rounded-lg border-2 ${BORDER_SUBTLE} ${CARD_BASE} ${TEXT_PRIMARY} hover:border-violet-400 dark:hover:border-violet-500 hover:text-violet-600 dark:hover:text-violet-400 text-[8px] font-black transition-all duration-150 cursor-pointer`}
          >
            Equip
          </button>
        )}
      </div>
    </div>
  );
}
