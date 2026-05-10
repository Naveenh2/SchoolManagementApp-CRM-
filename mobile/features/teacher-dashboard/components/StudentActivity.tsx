import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { fontFamily } from '@core/theme/fonts';
import type { RecentActivity } from '../types/dashboard.types';

function getRelativeTime(dateString: string): string {
  const diffInSeconds = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
  if (diffInSeconds < 60) return 'Just now';
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays}d ago`;
}

export function StudentActivity({ activities }: { activities: RecentActivity[] }) {
  const themeColors = useThemeColors();

  return (
    <View style={[styles.card, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
      <Text style={[styles.heading, { color: themeColors.text }]}>Student Activity Feed</Text>
      {activities.length === 0 ? (
        <Text style={[styles.empty, { color: themeColors.textSecondary }]}>No recent activity found.</Text>
      ) : (
        activities.map((activity) => (
          <View key={activity.id} style={styles.row}>
            <View style={[styles.avatar, { backgroundColor: themeColors.surface }]}>
              <Text style={[styles.avatarText, { color: themeColors.textSecondary }]}>
                {activity.studentName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.info}>
              <Text style={[styles.activityText, { color: themeColors.text }]} numberOfLines={2}>
                <Text style={styles.bold}>{activity.studentName}</Text>
                {' '}{activity.action}{' '}
                <Text style={[styles.target, { color: themeColors.primary ?? '#7C3AED' }]}>
                  {activity.target}
                </Text>
              </Text>
              {activity.timestamp && (
                <Text style={[styles.time, { color: themeColors.textSecondary }]}>
                  {getRelativeTime(activity.timestamp)}
                </Text>
              )}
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
    alignItems: 'flex-start',
    gap: 10,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: {
    fontSize: 14,
    fontFamily: fontFamily.nunitoBold,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  activityText: {
    fontSize: 13,
    fontFamily: fontFamily.nunitoRegular,
    lineHeight: 18,
  },
  bold: {
    fontFamily: fontFamily.nunitoSemiBold,
  },
  target: {
    fontFamily: fontFamily.nunitoSemiBold,
  },
  time: {
    fontSize: 11,
    fontFamily: fontFamily.nunitoRegular,
  },
});
