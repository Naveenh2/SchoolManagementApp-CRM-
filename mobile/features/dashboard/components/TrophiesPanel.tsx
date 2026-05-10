import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useThemeColors } from "@core/hooks/useThemeColors";
import { fontFamily } from "@core/theme/fonts";
import { Ionicons } from "@expo/vector-icons";

type BadgeShape = "circle" | "hexagon" | "polygon";

const BADGE_CONFIG: Record<number, { icon: keyof typeof Ionicons.glyphMap; shape: BadgeShape; color: string }> = {
  1: { icon: "leaf-outline", shape: "circle", color: "#22C55E" },
  2: { icon: "book-outline", shape: "circle", color: "#3B82F6" },
  3: { icon: "compass-outline", shape: "circle", color: "#8B5CF6" },
  4: { icon: "school-outline", shape: "hexagon", color: "#F59E0B" },
  5: { icon: "medal-outline", shape: "hexagon", color: "#EF4444" },
  6: { icon: "star-outline", shape: "hexagon", color: "#EC4899" },
  7: { icon: "trophy-outline", shape: "polygon", color: "#14B8A6" },
  8: { icon: "shield-checkmark-outline", shape: "polygon", color: "#6366F1" },
  9: { icon: "diamond-outline", shape: "polygon", color: "#8B5CF6" },
  10: { icon: "trophy", shape: "polygon", color: "#F59E0B" },
};

const TROPHY_LEVELS = [
  { level: 1, title: "Beginner Explorer", requiredXp: 0 },
  { level: 2, title: "Knowledge Seeker", requiredXp: 200 },
  { level: 3, title: "Smart Learner", requiredXp: 500 },
  { level: 4, title: "Rising Scholar", requiredXp: 1000 },
  { level: 5, title: "Concept Master", requiredXp: 2000 },
  { level: 6, title: "Academic Warrior", requiredXp: 3500 },
  { level: 7, title: "School Topper", requiredXp: 5000 },
  { level: 8, title: "Elite Performer", requiredXp: 8000 },
  { level: 9, title: "Future Achiever", requiredXp: 12000 },
  { level: 10, title: "Legend Scholar", requiredXp: 20000 },
];

interface TrophiesPanelProps {
  currentLevel: number;
  levelTitle: string;
  nextTitle: string | null;
  requiredForNext: number | null;
}

function LevelBadge({
  level,
  state,
  size = 48,
}: {
  level: number;
  state: "locked" | "current" | "completed";
  size?: number;
}) {
  const theme = useThemeColors();
  const config = BADGE_CONFIG[level] ?? BADGE_CONFIG[1];

  const getBackgroundColor = () => {
    if (state === "locked") return theme.tag;
    if (state === "current") return config.color;
    return config.color;
  };

  const getBorderRadius = () => {
    switch (config.shape) {
      case "circle":
        return size / 2;
      case "hexagon":
        return size / 4;
      case "polygon":
        return size / 6;
      default:
        return size / 2;
    }
  };

  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: getBorderRadius(),
          backgroundColor: getBackgroundColor(),
        },
      ]}
    >
      <Ionicons
        name={config.icon}
        size={size * 0.5}
        color={state === "locked" ? theme.textMuted : "#FFFFFF"}
      />
      {state === "locked" && (
        <View style={[styles.lockBadge, { backgroundColor: theme.card }]}>
          <Ionicons name="lock-closed" size={10} color={theme.textMuted} />
        </View>
      )}
    </View>
  );
}

export function TrophiesPanel({
  currentLevel,
  levelTitle,
  nextTitle,
  requiredForNext,
}: TrophiesPanelProps) {
  const theme = useThemeColors();
  const isMaxLevel = currentLevel === 10;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.card,
          borderColor: theme.border,
        },
      ]}
    >
      {/* Top Section: Badge and Title */}
      <View style={styles.topSection}>
        <LevelBadge level={currentLevel} state="current" size={50} />
        <View style={styles.mainInfo}>
          <Text style={[styles.levelLabel, { color: theme.primary }]}>
            Level {currentLevel}
          </Text>
          <Text style={[styles.levelTitle, { color: theme.text }]}>
            {levelTitle}
          </Text>
        </View>
      </View>

      {/* Progress Section */}
      {!isMaxLevel && (
        <View style={styles.nextLevelContainer}>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Next: </Text>
            <Text style={[styles.nextTitle, { color: theme.text }]}>{nextTitle}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Required</Text>
            <Text style={[styles.xpValue, { color: theme.primary }]}>{requiredForNext} XP</Text>
          </View>
        </View>
      )}

      {isMaxLevel && (
        <View style={styles.maxContainer}>
          <Ionicons name="trophy" size={20} color={theme.warning} />
          <Text style={[styles.maxText, { color: theme.textSecondary }]}>
            Top Rank Achieved!
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width:170,
    flex: 1,
    borderRadius: 20,
    padding: 12,
    height: 165,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    justifyContent: 'center', // Center content vertically
  },
  topSection: {
    flexDirection: "column",
    alignItems: "center",
    gap: 4,
    marginBottom: 12,
  },
  badge: {
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  lockBadge: {
    position: "absolute",
    bottom: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    elevation: 2,
  },
  mainInfo: {
    alignItems: 'center',
  },
  levelLabel: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  levelTitle: {
    fontFamily: fontFamily.nunitoExtraBold,
    fontSize: 15,
  },
  nextLevelContainer: {
    gap: 2,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
    fontSize: 10,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 11,
  },
  nextTitle: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 12,
  },
  xpValue: {
    fontFamily: fontFamily.nunitoExtraBold,
    fontSize: 12,
  },
  maxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  maxText: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 13,
  },
});
