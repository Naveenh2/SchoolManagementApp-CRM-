import { Shield, Star, Sparkles, Crown } from "lucide-react";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface AvatarData {
  id: string;
  name: string;
  imageUrl: string;
  priceXP: number;
  rarity: "COMMON" | "RARE" | "EPIC" | "LEGENDARY";
}

export type RarityKey = keyof typeof RARITY_CONFIG;

// ── Helpers ───────────────────────────────────────────────────────────────────

export const getInitials = (name: string) =>
  name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

export const getGender = (url: string): "boy" | "girl" | "other" => {
  if (url.toLowerCase().includes("/boy/")) return "boy";
  if (url.toLowerCase().includes("/girl/")) return "girl";
  return "other";
};

// ── Rarity config ─────────────────────────────────────────────────────────────

export const RARITY_CONFIG = {
  COMMON: {
    label: "Common",
    icon: Shield,
    gradient: "from-slate-400 to-slate-500",
    borderColor: "border-slate-200 dark:border-slate-700/80",
    borderBottom: "border-b-slate-300 dark:border-b-slate-600",
    circleBg: "from-slate-100 to-slate-200 dark:from-slate-800/60 dark:to-slate-700/40",
    badgeBg:
      "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-600",
    priceBg: "bg-slate-100/80 text-slate-500 dark:bg-slate-800/50 dark:text-slate-400",
    textColor: "text-slate-600 dark:text-slate-300",
    btnGradient: "from-slate-500 to-slate-600",
    tabActiveGrad: "from-slate-500 to-slate-700",
    inactiveTab: "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400",
    inactiveCount: "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400",
    cardGlow: "hover:shadow-slate-200/60 dark:hover:shadow-slate-800/60",
  },
  RARE: {
    label: "Rare",
    icon: Star,
    gradient: "from-blue-500 to-indigo-600",
    borderColor: "border-blue-100 dark:border-blue-900/80",
    borderBottom: "border-b-blue-300 dark:border-b-blue-700",
    circleBg: "from-blue-100 to-indigo-100 dark:from-blue-900/50 dark:to-indigo-900/30",
    badgeBg:
      "bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-700",
    priceBg: "bg-blue-50/80 text-blue-500 dark:bg-blue-900/30 dark:text-blue-400",
    textColor: "text-blue-600 dark:text-blue-300",
    btnGradient: "from-blue-500 to-indigo-600",
    tabActiveGrad: "from-blue-500 to-indigo-600",
    inactiveTab: "border-blue-100 dark:border-blue-900 text-blue-500 dark:text-blue-400",
    inactiveCount: "bg-blue-50 dark:bg-blue-900/40 text-blue-500 dark:text-blue-400",
    cardGlow: "hover:shadow-blue-200/60 dark:hover:shadow-blue-900/60",
  },
  EPIC: {
    label: "Epic",
    icon: Sparkles,
    gradient: "from-purple-500 to-fuchsia-600",
    borderColor: "border-purple-100 dark:border-purple-900/80",
    borderBottom: "border-b-purple-300 dark:border-b-purple-700",
    circleBg: "from-purple-100 to-fuchsia-100 dark:from-purple-900/50 dark:to-fuchsia-900/30",
    badgeBg:
      "bg-purple-50 text-purple-600 border-purple-200 dark:bg-purple-900/40 dark:text-purple-300 dark:border-purple-700",
    priceBg: "bg-purple-50/80 text-purple-500 dark:bg-purple-900/30 dark:text-purple-400",
    textColor: "text-purple-600 dark:text-purple-300",
    btnGradient: "from-purple-500 to-fuchsia-600",
    tabActiveGrad: "from-purple-500 to-fuchsia-600",
    inactiveTab: "border-purple-100 dark:border-purple-900 text-purple-500 dark:text-purple-400",
    inactiveCount: "bg-purple-50 dark:bg-purple-900/40 text-purple-500 dark:text-purple-400",
    cardGlow: "hover:shadow-purple-200/60 dark:hover:shadow-purple-900/60",
  },
  LEGENDARY: {
    label: "Legendary",
    icon: Crown,
    gradient: "from-amber-400 to-orange-500",
    borderColor: "border-amber-100 dark:border-amber-900/80",
    borderBottom: "border-b-amber-300 dark:border-b-amber-700",
    circleBg: "from-amber-100 to-orange-100 dark:from-amber-900/50 dark:to-orange-900/30",
    badgeBg:
      "bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-700",
    priceBg: "bg-amber-50/80 text-amber-500 dark:bg-amber-900/30 dark:text-amber-400",
    textColor: "text-amber-600 dark:text-amber-300",
    btnGradient: "from-amber-400 to-orange-500",
    tabActiveGrad: "from-amber-400 to-orange-500",
    inactiveTab: "border-amber-100 dark:border-amber-900 text-amber-500 dark:text-amber-400",
    inactiveCount: "bg-amber-50 dark:bg-amber-900/40 text-amber-500 dark:text-amber-400",
    cardGlow: "hover:shadow-amber-200/60 dark:hover:shadow-amber-900/60",
  },
} as const;

// ── Streak Freeze Constants ───────────────────────────────────────────────────

export const MAX_STREAK_FREEZES = 5;
export const STREAK_FREEZE_PRICE_XP = 100;

// ── Streak Freeze config ──────────────────────────────────────────────────────

export const STREAK_FREEZE_CONFIG = {
  label: "Streak Freeze",
  gradient: "from-blue-500 to-cyan-500",
  borderColor: "border-blue-200 dark:border-blue-800/80",
  borderBottom: "border-b-blue-400 dark:border-b-blue-700",
  circleBg: "from-blue-100 to-cyan-100 dark:from-blue-900/50 dark:to-cyan-900/40",
  badgeBg: "bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-700",
  priceBg: "bg-blue-50/80 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
  textColor: "text-blue-600 dark:text-blue-300",
  btnGradient: "from-blue-500 to-cyan-500",
  cardGlow: "hover:shadow-blue-200/60 dark:hover:shadow-blue-900/60",
  iconColor: "text-blue-500 dark:text-blue-400",
} as const;

// ── Design tokens ─────────────────────────────────────────────────────────────

export const CARD_BASE = "bg-card";
export const CARD_SURFACE = "bg-muted";
export const BORDER_SUBTLE = "border-border";
export const TEXT_PRIMARY = "text-gray-900 dark:text-gray-100";
export const TEXT_MUTED = "text-gray-400 dark:text-gray-500";
