import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { fontFamily } from '@core/theme/fonts';
import type { WeakTopic } from '../types/dashboard.types';

export function WeakTopics({ topics }: { topics: WeakTopic[] }) {
  const themeColors = useThemeColors();

  return (
    <View style={[styles.card, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
      <Text style={[styles.heading, { color: '#EF4444' }]}>Needs Attention (Weak Topics) ⚠️</Text>
      {topics.length === 0 ? (
        <Text style={[styles.empty, { color: themeColors.textSecondary }]}>All topics look good!</Text>
      ) : (
        topics.map((topic) => (
          <View key={topic.id} style={styles.row}>
            <View style={styles.topRow}>
              <View style={styles.info}>
                <Text style={[styles.title, { color: themeColors.text }]} numberOfLines={1}>
                  {topic.title}
                </Text>
                <Text style={[styles.sub, { color: themeColors.textSecondary }]} numberOfLines={1}>
                  {topic.className} - {topic.subjectName}
                </Text>
              </View>
              <Text style={[styles.accuracy, { color: '#EF4444' }]}>{topic.accuracy}%</Text>
            </View>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${topic.accuracy}%`, backgroundColor: '#EF4444' },
                ]}
              />
            </View>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  heading: {
    fontSize: 16,
    fontFamily: fontFamily.nunitoBold,
    marginBottom: 4,
  },
  empty: {
    fontSize: 13,
    fontFamily: fontFamily.nunitoRegular,
    textAlign: 'center',
    paddingVertical: 16,
  },
  row: {
    gap: 6,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 14,
    fontFamily: fontFamily.nunitoSemiBold,
  },
  sub: {
    fontSize: 11,
    fontFamily: fontFamily.nunitoRegular,
  },
  accuracy: {
    fontSize: 14,
    fontFamily: fontFamily.nunitoBold,
    flexShrink: 0,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#EF444420',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
});
