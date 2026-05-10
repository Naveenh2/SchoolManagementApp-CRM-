import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BacklogItem } from '@features/dashboard/api/dashboard.api';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';
import type { RootStackParamList } from '@navigation/types';

interface Props {
  items: BacklogItem[];
}

const appreciationMessages = [
  "🎉 Amazing! You've cleared all your backlogs!",
  "✨ Outstanding! You're all caught up!",
  "🌟 Fantastic! No pending backlogs!",
  "🚀 Excellent! You've cleared your backlog!",
  "💪 Great effort! Keep it up!",
];

// Simple hash function for random message selection
function getRandomMessageIndex(length: number, seed: number): number {
  return Math.abs((seed * 9301 + 49297) % 233280) % length;
}

export function BacklogSection({ items }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const theme = useThemeColors();
  const isDark = theme.background === '#0F0F1A';
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  // Compute sorted items and random appreciation index
  const { sortedItems, appreciationIndex } = useMemo(() => {
    const sorted = [...(items || [])].sort((a, b) => a.revisionCount - b.revisionCount);
    const idx = getRandomMessageIndex(appreciationMessages.length, items?.length || 0);
    return { sortedItems: sorted, appreciationIndex: idx };
  }, [items]);

  if (!Array.isArray(items) || sortedItems.length === 0) {
    return (
      <View style={[styles.emptyCard, { backgroundColor: isDark ? '#1A2F23' : '#F0FDF4', borderColor: theme.success }]}>
        <Text style={[styles.emptyTitle, { color: theme.success }]}>{appreciationMessages[appreciationIndex]}</Text>
        <Text style={[styles.emptySubtext, { color: theme.success + '80' }]}>Keep maintaining your revision schedule!</Text>
      </View>
    );
  }

  const totalItems = sortedItems.length;
  const item = sortedItems[currentIndex];
  const dueDate = new Date(item.dueDate).toLocaleDateString('en-IN', {
    year: 'numeric', month: '2-digit', day: '2-digit',
  });

  // Circular navigation like web version
  const goNext = () => setCurrentIndex((i) => (i + 1) % totalItems);
  const goPrev = () => setCurrentIndex((i) => (i - 1 + totalItems) % totalItems);

  // Calculate visible cards for stack effect (show up to 3 cards)
  const getCardOffset = (index: number) => {
    const diff = (index - currentIndex + totalItems) % totalItems;
    return diff > 2 ? null : diff; // Only show 3 cards max
  };

  return (
    <View style={styles.stackContainer}>
      {sortedItems.map((rev, index) => {
        const offset = getCardOffset(index);
        if (offset === null) return null;

        const isCurrent = offset === 0;
        const opacity = 1 - offset * 0.15;
        const translateY = offset * 8;
        const scale = 1 - offset * 0.03;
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
              styles.card,
              {
                backgroundColor: isCurrent
                  ? (isDark ? '#2D1818' : '#FEF2F2')
                  : (isDark ? '#1F1F2E' : '#F1F5F9'),
                borderColor: isCurrent ? theme.error : theme.border,
              }
            ]}>
              {isCurrent && <View style={[styles.cardOverlay, { backgroundColor: theme.error + '10' }]} />}

              <View style={[styles.cardContent, { opacity: isCurrent ? 1 : 0 }]}>
                <Text style={[styles.dueDate, { color: theme.error }]}>Due on {dueDate}</Text>
                <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>{rev.title}</Text>
                <Text style={[styles.subject, { color: theme.textMuted }]}>{rev.subjectName}</Text>

                <View style={styles.metaRow}>
                  <Text style={[styles.meta, { color: theme.textSecondary }]}>
                    Number of Times Revised: {rev.revisionCount}
                  </Text>
                  <Text style={[styles.overdue, { color: theme.error }]}>Over Due: {dueDate}</Text>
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
                    style={[styles.clearBtn, { borderColor: theme.error, backgroundColor: theme.surface }]}
                    onPress={() => navigation.navigate('MainTab', { tab: 'learn' })}
                  >
                    <Text style={[styles.clearText, { color: theme.error }]}>Clear Backlog</Text>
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
  emptyCard: {
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  card: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 16,
  },
  dueDate: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 12,
    marginBottom: 6,
  },
  title: {
    fontFamily: fontFamily.nunitoExtraBold,
    fontSize: 20,
    marginBottom: 4,
  },
  subject: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 12,
    marginBottom: 10,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  meta: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 12,
  },
  overdue: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  arrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrowBtnDisabled: { opacity: 0.4 },
  arrowText: {
    fontSize: 20,
    lineHeight: 24,
  },
  clearBtn: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1.5,
    paddingVertical: 8,
    alignItems: 'center',
  },
  clearText: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 14,
  },
  emptyTitle: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtext: {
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
    borderRadius: 16,
  },
  cardContent: {
    flex: 1,
  },
});
