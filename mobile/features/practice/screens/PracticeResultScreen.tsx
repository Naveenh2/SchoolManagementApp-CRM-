import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { RootStackParamList } from '@navigation/types';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';

type PracticeResultRoute = RouteProp<RootStackParamList, 'PracticeResult'>;
type PracticeResultNav = NativeStackNavigationProp<RootStackParamList, 'PracticeResult'>;

export default function PracticeResultScreen() {
  const route = useRoute<PracticeResultRoute>();
  const navigation = useNavigation<PracticeResultNav>();
  const themeColors = useThemeColors();
  const styles = createStyles(themeColors);
  const {
    total,
    correct,
    incorrect,
    percent,
    reviewItems,
  } = route.params ?? {};

  if (
    typeof total !== 'number' ||
    typeof correct !== 'number' ||
    typeof incorrect !== 'number' ||
    total < 0 ||
    correct < 0 ||
    incorrect < 0
  ) {
    return null; // or show fallback UI
  }
  const passed = percent >= 50;
  const showWrongAnswerHint = passed && incorrect > 0;
  const hasReviewItems = Array.isArray(reviewItems) && reviewItems.length > 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.card}>
        <MaterialCommunityIcons name="trophy-outline" size={36} color="#4F74F9" />
        <Text style={styles.title}>Quiz Completed</Text>
        <View style={styles.subtitleRow}>
          <MaterialIcons name="check-circle" size={16} color="#16A34A" />
          <Text style={styles.subtitle}>Results saved successfully</Text>
        </View>

        <View style={styles.percentWrap}>
          <Text style={styles.percentText}>{percent}%</Text>
        </View>
        {passed ? (
          <>
            <Text style={styles.passText}>
              Topic Passed! You&apos;ve unlocked XP and revision scheduling.
            </Text>
            {showWrongAnswerHint ? (
              <Text style={styles.wrongHintText}>
                You still missed {incorrect} question{incorrect === 1 ? '' : 's'}. Tap Review to go
                through them and improve.
              </Text>
            ) : null}
          </>
        ) : (
          <Text style={styles.keepPracticingText}>
            Keep practicing! Score at least 50% to unlock the topic revision schedule.
          </Text>
        )}

        <View style={styles.statsRow}>
          <View style={[styles.statBox, styles.correctBox]}>
            <MaterialIcons name="check-circle-outline" size={20} color="#16A34A" />
            <Text style={styles.correctCount}>{correct}</Text>
            <Text style={styles.statLabel}>Correct</Text>
          </View>
          <View style={[styles.statBox, styles.incorrectBox]}>
            <MaterialIcons name="cancel" size={20} color="#DC2626" />
            <Text style={styles.incorrectCount}>{incorrect}</Text>
            <Text style={styles.statLabel}>Incorrect</Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          <Pressable
            style={[styles.actionBtn, styles.backBtn, !hasReviewItems && styles.backBtnStretch]}
            onPress={() => navigation.navigate('MainTab', { tab: 'practice' })}
          >
            <MaterialIcons name="replay" size={18} color="#fff" />
            <Text style={styles.backBtnText}>Back to Setup</Text>
          </Pressable>
          {hasReviewItems ? (
            <Pressable
              style={[styles.actionBtn, styles.reviewBtn]}
              onPress={() => navigation.navigate('PracticeReview', { reviewItems })}
            >
              <Text style={styles.reviewBtnText}>Review</Text>
            </Pressable>
          ) : null}
        </View>

        <Text style={styles.footerMeta}>{total} question{total === 1 ? '' : 's'} attempted</Text>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (themeColors: ReturnType<typeof useThemeColors>) =>
  StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: themeColors.background,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: themeColors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: themeColors.border,
    padding: 20,
    alignItems: 'center',
  },
  title: {
    marginTop: 8,
    fontFamily: fontFamily.nunitoExtraBold,
    fontSize: 30,
    color: themeColors.text,
  },
  subtitle: {
    fontFamily: fontFamily.nunitoSemiBold,
    color: themeColors.textSecondary,
    fontSize: 14,
  },
  subtitleRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  percentWrap: {
    marginTop: 14,
    backgroundColor: '#EEF2FF',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 20,
  },
  percentText: {
    fontFamily: fontFamily.nunitoExtraBold,
    fontSize: 48,
    color: '#4F74F9',
  },
  passText: {
    marginTop: 8,
    fontFamily: fontFamily.nunitoSemiBold,
    color: '#16A34A',
    textAlign: 'center',
    fontSize: 15,
  },
  wrongHintText: {
    marginTop: 10,
    fontFamily: fontFamily.nunitoSemiBold,
    color: '#D97706',
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
    paddingHorizontal: 4,
  },
  keepPracticingText: {
    marginTop: 8,
    fontFamily: fontFamily.nunitoSemiBold,
    color: '#D97706',
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
    paddingHorizontal: 4,
  },
  statsRow: {
    marginTop: 16,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  statBox: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: 'center',
  },
  correctBox: {
    borderColor: '#86EFAC',
    backgroundColor: '#F0FDF4',
  },
  incorrectBox: {
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
  },
  correctCount: {
    marginTop: 4,
    fontFamily: fontFamily.nunitoExtraBold,
    fontSize: 30,
    color: '#16A34A',
  },
  incorrectCount: {
    marginTop: 4,
    fontFamily: fontFamily.nunitoExtraBold,
    fontSize: 30,
    color: '#DC2626',
  },
  statLabel: {
    marginTop: 2,
    fontFamily: fontFamily.nunitoSemiBold,
    color: themeColors.text,
    fontSize: 14,
  },
  actionRow: {
    marginTop: 16,
    width: '100%',
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
    flexDirection: 'row',
    gap: 6,
  },
  backBtn: {
    backgroundColor: '#3B5BDB',
  },
  backBtnStretch: {
    flex: 1,
  },
  backBtnText: {
    color: '#fff',
    fontFamily: fontFamily.nunitoBold,
    fontSize: 15,
  },
  reviewBtn: {
    backgroundColor: themeColors.input,
    borderWidth: 1,
    borderColor: themeColors.border,
  },
  reviewBtnText: {
    color: themeColors.text,
    fontFamily: fontFamily.nunitoBold,
    fontSize: 15,
  },
  footerMeta: {
    marginTop: 12,
    fontFamily: fontFamily.nunitoSemiBold,
    color: themeColors.textMuted,
    fontSize: 12,
  },
});
