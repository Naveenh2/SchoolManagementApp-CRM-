import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { fontFamily } from '@core/theme/fonts';
import type { UnderperformingStudent } from '../types/dashboard.types';

export function UnderperformingStudents({ students }: { students: UnderperformingStudent[] }) {
  const themeColors = useThemeColors();

  return (
    <View style={[styles.card, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
      <Text style={[styles.heading, { color: '#EF4444' }]}>Underperforming Students 🚨</Text>
      {students.length === 0 ? (
        <Text style={[styles.empty, { color: themeColors.textSecondary }]}>No student data available.</Text>
      ) : (
        students.map((student, index) => (
          <View key={`${student.id}-${index}`} style={styles.row}>
            <View style={[styles.rank, { backgroundColor: '#EF444415' }]}>
              <Text style={[styles.rankText, { color: '#EF4444' }]}>{index + 1}</Text>
            </View>
            <View style={[styles.avatar, { backgroundColor: '#EF444415' }]}>
              <Text style={[styles.avatarText, { color: '#EF4444' }]}>
                {student.name.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.info}>
              <Text style={[styles.name, { color: themeColors.text }]} numberOfLines={1}>
                {student.name}
              </Text>
              {student.subjectName && (
                <Text style={[styles.sub, { color: themeColors.textSecondary }]} numberOfLines={1}>
                  {student.className} · {student.subjectName}
                </Text>
              )}
            </View>
            <View style={[styles.badge, { backgroundColor: '#EF444415' }]}>
              <Text style={[styles.badgeText, { color: '#EF4444' }]}>{student.totalXp} XP</Text>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rank: {
    width: 24,
    height: 24,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontSize: 12,
    fontFamily: fontFamily.nunitoBold,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 13,
    fontFamily: fontFamily.nunitoBold,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 14,
    fontFamily: fontFamily.nunitoSemiBold,
  },
  sub: {
    fontSize: 11,
    fontFamily: fontFamily.nunitoRegular,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 12,
    fontFamily: fontFamily.nunitoSemiBold,
  },
});
