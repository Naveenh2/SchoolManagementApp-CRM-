import React, { useState } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, Modal } from 'react-native';
import Svg, { Rect, Text as SvgText, Line } from 'react-native-svg';
import { SubjectPerformance } from '@features/dashboard/api/dashboard.api';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';

interface Props {
  data: SubjectPerformance[];
}

const SCREEN_WIDTH = Dimensions.get('window').width;
const CHART_WIDTH = SCREEN_WIDTH - 64;
const CHART_HEIGHT = 160;
const PADDING = { top: 10, bottom: 36, left: 10, right: 10 };

export function SubjectPerformanceChart({ data }: Props) {
  const theme = useThemeColors();
  const isDark = theme.background === '#0F0F1A';
  const [selectedSubject, setSelectedSubject] = useState<SubjectPerformance | null>(null);

  if (!data || data.length === 0) {
    return (
      <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
        <Text style={[styles.emptyTitle, { color: theme.textSecondary }]}>No subject performance data yet.</Text>
      </View>
    );
  }

  // Ensure numeric values (API may return strings or Decimals)
  const normalizedData = data.map(d => ({
    ...d,
    accuracy: Number(d.accuracy) || 0,
    progress: Number(d.progress) || 0,
  }));

  const shown = normalizedData.slice(0, 5);
  const barAreaW = CHART_WIDTH - PADDING.left - PADDING.right;
  const barAreaH = CHART_HEIGHT - PADDING.top - PADDING.bottom;
  const groupW = barAreaW / shown.length;
  const barW = groupW * 0.28;

  const COLORS = {
    accuracy: isDark ? '#34D399' : '#10B981',
    progress: isDark ? '#FBBF24' : '#F59E0B',
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <TouchableOpacity
        activeOpacity={1}
        onPress={() => setSelectedSubject(null)}
      >
        <Svg width={CHART_WIDTH} height={CHART_HEIGHT + 4}>
          {/* Y grid lines */}
          {[0, 25, 50, 75, 100].map((v) => {
            const y = PADDING.top + barAreaH - (v / 100) * barAreaH;
            return (
              <React.Fragment key={v}>
                <Line
                  x1={PADDING.left}
                  y1={y}
                  x2={CHART_WIDTH - PADDING.right}
                  y2={y}
                  stroke={theme.border}
                  strokeWidth={1}
                />
                <SvgText x={PADDING.left} y={y - 2} fontSize={8} fill={theme.textMuted} fontFamily={fontFamily.nunitoMedium}>
                  {v}%
                </SvgText>
              </React.Fragment>
            );
          })}

          {/* Bars per subject */}
          {shown.map((d, i) => {
            const cx = PADDING.left + i * groupW + groupW / 2;
            const accH = (d.accuracy / 100) * barAreaH;
            const progH = (d.progress / 100) * barAreaH;
            const accX = cx - barW - 2;
            const progX = cx + 2;
            const label = d.subject.length > 7 ? d.subject.slice(0, 7) + '.' : d.subject;
            const isSelected = selectedSubject?.subject === d.subject;

            return (
              <React.Fragment key={i}>
                {/* Accuracy bar - green */}
                <Rect
                  x={accX}
                  y={PADDING.top + barAreaH - Math.max(accH, 2)}
                  width={barW}
                  height={Math.max(accH, 2)}
                  rx={3}
                  fill={COLORS.accuracy}
                  opacity={selectedSubject ? (isSelected ? 1 : 0.3) : 0.85}
                  onPressIn={() => setSelectedSubject(d)}
                />
                {/* Progress bar - orange */}
                <Rect
                  x={progX}
                  y={PADDING.top + barAreaH - Math.max(progH, 2)}
                  width={barW}
                  height={Math.max(progH, 2)}
                  rx={3}
                  fill={COLORS.progress}
                  opacity={selectedSubject ? (isSelected ? 1 : 0.3) : 0.85}
                  onPressIn={() => setSelectedSubject(d)}
                />
                {/* Invisible hit area for easier tapping */}
                <Rect
                  x={cx - groupW / 2}
                  y={PADDING.top}
                  width={groupW}
                  height={barAreaH + 20}
                  fill="transparent"
                  onPressIn={() => setSelectedSubject(d)}
                />
                {/* Subject label */}
                <SvgText
                  x={cx}
                  y={PADDING.top + barAreaH + 14}
                  textAnchor="middle"
                  fontSize={9}
                  fill={isSelected ? theme.text : theme.textMuted}
                  fontFamily={isSelected ? fontFamily.nunitoBold : fontFamily.nunitoMedium}
                >
                  {label}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
      </TouchableOpacity>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={[styles.legendItem, selectedSubject && { opacity: 0.8 }]}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.accuracy }]} />
          <Text style={[styles.legendLabel, { color: theme.textMuted }]}>Accuracy %</Text>
        </View>
        <View style={[styles.legendItem, selectedSubject && { opacity: 0.8 }]}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.progress }]} />
          <Text style={[styles.legendLabel, { color: theme.textMuted }]}>Progress %</Text>
        </View>
      </View>

      {/* Tooltip Modal */}
      <Modal
        visible={selectedSubject !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedSubject(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setSelectedSubject(null)}
        >
          {selectedSubject && (
            <View style={[styles.tooltip, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.tooltipTitle, { color: theme.textSecondary }]}>
                {selectedSubject.subject}
              </Text>
              <View style={[styles.tooltipDivider, { backgroundColor: theme.border }]} />
              <View>
                <View style={styles.tooltipRow}>
                  <View style={styles.tooltipLabelGroup}>
                    <View style={[styles.tooltipDot, { backgroundColor: COLORS.accuracy }]} />
                    <Text style={[styles.tooltipLabel, { color: theme.textSecondary }]}>Accuracy</Text>
                  </View>
                  <Text style={[styles.tooltipValue, { color: theme.text }]}>{selectedSubject.accuracy}%</Text>
                </View>
                <View style={styles.tooltipRow}>
                  <View style={styles.tooltipLabelGroup}>
                    <View style={[styles.tooltipDot, { backgroundColor: COLORS.progress }]} />
                    <Text style={[styles.tooltipLabel, { color: theme.textSecondary }]}>Progress</Text>
                  </View>
                  <Text style={[styles.tooltipValue, { color: theme.text }]}>{selectedSubject.progress}%</Text>
                </View>
              </View>
            </View>
          )}
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    alignItems: 'center',
    borderWidth: 1,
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
  },
  emptyTitle: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 14,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: 6,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  tooltip: {
    borderRadius: 16,
    padding: 16,
    minWidth: 180,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  tooltipTitle: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 11,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tooltipDivider: {
    height: 1,
    marginBottom: 10,
  },
  tooltipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  tooltipLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tooltipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  tooltipLabel: {
    fontFamily: fontFamily.nunitoMedium,
    fontSize: 13,
  },
  tooltipValue: {
    fontFamily: fontFamily.nunitoExtraBold,
    fontSize: 13,
  },
});
