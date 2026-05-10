import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { useThemeColors } from '@core/hooks/useThemeColors';

interface LegendItem {
  colorKey: 'success' | 'info' | 'warning' | 'error';
  label: string;
}

const LEGEND_ITEMS: LegendItem[] = [
  { colorKey: 'success', label: 'Completed' },
  { colorKey: 'info', label: 'Upcoming' },
  { colorKey: 'warning', label: 'Due Today' },
  { colorKey: 'error', label: 'Overdue' },
];

/**
 * CalendarLegend Component
 * Displays color-coded legend for event types
 */
export const CalendarLegend: React.FC = memo(() => {
  const themeColors = useThemeColors();

  return (
    <View style={styles.container}>
      {LEGEND_ITEMS.map((item) => (
        <View key={item.label} style={styles.item}>
          <View style={[styles.dot, { backgroundColor: themeColors[item.colorKey] }]} />
          <Text style={[styles.label, { color: themeColors.textSecondary }]}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
});

CalendarLegend.displayName = 'CalendarLegend';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
    fontFamily: 'Nunito_500Medium',
  },
});
