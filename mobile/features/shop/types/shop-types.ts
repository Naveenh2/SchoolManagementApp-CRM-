import { MaterialCommunityIcons } from '@expo/vector-icons';

export type Rarity = "COMMON" | "RARE" | "EPIC" | "LEGENDARY";

export interface AvatarData {
  id: string;
  name: string;
  imageUrl: string;
  priceXP: number;
  rarity: Rarity;
}

export interface UserAvatarSelection {
  avatar_id: string | null;
  name: string;
  imageUrl?: string;
}

export const RARITY_CONFIG = {
  COMMON: {
    label: "Common",
    icon: "shield-outline" as keyof typeof MaterialCommunityIcons.glyphMap,
    gradient: ["#94A3B8", "#475569"] as [string, string],
    cardBorder: "#E2E8F0",
    bg: ["#F8FAFC", "#F1F5F9"] as [string, string],
    badgeBg: "#F1F5F9",
    badgeText: "#334155",
    aura: ["rgba(203, 213, 225, 0.3)", "rgba(100, 116, 139, 0.1)"] as [string, string],
    textColor: "#334155",
    heading: "#334155",
  },
  RARE: {
    label: "Rare",
    icon: "star-outline" as keyof typeof MaterialCommunityIcons.glyphMap,
    gradient: ["#3B82F6", "#4F46E5"] as [string, string],
    cardBorder: "#DBEAFE",
    bg: ["#EFF6FF", "#EEF2FF"] as [string, string],
    badgeBg: "#DBEAFE",
    badgeText: "#1E40AF",
    aura: ["rgba(147, 197, 253, 0.3)", "rgba(99, 102, 241, 0.1)"] as [string, string],
    textColor: "#1E40AF",
    heading: "#1E40AF",
  },
  EPIC: {
    label: "Epic",
    icon: "auto-fix" as keyof typeof MaterialCommunityIcons.glyphMap,
    gradient: ["#A855F7", "#D946EF"] as [string, string],
    cardBorder: "#F3E8FF",
    bg: ["#FAF5FF", "#FDF4FF"] as [string, string],
    badgeBg: "#F3E8FF",
    badgeText: "#7E22CE",
    aura: ["rgba(216, 180, 254, 0.3)", "rgba(217, 70, 239, 0.1)"] as [string, string],
    textColor: "#7E22CE",
    heading: "#7E22CE",
  },
  LEGENDARY: {
    label: "Legendary",
    icon: "crown-outline" as keyof typeof MaterialCommunityIcons.glyphMap,
    gradient: ["#FBBF24", "#EA580C"] as [string, string],
    cardBorder: "#FEF3C7",
    bg: ["#FFFBEB", "#FFF7ED"] as [string, string],
    badgeBg: "#FEF3C7",
    badgeText: "#B45309",
    aura: ["rgba(252, 211, 77, 0.4)", "rgba(249, 115, 22, 0.1)"] as [string, string],
    textColor: "#B45309",
    heading: "#B45309",
  },
} as const;