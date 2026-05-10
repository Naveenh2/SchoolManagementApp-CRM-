import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { fontFamily } from '@core/theme/fonts';

interface StatsCardsProps {
  totalEnrolledStudents: number;
  totalClasses: number;
  totalSubjects: number;
  averageAccuracy: number;
  activeStudentsToday: number;
}

interface StatItem {
  title: string;
  value: string | number;
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  color: string;
}

export function StatsCards({
  totalEnrolledStudents,
  totalClasses,
  totalSubjects,
  averageAccuracy,
  activeStudentsToday,
}: StatsCardsProps) {
  const themeColors = useThemeColors();

  const stats: StatItem[] = [
    { title: 'Total Students', value: totalEnrolledStudents, icon: 'people', color: '#7C3AED' },
    { title: 'My Classes', value: totalClasses, icon: 'school', color: '#0EA5E9' },
    { title: 'Subjects Teaching', value: totalSubjects, icon: 'menu-book', color: '#10B981' },
    { title: 'Average Accuracy', value: `${averageAccuracy}%`, icon: 'track-changes', color: '#F59E0B' },
    { title: 'Active Students Today', value: activeStudentsToday, icon: 'how-to-reg', color: '#EAB308' },
  ];

  return (
    <View style={styles.grid}>
      {stats.map((stat, i) => (
        <View
          key={i}
          style={[
            styles.card,
            {
              backgroundColor: themeColors.card,
              borderColor: themeColors.border,
              width: i === stats.length - 1 ? '100%' : '48%', // Last card takes full width
            },
          ]}
        >
          <View style={styles.cardHeader}>
            <Text style={[styles.title, { color: themeColors.textSecondary }]}>{stat.title}</Text>
            <MaterialIcons name={stat.icon} size={20} color={stat.color} />
          </View>
          <Text style={[styles.value, { color: themeColors.text }]}>{stat.value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    minHeight: 100,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  value: {
    fontSize: 26,
    fontFamily: fontFamily.nunitoBold,
  },
  title: {
    fontSize: 12,
    fontFamily: fontFamily.nunitoBold,
    flex: 1,
    marginRight: 4,
  },
});

