import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { StreakFreezeDialog } from '@features/dashboard/components/StreakFreezeDialog';

interface Props {
  streak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  streakFreeze: number;
  missingDays?: number;
  pendingMissingDays?: number;
  recoverableStreak?: number;
  totalXp?: number;
}

type DayStatus = 'completed' | 'missed' | 'upcoming';

interface Day {
  label: string;
  status: DayStatus;
}

export function StreakPanel({ 
  streak, 
  longestStreak, 
  lastActiveDate,
  streakFreeze,
  missingDays = 0,
  pendingMissingDays = 0,
  recoverableStreak = 0,
  totalXp = 0,
}: Props) {
  const theme = useThemeColors();
  const [dialogOpen, setDialogOpen] = useState(false);

  // Recovery detection logic (same as FreezeLevelCards)
  const hasLostStreakToday = (missingDays === 0 || missingDays === 1) && streak === 1 && longestStreak > 1;
  const effectiveMissingDays = pendingMissingDays > 0
    ? pendingMissingDays
    : (missingDays > 0 ? missingDays : (hasLostStreakToday ? 1 : 0));
  const effectivePreviousStreak = recoverableStreak > 0 ? recoverableStreak : streak;

  const showButton = effectiveMissingDays > 0;

  const toGMTDateOnly = (date: Date): Date => {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  };

  const calculateMissingDays = (lastActiveDateObj: Date | null, todayTimestamp: Date): number => {
    if (!lastActiveDateObj) return 0;
    const today = toGMTDateOnly(todayTimestamp);
    const last = toGMTDateOnly(lastActiveDateObj);
    const diffDays = Math.round((today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays - 1);
  };

  const generateDays = (): Day[] => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const days: Day[] = [];
    const dayLabels = ['M', 'T', 'W', 'Th', 'F', 'Sa', 'Su'];

    let lastActiveDateObj: Date | null = null;
    if (lastActiveDate) {
      lastActiveDateObj = new Date(lastActiveDate);
      lastActiveDateObj.setHours(0, 0, 0, 0);
    }

    const missingDays = calculateMissingDays(lastActiveDateObj, today);

    let streakEndDate: Date | null = null;
    if (lastActiveDateObj) {
      if (missingDays === 0) {
        streakEndDate = new Date(today);
      } else {
        streakEndDate = new Date(lastActiveDateObj);
      }
    }

    const streakStartDate = streakEndDate
      ? new Date(streakEndDate.getTime() - (streak - 1) * 24 * 60 * 60 * 1000)
      : null;

    for (let i = 6; i >= 0; i--) {
      const currentDate = new Date(today);
      currentDate.setDate(today.getDate() - i);

      let status: DayStatus = 'upcoming';

      if (currentDate > today) {
        status = 'upcoming';
      } else if (streakStartDate && streakEndDate) {
        if (currentDate >= streakStartDate && currentDate <= streakEndDate) {
          status = 'completed';
        } else {
          status = 'missed';
        }
      } else if (currentDate < today) {
        status = 'missed';
      }

      days.push({
        label: dayLabels[currentDate.getDay() === 0 ? 6 : currentDate.getDay() - 1],
        status,
      });
    }

    return days;
  };

  const days = generateDays();
  return (
    <>
      <View style={[styles.card, { backgroundColor: theme.card, shadowColor: theme.shadow }]}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <View style={styles.streakRow}>
              <Text style={styles.fireEmoji}>🔥</Text>
              <Text style={[styles.streakLabel, { color: theme.textSecondary }]}>Current streak: </Text>
              <Text style={[styles.streakValue, { color: theme.text }]}>{streak}</Text>
            </View>
            <Text style={[styles.maxStreak, { color: theme.textMuted }]}>Max streak: {longestStreak}</Text>
          </View>
          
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

        {/* Week days */}
        <View style={styles.weekRow}>
          {days.map((day, i) => (
            <View
              key={i}
              style={[
                styles.dayCircle,
                { borderColor: theme.border },
                day.status === 'completed' && { backgroundColor: theme.primary, borderColor: theme.primary },
                day.status === 'missed' && { borderColor: theme.border, borderWidth: 1.5, borderStyle: 'dashed' },
                day.status === 'upcoming' && { borderColor: theme.primary, borderWidth: 1.5 },
              ]}
            >
              <Text
                style={[
                  styles.dayLabel,
                  { color: theme.textMuted },
                  day.status === 'completed' && { color: '#FFFFFF' },
                  day.status === 'missed' && { color: theme.textMuted + '80' },
                  day.status === 'upcoming' && { color: theme.primary },
                ]}
              >
                {day.label}
              </Text>
            </View>
          ))}
        </View>
      </View>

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
  card: {
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  headerRow: { 
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14 
  },
  reviewButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  reviewButtonText: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 12,
    color: '#FFFFFF',
  },
  streakRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  fireEmoji: { fontSize: 20, marginRight: 6 },
  streakLabel: { fontFamily: fontFamily.nunitoRegular, fontSize: 15 },
  streakValue: { fontFamily: fontFamily.nunitoBold, fontSize: 15 },
  maxStreak: { fontFamily: fontFamily.nunitoRegular, fontSize: 14, marginLeft: 2 },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dayCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayLabel: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 12,
  },
});
