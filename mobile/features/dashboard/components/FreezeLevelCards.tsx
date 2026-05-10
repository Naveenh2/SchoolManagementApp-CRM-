import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { StreakFreezeDialog } from '@features/dashboard/components/StreakFreezeDialog';

interface Props {
  streakFreeze: number;
  // Streak recovery fields from web FreezesPanel
  missingDays?: number;
  totalXp?: number;
  currentStreak?: number;
  longestStreak?: number;
  pendingMissingDays?: number;
  recoverableStreak?: number;
}

export function FreezeLevelCards({
  streakFreeze,
  missingDays = 0,
  totalXp = 0,
  currentStreak = 0,
  longestStreak = 0,
  pendingMissingDays = 0,
  recoverableStreak = 0,
}: Props) {
  const theme = useThemeColors();
  const [dialogOpen, setDialogOpen] = useState(false);

  // Recovery detection logic (from web FreezesPanel)
  // Priority 1: Persistent data for today from DB columns (populated at login/dashboard visit)
  // Priority 2: Live missing days if they are positive
  // Priority 3: Auto-detect if a streak was just reset today (missingDays is 0 but streak is 1)
  const hasLostStreakToday = (missingDays === 0 || missingDays === 1) && currentStreak === 1 && longestStreak > 1;
  const effectiveMissingDays = pendingMissingDays > 0
    ? pendingMissingDays
    : (missingDays > 0 ? missingDays : (hasLostStreakToday ? 1 : 0));
  const effectivePreviousStreak = recoverableStreak > 0 ? recoverableStreak : currentStreak;

  // Show button when there are effective missing days to recover
  const showButton = effectiveMissingDays > 0;

  return (
    <>
      <View style={styles.row}>
        {/* Freeze card */}
        <View style={[styles.freezeCard, { backgroundColor: theme.card }]}>
          <Text style={styles.freezeIcon}>🧊</Text>
          <Text style={[styles.freezeCount, { color: theme.primary }]}>{streakFreeze}</Text>
          <Text style={[styles.freezeLabel, { color: theme.textMuted }]}>Streak Freezes{'\n'}Remaining</Text>
          {showButton && (
            <TouchableOpacity
              style={[styles.reviewButton, { backgroundColor: theme.primary }]}
              onPress={() => setDialogOpen(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.reviewButtonText}>Review Streak</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Streak Recovery Dialog - Using separate component like web */}
      <StreakFreezeDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        streakFreeze={streakFreeze}
        missingDays={effectiveMissingDays}
        previousStreak={effectivePreviousStreak}
        totalXp={totalXp}
        longestStreak={longestStreak}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    width: '100%',
  },
  freezeCard: {
    width: 150,
    borderRadius: 20,
    flexShrink: 1,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center', // Center content vertically to match TrophiesPanel
    height: 165,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  freezeIcon: { fontSize: 24, marginBottom: 4 },
  freezeCount: {
    fontFamily: fontFamily.nunitoExtraBold,
    fontSize: 24,
    marginBottom: 2,
  },
  freezeLabel: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 12,
    textAlign: 'center',
  },
  reviewButton: {
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  reviewButtonText: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 12,
    color: '#FFFFFF',
  },
});
