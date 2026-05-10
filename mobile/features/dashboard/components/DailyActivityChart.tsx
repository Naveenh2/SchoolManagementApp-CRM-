import React, { useState } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import Svg, { Path, Circle, Line, Rect, Text as SvgText, Defs, LinearGradient, Stop } from 'react-native-svg';
import { ActivityDay } from '@features/dashboard/api/dashboard.api';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';

interface Props {
  data: ActivityDay[];
}

const SCREEN_WIDTH = Dimensions.get('window').width;
const CHART_WIDTH = SCREEN_WIDTH - 64;
const CHART_HEIGHT = 160;
const PADDING = { top: 20, bottom: 17, left: 15, right: 6 };

const COLORS = {
  topics: '#7C3AED', // Match --chart-1 (purple)
  revisions: '#22C55E', // Match success
  quizzes: '#F59E0B', // Match --chart-4 (orange)
};

export function DailyActivityChart({ data }: Props) {
  const theme = useThemeColors();
  const [selectedDay, setSelectedDay] = useState<ActivityDay | null>(null);
  const [selectedX, setSelectedX] = useState<number | null>(null);

  const hasActivity = data.some((d) => d.topics > 0 || d.revisions > 0 || d.quizzes > 0);

  if (!hasActivity) {
    return (
      <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
        <Text style={styles.emptyIcon}>📊</Text>
        <Text style={[styles.emptyTitle, { color: theme.textSecondary }]}>No activity recorded yet.</Text>
        <Text style={[styles.emptySubtitle, { color: theme.textMuted }]}>Start learning to see your progress here!</Text>
      </View>
    );
  }

  const last14 = data.slice(-14);
  // Ensure numeric values (API may return strings or Decimals)
  const normalizedData = last14.map(d => ({
    ...d,
    topics: Number(d.topics) || 0,
    revisions: Number(d.revisions) || 0,
    quizzes: Number(d.quizzes) || 0,
  }));

  const maxValue = Math.max(...normalizedData.map((d) => Math.max(d.topics, d.revisions, d.quizzes)), 1);
  const chartAreaW = CHART_WIDTH - PADDING.left - PADDING.right;
  const chartAreaH = CHART_HEIGHT - PADDING.top - PADDING.bottom;
  const stepX = chartAreaW / (last14.length - 1);

  // Generate smooth area path with bezier curves
  const generateSmoothAreaPath = (dataKey: keyof ActivityDay): string => {
    const points = normalizedData.map((d, i) => {
      const x = PADDING.left + i * stepX;
      const value = Number(d[dataKey]) || 0;
      const y = PADDING.top + chartAreaH - (value / maxValue) * chartAreaH;
      return { x, y };
    });

    if (points.length < 2) return '';

    const baseY = PADDING.top + chartAreaH;
    const startX = points[0].x;
    const startY = points[0].y;
    const endX = points[points.length - 1].x;

    // Build smooth curve path
    let curvePath = `M ${startX.toFixed(2)},${startY.toFixed(2)}`;

    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      curvePath += ` C ${cp1x.toFixed(2)},${cp1y.toFixed(2)} ${cp2x.toFixed(2)},${cp2y.toFixed(2)} ${p2.x.toFixed(2)},${p2.y.toFixed(2)}`;
    }

    // Close the area path
    return `M ${startX.toFixed(2)},${baseY.toFixed(2)} L ${startX.toFixed(2)},${startY.toFixed(2)} ${curvePath.substring(1)} L ${endX.toFixed(2)},${baseY.toFixed(2)} Z`;
  };

  // Generate smooth bezier curve path (catmull-rom style)
  const generateSmoothPath = (dataKey: keyof ActivityDay): string => {
    const points = normalizedData.map((d, i) => {
      const x = PADDING.left + i * stepX;
      const value = Number(d[dataKey]) || 0;
      const y = PADDING.top + chartAreaH - (value / maxValue) * chartAreaH;
      return { x, y };
    });

    if (points.length < 2) return '';

    let path = `M ${points[0].x.toFixed(2)},${points[0].y.toFixed(2)}`;

    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      path += ` C ${cp1x.toFixed(2)},${cp1y.toFixed(2)} ${cp2x.toFixed(2)},${cp2y.toFixed(2)} ${p2.x.toFixed(2)},${p2.y.toFixed(2)}`;
    }

    return path;
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
      {/* Legend */}
      <View style={styles.legend}>
        <View style={[styles.legendItem, selectedDay && selectedDay.topics === 0 && { opacity: 0.4 }]}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.topics }]} />
          <Text style={[styles.legendText, { color: theme.textMuted }]}>Topics</Text>
        </View>
        <View style={[styles.legendItem, selectedDay && selectedDay.revisions === 0 && { opacity: 0.4 }]}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.revisions }]} />
          <Text style={[styles.legendText, { color: theme.textMuted }]}>Revisions</Text>
        </View>
        <View style={[styles.legendItem, selectedDay && selectedDay.quizzes === 0 && { opacity: 0.4 }]}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.quizzes }]} />
          <Text style={[styles.legendText, { color: theme.textMuted }]}>MCQs</Text>
        </View>
      </View>

      <TouchableOpacity
        activeOpacity={1}
        onPress={() => setSelectedDay(null)}
      >
        <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
          <Defs>
            <LinearGradient id="topicsGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={COLORS.topics} stopOpacity={0.25} />
              <Stop offset="100%" stopColor={COLORS.topics} stopOpacity={0.02} />
            </LinearGradient>
            <LinearGradient id="revisionsGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={COLORS.revisions} stopOpacity={0.22} />
              <Stop offset="100%" stopColor={COLORS.revisions} stopOpacity={0.02} />
            </LinearGradient>
            <LinearGradient id="quizzesGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={COLORS.quizzes} stopOpacity={0.22} />
              <Stop offset="100%" stopColor={COLORS.quizzes} stopOpacity={0.02} />
            </LinearGradient>
          </Defs>

          {/* Grid lines - show unique values from 0 to max */}
          {(() => {
            // Generate tick values with deduplication
            const tickCount = 5;
            const step = maxValue / (tickCount - 1);
            const seen = new Set<number>();
            const ticks: { value: number; i: number }[] = [];

            for (let i = 0; i < tickCount; i++) {
              const rawValue = maxValue - i * step;
              const roundedValue = Math.round(rawValue);
              // Only add if we haven't seen this value before
              if (!seen.has(roundedValue)) {
                seen.add(roundedValue);
                ticks.push({ value: roundedValue, i });
              }
            }

            return ticks.map(({ value, i }) => {
              const y = PADDING.top + (i / (tickCount - 1)) * chartAreaH;
              return (
                <React.Fragment key={`grid-${i}`}>
                  <Line
                    x1={PADDING.left}
                    y1={y}
                    x2={PADDING.left + chartAreaW}
                    y2={y}
                    stroke={theme.border}
                    strokeWidth={1}
                    strokeDasharray="3 3"
                  />
                  <SvgText x={PADDING.left - 8} y={y + 3} fontSize={10} fill={theme.textMuted} fontFamily={fontFamily.nunitoMedium} textAnchor="end">
                    {value}
                  </SvgText>
                </React.Fragment>
              );
            });
          })()}

          {/* Area fills - smooth curves */}
          <Path d={generateSmoothAreaPath('topics')} fill="url(#topicsGrad)" opacity={selectedDay ? (selectedDay.topics > 0 ? 1 : 0.3) : 1} />
          <Path d={generateSmoothAreaPath('revisions')} fill="url(#revisionsGrad)" opacity={selectedDay ? (selectedDay.revisions > 0 ? 1 : 0.3) : 1} />
          <Path d={generateSmoothAreaPath('quizzes')} fill="url(#quizzesGrad)" opacity={selectedDay ? (selectedDay.quizzes > 0 ? 1 : 0.3) : 1} />

          {/* Line strokes - smooth curves */}
          <Path d={generateSmoothPath('topics')} stroke={COLORS.topics} strokeWidth={2} fill="none" opacity={selectedDay ? (selectedDay.topics > 0 ? 1 : 0.3) : 1} />
          <Path d={generateSmoothPath('revisions')} stroke={COLORS.revisions} strokeWidth={2} fill="none" opacity={selectedDay ? (selectedDay.revisions > 0 ? 1 : 0.3) : 1} />
          <Path d={generateSmoothPath('quizzes')} stroke={COLORS.quizzes} strokeWidth={2} fill="none" opacity={selectedDay ? (selectedDay.quizzes > 0 ? 1 : 0.3) : 1} />

          {/* Data points and touch targets */}
          {last14.map((d: ActivityDay, i: number) => {
            const x = PADDING.left + i * stepX;
            const isSelected = selectedDay?.label === d.label;
            // Show every alternate day label (dynamic)
            const showLabel = i % 2 === 0;

            return (
              <React.Fragment key={`point-${d.label}-${i}`}>
                {/* X labels - alternate days with full date format like web */}
                {showLabel && (
                  <>
                    <SvgText
                      x={x}
                      y={PADDING.top + chartAreaH + 12}
                      textAnchor="middle"
                      fontSize={10}
                      fill={isSelected ? theme.text : theme.textMuted}
                      fontFamily={isSelected ? fontFamily.nunitoBold : fontFamily.nunitoMedium}
                    >
                      {d.label.split(' ')[0]}
                    </SvgText>
                    <SvgText
                      x={x}
                      y={PADDING.top + chartAreaH + 24}
                      textAnchor="middle"
                      fontSize={9}
                      fill={isSelected ? theme.text : theme.textMuted}
                      fontFamily={fontFamily.nunitoRegular}
                    >
                      {d.label.split(' ')[1]}
                    </SvgText>
                  </>
                )}

                {/* Selection Cursor Line */}
                {isSelected && (
                  <Line
                    x1={x}
                    y1={PADDING.top}
                    x2={x}
                    y2={PADDING.top + chartAreaH}
                    stroke={theme.border}
                    strokeWidth={1.5}
                  />
                )}

                {/* Touch target */}
                <Rect
                  x={x - stepX / 2}
                  y={PADDING.top}
                  width={stepX}
                  height={chartAreaH + 20}
                  fill="transparent"
                  onPressIn={() => {
                    setSelectedDay(d);
                    setSelectedX(x);
                  }}
                />
              </React.Fragment>
            );
          })}
          {/* Inline Tooltip - positioned near selected point */}
          {selectedDay && selectedX !== null && (
            <View style={[styles.inlineTooltip, { backgroundColor: theme.card, borderColor: theme.border, left: Math.min(Math.max(selectedX - 70, 10), CHART_WIDTH - 150) }]}>
              <TouchableOpacity onPress={() => { setSelectedDay(null); setSelectedX(null); }}>
                <Text style={[styles.tooltipTitle, { color: theme.textSecondary }]}>{selectedDay.label}</Text>
                <View style={styles.tooltipRow}>
                  <View style={[styles.tooltipDot, { backgroundColor: COLORS.topics }]} />
                  <Text style={[styles.tooltipLabel, { color: theme.textMuted }]}>Topics:</Text>
                  <Text style={[styles.tooltipValue, { color: theme.text }]}>{selectedDay.topics}</Text>
                </View>
                <View style={styles.tooltipRow}>
                  <View style={[styles.tooltipDot, { backgroundColor: COLORS.revisions }]} />
                  <Text style={[styles.tooltipLabel, { color: theme.textMuted }]}>Revisions:</Text>
                  <Text style={[styles.tooltipValue, { color: theme.text }]}>{selectedDay.revisions}</Text>
                </View>
                <View style={styles.tooltipRow}>
                  <View style={[styles.tooltipDot, { backgroundColor: COLORS.quizzes }]} />
                  <Text style={[styles.tooltipLabel, { color: theme.textMuted }]}>MCQs:</Text>
                  <Text style={[styles.tooltipValue, { color: theme.text }]}>{selectedDay.quizzes}</Text>
                </View>
                <View style={[styles.tooltipDivider, { backgroundColor: theme.border }]} />
                <View style={styles.tooltipRow}>
                  <Text style={[styles.tooltipLabel, { color: theme.textMuted }]}>XP Earned:</Text>
                  <Text style={[styles.tooltipXp, { color: theme.primary }]}>+{selectedDay.xp} XP</Text>
                </View>
              </TouchableOpacity>
            </View>
          )}

          {/* Tap outside to close tooltip */}
          {selectedDay && (
            <Rect
              x={0}
              y={0}
              width={CHART_WIDTH}
              height={CHART_HEIGHT}
              fill="transparent"
              onPressIn={() => { setSelectedDay(null); setSelectedX(null); }}
            />
          )}
        </Svg>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    alignItems: 'center',
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  emptyCard: {
    borderRadius: 16,
    padding: 32,
    marginHorizontal: 16,
    alignItems: 'center',
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  emptyIcon: { fontSize: 36, marginBottom: 10, opacity: 0.35 },
  emptyTitle: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 14,
    marginBottom: 4,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 12,
    textAlign: 'center',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginBottom: 8,
    width: '100%',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontFamily: fontFamily.nunitoMedium,
    fontSize: 11,
  },
  inlineTooltip: {
    position: 'absolute',
    top: 20,
    borderRadius: 12,
    padding: 12,
    minWidth: 140,
    maxWidth: 160,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 100,
  },
  tooltipTitle: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 11,
    marginBottom: 8,
  },
  tooltipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  tooltipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  tooltipLabel: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 12,
    flex: 1,
  },
  tooltipValue: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 12,
  },
  tooltipDivider: {
    height: 1,
    marginVertical: 8,
  },
  tooltipXp: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 12,
  },
});
