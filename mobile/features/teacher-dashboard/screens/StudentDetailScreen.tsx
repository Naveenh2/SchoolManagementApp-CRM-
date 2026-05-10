import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { fontFamily } from '@core/theme/fonts';
import { fetchStudentDetail, type StudentDetailResponse, type TopicDetail } from '../api/teacher-dashboard.api';

interface Props {
  studentId: number;
  studentName: string;
  onBack: () => void;
}

function TopicRow({ topic, themeColors }: { topic: TopicDetail; themeColors: ReturnType<typeof useThemeColors> }) {
  const accColor = topic.accuracy < 50 ? '#EF4444' : topic.accuracy < 80 ? '#F59E0B' : '#10B981';
  return (
    <View style={[topicStyles.row, { borderBottomColor: themeColors.border }]}>
      <View style={topicStyles.topicInfo}>
        <Text style={[topicStyles.title, { color: themeColors.text }]} numberOfLines={2}>{topic.title}</Text>
        <Text style={[topicStyles.sub, { color: themeColors.textSecondary }]} numberOfLines={1}>
          {topic.subjectName} · {topic.bookTitle}
        </Text>
      </View>
      <View style={topicStyles.progressCol}>
        <View style={[topicStyles.progressBar, { backgroundColor: themeColors.border }]}>
          <View style={[topicStyles.progressFill, { width: `${Math.min(topic.progress, 100)}%` }]} />
        </View>
        <Text style={[topicStyles.progressText, { color: themeColors.textSecondary }]}>{topic.progress.toFixed(0)}%</Text>
      </View>
      <View style={topicStyles.accCol}>
        <View style={[topicStyles.accBadge, { backgroundColor: accColor + '10' }]}>
          <Text style={[topicStyles.accText, { color: accColor }]}>{topic.accuracy.toFixed(1)}%</Text>
        </View>
      </View>
    </View>
  );
}

const topicStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12 },
  topicInfo: { flex: 1.5, gap: 4 },
  title: { fontSize: 13, fontFamily: fontFamily.nunitoBold },
  sub: { fontSize: 11, fontFamily: fontFamily.nunitoRegular },
  progressCol: { flex: 1, alignItems: 'center', gap: 6 },
  progressBar: { width: '80%', height: 4, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#3B82F6' },
  progressText: { fontSize: 10, fontFamily: fontFamily.nunitoSemiBold },
  accCol: { width: 60, alignItems: 'flex-end' },
  accBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  accText: { fontSize: 11, fontFamily: fontFamily.nunitoBold },
});

export default function StudentDetailScreen({ studentId, onBack }: Props) {
  const themeColors = useThemeColors();
  const [data, setData] = useState<StudentDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const result = await fetchStudentDetail(studentId);
      setData(result);
    } catch {
      setError('Failed to load student report.');
    }
  }, [studentId]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        await load();
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  if (loading && !data) {
    return (
      <View style={[styles.centered, { backgroundColor: themeColors.background }]}>
        <ActivityIndicator size="large" color="#7C3AED" />
      </View>
    );
  }

  if (error || !data) {
    return (
      <View style={[styles.centered, { backgroundColor: themeColors.background }]}>
        <Text style={[styles.errorText, { color: '#EF4444' }]}>{error ?? 'No data'}</Text>
        <TouchableOpacity onPress={onBack} style={{ marginTop: 20 }}>
          <Text style={{ color: '#7C3AED', fontFamily: fontFamily.nunitoBold }}>Back to Students</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const lastActiveStr = data.lastActive
    ? new Date(data.lastActive).toLocaleDateString('en-GB')
    : 'Never';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: themeColors.background }]} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7C3AED" colors={['#7C3AED']} />}
      >
        {/* Back Link */}
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <MaterialIcons name="arrow-back" size={16} color={themeColors.textSecondary} />
          <Text style={[styles.backText, { color: themeColors.textSecondary }]}>Back to Students</Text>
        </TouchableOpacity>

        {/* Header Section */}
        <View style={styles.headerRow}>
          <View style={styles.titleBlock}>
            <Text style={[styles.name, { color: themeColors.text }]}>{data.student.name}</Text>
            <Text style={[styles.subtitle, { color: themeColors.textSecondary }]}>Overall Progress</Text>
          </View>
          <View style={[styles.lastActiveCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
            <MaterialIcons name="calendar-today" size={16} color={themeColors.textSecondary} />
            <View>
              <Text style={styles.lastActiveLabel}>LAST ACTIVE</Text>
              <Text style={[styles.lastActiveValue, { color: themeColors.text }]}>{lastActiveStr}</Text>
            </View>
          </View>
        </View>

        {/* Top Metrics Grid */}
        <View style={styles.metricsGrid}>
          {/* Accuracy Card */}
          <View style={[styles.metricCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
            <View style={styles.metricHeader}>
              <Text style={[styles.metricLabel, { color: themeColors.textSecondary }]}>OVERALL ACCURACY</Text>
              <MaterialIcons name="track-changes" size={18} color="#3B82F6" />
            </View>
            <Text style={[styles.metricValue, { color: themeColors.text }]}>{data.avgAccuracy}%</Text>
            <Text style={[styles.metricSub, { color: themeColors.textSecondary }]}>Average across {data.topicCount} topics</Text>
          </View>

          {/* Progress Card */}
          <View style={[styles.metricCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
            <View style={styles.metricHeader}>
              <Text style={[styles.metricLabel, { color: themeColors.textSecondary }]}>OVERALL PROGRESS</Text>
              <MaterialIcons name="trending-up" size={18} color="#10B981" />
            </View>
            <Text style={[styles.metricValue, { color: themeColors.text }]}>{data.progressPercentage}%</Text>
            <View style={[styles.metricBar, { backgroundColor: themeColors.border }]}>
              <View style={[styles.metricBarFill, { width: `${Math.min(data.progressPercentage, 100)}%` }]} />
            </View>
          </View>
        </View>

        {/* Needs Review Card */}
        {data.weakestTopics.length > 0 && (
          <View style={[styles.needsReviewCard, { backgroundColor: themeColors.isDark ? '#F59E0B15' : '#FFF7ED', borderColor: themeColors.isDark ? '#F59E0B30' : '#FED7AA' }]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: themeColors.isDark ? '#FBBF24' : '#92400E' }]}>NEEDS REVIEW</Text>
              <MaterialIcons name="error-outline" size={18} color="#F59E0B" />
            </View>
            <View style={styles.weakList}>
              {data.weakestTopics.map(t => (
                <View
                  key={t.id}
                  style={[
                    styles.weakItem,
                    { backgroundColor: themeColors.isDark ? themeColors.surface : '#FFFFFF' }
                  ]}
                >
                  <Text style={[styles.weakTitle, { color: themeColors.text }]} numberOfLines={1}>
                    {t.title} <Text style={{ fontSize: 11, color: themeColors.textSecondary }}>({t.subjectName})</Text>
                  </Text>
                  <View style={[styles.weakAccBadge, { backgroundColor: themeColors.isDark ? '#F59E0B20' : '#FFF7ED' }]}>
                    <Text style={[styles.weakAcc, { color: themeColors.isDark ? '#FBBF24' : '#B45309' }]}>
                      {t.accuracy.toFixed(0)}%
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Topic Breakdown Section */}
        <View style={[styles.breakdownCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
          <Text style={[styles.breakdownTitle, { color: themeColors.text }]}>Topic Breakdown</Text>
          <View style={[styles.tableHeader, { borderBottomColor: themeColors.border }]}>
            <Text style={[styles.th, { flex: 1.5, color: themeColors.textSecondary }]}>Topic</Text>
            <Text style={[styles.th, { flex: 1, textAlign: 'center', color: themeColors.textSecondary }]}>Progress</Text>
            <Text style={[styles.th, { width: 60, textAlign: 'right', color: themeColors.textSecondary }]}>Accuracy</Text>
          </View>
          {data.topics.map(t => <TopicRow key={t.id} topic={t} themeColors={themeColors} />)}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  // Header
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  backText: { fontSize: 13, fontFamily: fontFamily.nunitoSemiBold },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  titleBlock: { gap: 4 },
  name: { fontSize: 24, fontFamily: fontFamily.nunitoBold },
  subtitle: { fontSize: 14, fontFamily: fontFamily.nunitoRegular },
  lastActiveCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, borderWidth: 1 },
  lastActiveLabel: { fontSize: 9, fontFamily: fontFamily.nunitoBold, color: '#9CA3AF' },
  lastActiveValue: { fontSize: 13, fontFamily: fontFamily.nunitoBold },
  // Metrics
  metricsGrid: { flexDirection: 'row', gap: 12 },
  metricCard: { flex: 1, borderRadius: 16, borderWidth: 1, padding: 16, gap: 10 },
  metricHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metricLabel: { fontSize: 10, fontFamily: fontFamily.nunitoBold, letterSpacing: 0.5 },
  metricValue: { fontSize: 24, fontFamily: fontFamily.nunitoBold },
  metricSub: { fontSize: 11, fontFamily: fontFamily.nunitoRegular },
  metricBar: { height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 4 },
  metricBarFill: { height: '100%', backgroundColor: '#10B981' },
  // Needs Review
  needsReviewCard: { borderRadius: 20, borderWidth: 1, padding: 16, gap: 16 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  sectionTitle: { fontSize: 13, fontFamily: fontFamily.nunitoBold, letterSpacing: 0.8 },
  weakList: { gap: 10 },
  weakItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  weakTitle: { flex: 1, fontSize: 14, fontFamily: fontFamily.nunitoSemiBold },
  weakAccBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginLeft: 12,
  },
  weakAcc: { fontSize: 13, fontFamily: fontFamily.nunitoBold },
  // Breakdown
  breakdownCard: { borderRadius: 16, borderWidth: 1, padding: 16 },
  breakdownTitle: { fontSize: 16, fontFamily: fontFamily.nunitoBold, marginBottom: 16 },
  tableHeader: { flexDirection: 'row', paddingBottom: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  th: { fontSize: 11, fontFamily: fontFamily.nunitoBold },
  errorText: { fontSize: 14, fontFamily: fontFamily.nunitoSemiBold, textAlign: 'center' },
});
