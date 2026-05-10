import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';

interface Props {
  overallProgress: number;
  overallAccuracy: number;
  totalXp: number;
}

export function StatisticsPanel({ overallProgress, overallAccuracy, totalXp }: Props) {
  const theme = useThemeColors();
  const isDark = theme.background === '#0F0F1A';

  return (
    <View>
      {/* Top two cards */}
      <View style={styles.topRow}>
        {/* Progress card - orange */}
        <View style={[styles.halfCard, { backgroundColor: isDark ? '#2A1F15' : '#FFFBF0', borderColor: isDark ? '#D97706' : '#F59E0B' }]}>
          <Text style={styles.orangeIcon}>🏆</Text>
          <Text style={[styles.orangeValue, { color: isDark ? '#FBBF24' : '#F59E0B' }]}>{overallProgress}%</Text>
          <Text style={[styles.cardLabel, { color: theme.textMuted }]}>Overall Progress</Text>
        </View>

        {/* Accuracy card - green */}
        <View style={[styles.halfCard, { backgroundColor: isDark ? '#142A1F' : '#F0FDF4', borderColor: isDark ? '#059669' : '#10B981' }]}>
          <Text style={styles.greenIcon}>🎯</Text>
          <Text style={[styles.greenValue, { color: isDark ? '#34D399' : '#10B981' }]}>{overallAccuracy}%</Text>
          <Text style={[styles.cardLabel, { color: theme.textMuted }]}>Average Accuracy</Text>
        </View>
      </View>

      {/* XP full-width card - blue */}
      <View style={[styles.fullCard, { backgroundColor: isDark ? '#152A3A' : '#EFF6FF', borderColor: isDark ? '#2563EB' : '#3B82F6' }]}>
        <View style={styles.xpRow}>
          <Text style={styles.blueIcon}>⚡</Text>
          <Text style={[styles.blueValue, { color: isDark ? '#60A5FA' : '#3B82F6' }]}>{totalXp} XP</Text>
        </View>
        <Text style={[styles.cardLabel, { color: theme.textMuted }]}>Total XP Earned</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 10,
    gap: 10,
  },
  halfCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 3,
  },
  orangeIcon: { fontSize: 22, marginBottom: 6 },
  greenIcon: { fontSize: 22, marginBottom: 6 },
  orangeValue: {
    fontFamily: fontFamily.nunitoExtraBold,
    fontSize: 26,
    marginBottom: 2,
  },
  greenValue: {
    fontFamily: fontFamily.nunitoExtraBold,
    fontSize: 26,
    marginBottom: 2,
  },
  cardLabel: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 12,
  },
  xpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  blueIcon: { fontSize: 22 },
  blueValue: {
    fontFamily: fontFamily.nunitoExtraBold,
    fontSize: 24,
  },
  fullCard: {
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 3,
  },
});
