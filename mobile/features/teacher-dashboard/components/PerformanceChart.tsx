import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { fontFamily } from '@core/theme/fonts';

interface AssignedSubject {
  id: number;
  accuracy: number;
  progress: number;
  class: { name: string };
  subject: { name: string };
}

interface PerformanceChartProps {
  subjects: AssignedSubject[];
}

const CHART_HEIGHT = 200;
const Y_AXIS_WIDTH = 44;

export function PerformanceChart({ subjects }: PerformanceChartProps) {
  const themeColors = useThemeColors();

  // Grid line positions (top %) for 100%, 75%, 50%, 25%, 0%
  const gridPositions = [0, 25, 50, 75, 100];

  // Minimum width to ensure scrollability when few subjects
  const minChartWidth = Math.max(subjects.length * 80, 200);

  return (
    <View style={styles.chartWrapper}>
      {/* Fixed Y-Axis (Left Side) */}
      <View style={[styles.yAxisContainer, { backgroundColor: themeColors.card }]}>
        {gridPositions.map((pos) => (
          <Text
            key={pos}
            style={[
              styles.yAxisLabel,
              { color: themeColors.textSecondary, top: `${pos}%`, transform: [{ translateY: -6 }] },
            ]}
          >
            {100 - pos}%
          </Text>
        ))}
      </View>

      {/* Scrollable Chart Area */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={true}
        contentContainerStyle={styles.scrollContent}
      ><View style={[styles.chartArea, { width: minChartWidth }]}>
          {/* Grid Lines */}
          <View style={styles.gridLayer}>
            {gridPositions.map((pos, i) => (
              <View
                key={i}
                style={[
                  styles.gridLine,
                  {
                    top: `${pos}%`,
                    borderTopColor: themeColors.border,
                  },
                  pos === 100 && styles.gridLineSolid,
                ]}
              />
            ))}
          </View>

          {/* Bars */}
          <View style={styles.barsContainer}>
            {subjects.map((item) => (
              <View key={item.id} style={styles.barGroup}>
                {/* Bar Pair */}
                <View style={styles.barPair}>
                  {/* Accuracy Bar */}
                  <View style={styles.barWrapper}><View
                      style={[
                        styles.bar,
                        {
                          height: `${Math.max(0, Math.min(100, item.accuracy))}%`,
                          backgroundColor: '#10B981',
                        },
                      ]}
                    /></View>
                  {/* Progress Bar */}
                  <View style={styles.barWrapper}><View
                      style={[
                        styles.bar,
                        {
                          height: `${Math.max(0, Math.min(100, item.progress))}%`,
                          backgroundColor: '#F59E0B',
                        },
                      ]}
                    /></View></View>

                {/* X-Axis Label */}
                <Text
                  style={[styles.xAxisLabel, { color: themeColors.text }]}
                  numberOfLines={2}
                >
                  {item.class.name} {item.subject.name}
                </Text></View>
            ))}
          </View></View></ScrollView></View>
  );
}

const styles = StyleSheet.create({
  chartWrapper: {
    flexDirection: 'row',
    height: CHART_HEIGHT + 60, // chart + labels
  },
  yAxisContainer: {
    width: Y_AXIS_WIDTH,
    height: CHART_HEIGHT,
    position: 'relative',
    zIndex: 10,
    paddingRight: 4,
  },
  yAxisLabel: {
    position: 'absolute',
    right: 4,
    fontSize: 10,
    fontFamily: fontFamily.nunitoMedium,
    lineHeight: 12,
  },
  scrollContent: {
    paddingRight: 16,
  },
  chartArea: {
    height: CHART_HEIGHT,
    position: 'relative',
  },
  gridLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderStyle: 'dashed',
  },
  gridLineSolid: {
    borderTopWidth: 1,
    borderStyle: 'solid',
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: CHART_HEIGHT,
    gap: 32,
    paddingHorizontal: 16,
  },
  barGroup: {
    width: 70,
    alignItems: 'center',
  },
  barPair: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 6,
    height: CHART_HEIGHT,
  },
  barWrapper: {
    width: 22,
    height: CHART_HEIGHT,
    justifyContent: 'flex-end',
    borderRadius: 4,
    overflow: 'hidden',
  },
  bar: {
    width: '100%',
    borderRadius: 4,
    minHeight: 2, // Ensure very small values are visible
  },
  xAxisLabel: {
    fontSize: 10,
    fontFamily: fontFamily.nunitoSemiBold,
    textAlign: 'center',
    marginTop: 10,
    width: 70,
    lineHeight: 14,
  },
});



 