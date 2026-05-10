import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, TouchableWithoutFeedback, Modal } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SubjectFocus } from '@features/dashboard/api/dashboard.api';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';

interface Props {
  data: SubjectFocus[];
}

interface SubjectFocusWithPercentage extends SubjectFocus {
  percentage: number;
}

interface Segment extends SubjectFocusWithPercentage {
  startAngle: number;
  endAngle: number;
}

const SIZE = 160;
const STROKE = 32;
const RADIUS = (SIZE - STROKE) / 2;

function polarToCartesian(centerX: number, centerY: number, radius: number, angleInDegrees: number) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: centerX + radius * Math.cos(angleInRadians),
    y: centerY + radius * Math.sin(angleInRadians),
  };
}

function getArcPath(x: number, y: number, radius: number, startAngle: number, endAngle: number) {
  // If the angle is 360 degrees, the start and end points will be the same,
  // which causes the path to not render in many SVG engines.
  // We adjust it slightly to 359.9 to ensure it renders as a near-full circle.
  const isFullCircle = endAngle - startAngle >= 359.9;
  const targetAngle = isFullCircle ? startAngle + 359.9 : endAngle;
  
  const start = polarToCartesian(x, y, radius, targetAngle);
  const end = polarToCartesian(x, y, radius, startAngle);
  const largeArcFlag = (targetAngle - startAngle) <= 180 ? '0' : '1';
  
  return [
    'M', start.x, start.y,
    'A', radius, radius, 0, largeArcFlag, 0, end.x, end.y,
    isFullCircle ? 'Z' : ''
  ].join(' ');
}

export function SubjectFocusChart({ data }: Props) {
  const theme = useThemeColors();
  const [selectedSubject, setSelectedSubject] = useState<SubjectFocusWithPercentage | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number; screenX?: number; screenY?: number } | null>(null);
  const chartRef = React.useRef<View>(null);

  const filtered = (data || []).filter((d) => d.xp > 0);

  if (filtered.length === 0) {
    return (
      <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
        <View style={[styles.emptyIcon, { backgroundColor: theme.primary + '15' }]}>
          <Text style={[styles.emptyIconText, { color: theme.primary + '60' }]}>📊</Text>
        </View>
        <Text style={[styles.emptyTitle, { color: theme.textSecondary }]}>No subject XP yet.</Text>
        <Text style={[styles.emptySubtitle, { color: theme.textMuted }]}>Start studying a subject to see your focus here.</Text>
      </View>
    );
  }

  // Ensure XP values are numeric (API may return strings or Decimals)
  const normalizedData = filtered.map(d => ({
    ...d,
    xp: Number(d.xp) || 0,
  }));

  const total = normalizedData.reduce((s, d) => s + d.xp, 0);

  // Add percentage to each item (guard against zero total)
  const dataWithPercentage: SubjectFocusWithPercentage[] = normalizedData.map((d) => ({
    ...d,
    percentage: total > 0 ? Math.round((d.xp / total) * 100) : 0,
  }));

  // Compute donut segments with angles using reduce to avoid mutation during render
  const segments = dataWithPercentage.reduce<Segment[]>((acc, d) => {
    const angle = (d.xp / total) * 360;
    const prevEndAngle = acc.length > 0 ? acc[acc.length - 1].endAngle : 0;
    return [...acc, { ...d, startAngle: prevEndAngle, endAngle: prevEndAngle + angle }];
  }, []);

  const center = SIZE / 2;

  // Position tooltip to be visible and clear, following web-like behavior
  const handleSegmentPress = (seg: Segment) => {
    setSelectedSubject(seg);
    const midAngle = (seg.startAngle + seg.endAngle) / 2;
    const rad = ((midAngle - 90) * Math.PI) / 180;

    const r = RADIUS + 10;
    const x = center + r * Math.cos(rad);
    const y = center + r * Math.sin(rad);

    const isRightHalf = Math.cos(rad) > 0;
    const posX = isRightHalf ? x - 150 : x + 10;
    const posY = y - 40; 

    const finalX = Math.max(0, Math.min(posX, SIZE - 40));
    const finalY = Math.max(0, Math.min(posY, SIZE - 80));

    // Measure the chart's position on screen to position the modal tooltip correctly
    chartRef.current?.measure((_x, _y, _width, _height, pageX, pageY) => {
      setTooltipPos({ 
        x: finalX, 
        y: finalY,
        screenX: pageX + finalX,
        screenY: pageY + finalY
      });
    });
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.card }]} ref={chartRef}>
      {/* Full screen backdrop for tooltip dismissal */}
      {selectedSubject && (
        <Modal
          transparent
          visible={!!selectedSubject}
          animationType="none"
          onRequestClose={() => { setSelectedSubject(null); setTooltipPos(null); }}
        >
          <TouchableWithoutFeedback onPress={() => { setSelectedSubject(null); setTooltipPos(null); }}>
            <View style={styles.modalBackdrop}>
              {/* The actual tooltip content - positioned relative to the screen */}
              {tooltipPos && (
                <View 
                  style={[
                    styles.inlineTooltip, 
                    { 
                      backgroundColor: theme.card, 
                      borderColor: theme.border,
                      left: tooltipPos.screenX,
                      top: tooltipPos.screenY,
                    }
                  ]} 
                  pointerEvents="none"
                >
                  <View style={styles.tooltipHeader}>
                    <View style={[styles.tooltipDot, { backgroundColor: selectedSubject.color }]} />
                    <Text style={[styles.tooltipTitle, { color: theme.text }]}>{selectedSubject.subject}</Text>
                  </View>
                  <View style={[styles.tooltipDivider, { backgroundColor: theme.border }]} />
                  <View>
                    <View style={styles.tooltipRow}>
                      <Text style={[styles.tooltipLabel, { color: theme.textSecondary }]}>Total XP</Text>
                      <Text style={[styles.tooltipValue, { color: theme.text }]}>{selectedSubject.xp}</Text>
                    </View>
                    <View style={styles.tooltipRow}>
                      <Text style={[styles.tooltipLabel, { color: theme.textSecondary }]}>Share</Text>
                      <Text style={[styles.tooltipValue, { color: theme.text }]}>{selectedSubject.percentage}%</Text>
                    </View>
                  </View>
                </View>
              )}
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      )}
      <TouchableOpacity
        activeOpacity={1}
        onPress={() => { setSelectedSubject(null); setTooltipPos(null); }}
        style={styles.chartContainer}
      >
        <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          {segments.map((seg, i) => {
            const isSelected = selectedSubject?.subject === seg.subject;
            const path = getArcPath(center, center, RADIUS, seg.startAngle, seg.endAngle);
            
            return (
              <Path
                key={i}
                d={path}
                fill="none"
                stroke={seg.color}
                strokeWidth={isSelected ? STROKE + 6 : STROKE}
                opacity={selectedSubject ? (isSelected ? 1 : 0.4) : 0.9}
                onPressIn={(e) => {
                  e.stopPropagation?.();
                  handleSegmentPress(seg);
                }}
              />
            );
          })}
        </Svg>
      </TouchableOpacity>

      {/* Legend */}
      <View style={styles.legend}>
        {dataWithPercentage.map((d, i) => {
          const isSelected = selectedSubject?.subject === d.subject;
          return (
            <TouchableOpacity
              key={i}
              style={[
                styles.legendItem, 
                selectedSubject && !isSelected && { opacity: 0.4 }
              ]}
              onPressIn={() => {
                const seg = segments.find(s => s.subject === d.subject);
                if (seg) handleSegmentPress(seg);
              }}
              activeOpacity={0.7}
            >
              <View style={[styles.legendDot, { backgroundColor: d.color }]} />
              <Text style={[
                styles.legendLabel, 
                { color: theme.textSecondary },
                isSelected && { color: theme.text, fontFamily: fontFamily.nunitoBold }
              ]}>
                {d.subject}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    marginHorizontal: 16,
    paddingVertical: 20,
    alignItems: 'center',
    position: 'relative',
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
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  emptyIconText: {
    fontSize: 24,
  },
  emptyTitle: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 14,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 12,
    textAlign: 'center',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 12,
    paddingHorizontal: 16,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 12,
  },
  chartContainer: {
    width: SIZE,
    height: SIZE,
  },
  tooltipWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  inlineTooltip: {
    position: 'absolute',
    borderRadius: 12,
    padding: 12,
    width: 140,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
    zIndex: 1000,
  },
  tooltipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  tooltipDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  tooltipTitle: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 12,
  },
  tooltipDivider: {
    height: 1,
    marginBottom: 8,
  },
  tooltipRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  tooltipLabel: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 12,
  },
  tooltipValue: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 12,
  },
});
