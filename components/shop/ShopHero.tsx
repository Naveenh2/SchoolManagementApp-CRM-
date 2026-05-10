"use client";

import { Wallet } from "lucide-react";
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

interface ShopHeroProps {
  selectedAvatar: AvatarData | undefined;
  optimisticXp: number;
  userName: string;
}

export function ShopHero({ selectedAvatar, optimisticXp, userName }: ShopHeroProps) {
  const cfg = selectedAvatar ? RARITY_CONFIG[selectedAvatar.rarity] : null;

  return (
    <div
      className={`
        relative rounded-2xl border-2 border-b-4 overflow-hidden mb-5 p-5 sm:p-6
        ${CARD_BASE} ${BORDER_SUBTLE} border-b-border
        dark:bg-transparent! dark:[background:linear-gradient(to_bottom_right,var(--dark-1),var(--dark-3),var(--dark-1))]
      `}
    >
      {/* dot texture overlay — dark only */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 dark:opacity-10"
        style={{
          backgroundImage:
            "radial-gradient(circle, color-mix(in srgb, var(--foreground) 14%, transparent) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      />

      <div className="relative flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
        {/* Avatar preview */}
        <div className="flex flex-col items-center gap-2 sm:gap-3">
          {/* Avatar circle */}
          <div className="relative shrink-0">
            <div
              className={`
                w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 overflow-hidden flex items-center justify-center
                ${cfg ? `bg-linear-to-br ${cfg.circleBg} ${cfg.borderColor}` : `${CARD_SURFACE} ${BORDER_SUBTLE}`}
                shadow-lg
              `}
            >
              {selectedAvatar ? (
                <img
                  src={selectedAvatar.imageUrl}
                  alt={selectedAvatar.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const t = e.target as HTMLImageElement;
                    t.style.display = "none";
                    const fb = t.parentElement?.querySelector(".hero-fallback") as HTMLElement;
                    if (fb) fb.style.display = "flex";
                  }}
                />
              ) : null}
              <div
                className={`hero-fallback absolute inset-0 ${selectedAvatar ? "hidden" : "flex"} items-center justify-center ${cfg ? cfg.textColor : TEXT_MUTED}`}
              >
                <span className="text-2xl font-black">{getInitials(userName)}</span>
              </div>
            </div>

            {/* Rarity badge icon (small circle at bottom-right) */}
            {cfg && (
              <div
                className={`absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-linear-to-br ${cfg.gradient} flex items-center justify-center shadow-md border-2 border-background`}
              >
                <cfg.icon className="w-3.5 h-3.5 text-white" />
              </div>
            )}
          </div>
        </div>

        {/* Info section */}
        <div className="flex flex-col items-center sm:items-start justify-center gap-1.5 text-center sm:text-left flex-1 min-w-0">
          <p className={`text-[10px] font-black tracking-[0.15em] uppercase ${TEXT_MUTED} dark:text-blue-300/60`}>
            Active Avatar
          </p>

          <h2 className={`text-xl sm:text-2xl font-black leading-tight truncate ${TEXT_PRIMARY} dark:text-white`}>
            {selectedAvatar ? selectedAvatar.name.replace(/^(Boy |Girl )/, "") : "Default"}
          </h2>

          {cfg ? (
            <div
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black ${cfg.badgeBg}`}
            >
              <cfg.icon className="w-3 h-3" />
              {cfg.label}
            </div>
          ) : (
            <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black ${CARD_SURFACE} ${TEXT_MUTED}`}>
              Common
            </div>
          )}

          <p className={`text-xs ${TEXT_MUTED} dark:text-blue-200/40 hidden sm:block`}>
            Visible in leaderboards &amp; classroom rankings
          </p>
        </div>

        {/* XP Balance card */}
        <div className="shrink-0 self-center">
          <div
            className={`
              flex flex-row items-center gap-4 px-5 py-4 rounded-2xl
              border-2 border-b-4 ${BORDER_SUBTLE} border-b-border
              ${CARD_BASE} shadow-sm
            `}
          >
            <Wallet className="w-6 h-6 text-blue-500 dark:text-blue-400 shrink-0" />
            <div className="flex flex-col gap-0.5">
              <p className={`text-[9px] font-black uppercase tracking-[0.14em] ${TEXT_MUTED}`}>XP Balance</p>
              <div className="flex items-baseline gap-1">
                <span className={`text-2xl font-black leading-none tabular-nums ${TEXT_PRIMARY} dark:text-white`}>
                  {optimisticXp.toLocaleString("en-US")}
                </span>
                <span className={`text-[11px] font-black ${TEXT_MUTED} dark:text-blue-400`}>XP</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
