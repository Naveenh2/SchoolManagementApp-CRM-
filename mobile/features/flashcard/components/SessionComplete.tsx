import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { SafeAreaView } from 'react-native-safe-area-context';

interface SessionCompleteProps {
  xpEarned: number;
  totalCards: number;
  accuracy: number;
  onFinish: () => void;
  onRestart: () => void;
}

export function SessionComplete({
  xpEarned,
  totalCards,
  accuracy,
  onFinish,
  onRestart,
}: SessionCompleteProps) {
  const themeColors = useThemeColors();
  const isDark = themeColors.isDark;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: themeColors.background }]}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>🎉</Text>
        </View>

        <Text style={[styles.title, { color: themeColors.text }]}>Session Complete!</Text>
        <Text style={[styles.subtitle, { color: themeColors.textSecondary }]}>
          Great job! You&apos;ve completed your review session.
        </Text>

        <View style={styles.statsContainer}>
          <View style={[styles.statBox, { backgroundColor: isDark ? '#2D1B4D' : '#EDE9FE' }]}>
            <Text style={styles.statEmoji}>✨</Text>
            <Text style={[styles.statValue, { color: '#7C3AED' }]}>{xpEarned}</Text>
            <Text style={[styles.statLabel, { color: '#7C3AED' }]}>XP Earned</Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: isDark ? '#064E3B' : '#D1FAE5' }]}>
            <Text style={styles.statEmoji}>🎯</Text>
            <Text style={[styles.statValue, { color: '#059669' }]}>{accuracy}%</Text>
            <Text style={[styles.statLabel, { color: '#059669' }]}>Accuracy</Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: isDark ? '#1E3A8A' : '#DBEAFE' }]}>
            <Text style={styles.statEmoji}>🎴</Text>
            <Text style={[styles.statValue, { color: '#2563EB' }]}>{totalCards}</Text>
            <Text style={[styles.statLabel, { color: '#2563EB' }]}>Cards</Text>
          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.primaryButton, { backgroundColor: '#7C3AED' }]}
            onPress={onFinish}
          >
            <Text style={styles.primaryButtonText}>Finish Session</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryButton} onPress={onRestart}>
            <Text style={[styles.secondaryButtonText, { color: themeColors.textSecondary }]}>
              Review Again
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
  },
  content: {
    padding: 24,
    alignItems: 'center',
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  icon: {
    fontSize: 48,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    fontFamily: fontFamily.nunitoBold,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    fontFamily: fontFamily.nunitoRegular,
    textAlign: 'center',
    marginBottom: 40,
    paddingHorizontal: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 48,
  },
  statBox: {
    flex: 1,
    padding: 16,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statEmoji: {
    fontSize: 20,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    fontFamily: fontFamily.nunitoBold,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: fontFamily.nunitoSemiBold,
    fontWeight: '600',
  },
  actions: {
    width: '100%',
    gap: 16,
  },
  primaryButton: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    fontFamily: fontFamily.nunitoBold,
  },
  secondaryButton: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: fontFamily.nunitoSemiBold,
  },
});
