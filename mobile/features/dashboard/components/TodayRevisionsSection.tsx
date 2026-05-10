import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RevisionItem } from '@features/dashboard/api/dashboard.api';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';
import type { RootStackParamList } from '@navigation/types';

interface Props {
  items: RevisionItem[];
}

const appreciationMessages = [
  "🎉 Amazing! You've completed all today's revisions!",
  "✨ Fantastic work! No more revisions for today!",
  "🌟 Great job! You're all caught up!",
  "🚀 Awesome! You've conquered today's goals!",
  "💪 Excellent effort! Rest and recharge!",
];

// Simple hash function for random message selection
function getRandomMessageIndex(length: number, seed: number): number {
  return Math.abs((seed * 9301 + 49297) % 233280) % length;
}

export function TodayRevisionsSection({ items }: Props) {
  const theme = useThemeColors();
  const isDark = theme.background === '#0F0F1A';
  const [currentIndex, setCurrentIndex] = useState(0);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  // Compute sorted items and random appreciation index
  const { sortedItems, appreciationIndex } = useMemo(() => {
    const sorted = [...(items || [])].sort((a, b) => a.revisionCount - b.revisionCount);
    const idx = getRandomMessageIndex(appreciationMessages.length, items?.length || 0);
    return { sortedItems: sorted, appreciationIndex: idx };
  }, [items]);

  if (!Array.isArray(items) || sortedItems.length === 0) {
    return (
      <View style={[styles.celebrationCard, { backgroundColor: isDark ? '#2A2515' : '#FFFBEB', borderColor: isDark ? '#D97706' : '#F59E0B' }]}>
        <Text style={styles.celebrationEmoji}>🎉</Text>
        <Text style={[styles.celebrationTitle, { color: isDark ? '#FBBF24' : '#B45309' }]}>{appreciationMessages[appreciationIndex]}</Text>
        <Text style={[styles.celebrationSub, { color: isDark ? '#FCD34D' : '#92400E' }]}>Great job keeping up with your revision schedule!</Text>
      </View>
    );
  }

  const totalItems = sortedItems.length;
  const item = sortedItems[currentIndex];
  const nextRevisionDate = new Date(item.nextRevisionDate).toLocaleDateString('en-IN', {
    year: 'numeric', month: '2-digit', day: '2-digit',
  });

  // Circular navigation
  const goNext = () => setCurrentIndex((i) => (i + 1) % totalItems);
  const goPrev = () => setCurrentIndex((i) => (i - 1 + totalItems) % totalItems);

  // Calculate visible cards for stack effect (show up to 3 cards)
  const getCardOffset = (index: number) => {
    const diff = (index - currentIndex + totalItems) % totalItems;
    return diff > 2 ? null : diff;
  };

  return (
    <View style={styles.stackContainer}>
      {sortedItems.map((rev, index) => {
        const offset = getCardOffset(index);
        if (offset === null) return null;

        const isCurrent = offset === 0;
        const opacity = 1 - offset * 0.15;
        const translateY = offset * 10;
        const scale = 1 - offset * 0.04;
        const zIndex = 10 - offset;

        return (
          <View
            key={rev.id || index}
            style={[
              styles.cardWrapper,
              {
                zIndex,
                opacity,
                transform: [{ translateY }, { scale }],
              },
              !isCurrent && styles.cardBehind,
            ]}
            pointerEvents={isCurrent ? 'auto' : 'none'}
          >
            <View style={[
              styles.revisionCard,
              {
                backgroundColor: isCurrent
                  ? (isDark ? '#2D1818' : '#FEF2F2')
                  : (isDark ? '#1F1F2E' : '#F1F5F9'),
                borderLeftColor: isCurrent ? theme.primary : theme.border,
              }
            ]}>
              {isCurrent && <View style={[styles.cardOverlay, { backgroundColor: theme.primary + '10' }]} />}

              <View style={[styles.cardContent, { opacity: isCurrent ? 1 : 0 }]}>
                <Text style={[styles.label, { color: theme.textMuted }]}>Revise today</Text>
                <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>{rev.title}</Text>
                <Text style={[styles.subject, { color: theme.primary }]}>{rev.subjectName}</Text>

                <View style={styles.metaRow}>
                  <Text style={[styles.meta, { color: theme.textSecondary }]}>
                    Number of Times Revised: {rev.revisionCount}
                  </Text>
                  <Text style={[styles.meta, { color: theme.textSecondary }]}>
                    Last Revised on: {nextRevisionDate}
                  </Text>
                </View>

                <View style={styles.actions}>
                  {totalItems > 1 && (
                    <TouchableOpacity
                      style={[styles.arrowBtn, { borderColor: theme.border, backgroundColor: theme.surface }]}
                      onPress={goPrev}
                    >
                      <Text style={[styles.arrowText, { color: theme.text }]}>‹</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={[styles.reviseBtn, { borderColor: theme.primary, backgroundColor: theme.surface }]}
                    onPress={() => navigation.navigate('MainTab', { tab: 'learn' })}
                  >
                    <Text style={[styles.reviseBtnText, { color: theme.primary }]}>Let&apos;s Revise</Text>
                  </TouchableOpacity>

                  {totalItems > 1 && (
                    <TouchableOpacity
                      style={[styles.arrowBtn, { borderColor: theme.border, backgroundColor: theme.surface }]}
                      onPress={goNext}
                    >
                      <Text style={[styles.arrowText, { color: theme.text }]}>›</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  celebrationCard: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 2,
    padding: 24,
    alignItems: 'center',
  },
  celebrationEmoji: { fontSize: 32, marginBottom: 10 },
  celebrationTitle: {
    fontFamily: fontFamily.nunitoExtraBold,
    fontSize: 17,
    textAlign: 'center',
    marginBottom: 6,
  },
  celebrationSub: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 13,
    textAlign: 'center',
  },
  stackContainer: {
    marginHorizontal: 16,
    height: 220,
    position: 'relative',
  },
  cardWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    width: '100%',
    alignSelf: 'center',
  },
  cardBehind: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  cardOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 14,
  },
  cardContent: {
    flex: 1,
  },
  label: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 11,
    marginBottom: 6,
  },
  revisionCard: {
    borderRadius: 14,
    padding: 14,
    borderLeftWidth: 3,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  subject: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  title: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 14,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    flexWrap: 'wrap',
    gap: 4,
  },
  meta: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 11,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 'auto',
  },
  arrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrowText: {
    fontSize: 20,
    lineHeight: 24,
  },
  reviseBtn: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1.5,
    paddingVertical: 8,
    alignItems: 'center',
  },
  reviseBtnText: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 13,
  },
});
