import React, { useCallback, useContext, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthContext } from '@features/auth/context/AuthContext';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { fontFamily } from '@core/theme/fonts';
import { fetchTeacherDashboard } from '../api/teacher-dashboard.api';
import type { TeacherDashboardData } from '../types/dashboard.types';
import { StatsCards } from '../components/StatsCards';
import { DashboardFilters } from '../components/DashboardFilters';
import { TopStudents } from '../components/TopStudents';
import { UnderperformingStudents } from '../components/UnderperformingStudents';
import { WeakTopics } from '../components/WeakTopics';
import { StudentActivity } from '../components/StudentActivity';
import { PerformanceChart } from '../components/PerformanceChart';

export default function TeacherDashboardScreen() {
  const themeColors = useThemeColors();
  const authCtx = useContext(AuthContext);

  const [data, setData] = useState<TeacherDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedClassId, setSelectedClassId] = useState<number | undefined>(undefined);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | undefined>(undefined);

  const loadData = useCallback(async (classId?: number, subjectId?: number) => {
    try {
      setError(null);
      const result = await fetchTeacherDashboard(classId, subjectId);
      setData(result);
    } catch (err) {
      console.error('[TeacherDashboard] fetch error:', err);
      setError('Failed to load dashboard data. Please try again.');
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadData(selectedClassId, selectedSubjectId).finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reload when filters change (skip initial mount)
  const isFirstMount = React.useRef(true);
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    setLoading(true);
    loadData(selectedClassId, selectedSubjectId).finally(() => setLoading(false));
  }, [selectedClassId, selectedSubjectId, loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData(selectedClassId, selectedSubjectId);
    setRefreshing(false);
  }, [loadData, selectedClassId, selectedSubjectId]);

  const handleClassChange = useCallback((classId: number | undefined) => {
    setSelectedClassId(classId);
  }, []);

  const handleSubjectChange = useCallback((subjectId: number | undefined) => {
    setSelectedSubjectId(subjectId);
  }, []);

  const role = authCtx?.user?.role ?? 'teacher';

  if (loading && !data) {
    return (
      <View style={[styles.centered, { backgroundColor: themeColors.background }]}><ActivityIndicator size="large" color="#7C3AED" /><Text style={[styles.loadingText, { color: themeColors.textSecondary }]}>
          Loading dashboard...
        </Text></View>
    );
  }

  if (error && !data) {
    return (
      <View style={[styles.centered, { backgroundColor: themeColors.background }]}><Text style={[styles.errorText, { color: '#EF4444' }]}>{error}</Text></View>
    );
  }

  if (!data) return null;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: themeColors.background }]}
      edges={['bottom']}
    ><ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#7C3AED"
            colors={['#7C3AED']}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}><View style={styles.headerText}><Text style={[styles.greeting, { color: themeColors.text }]}>
              Welcome back, {data.teacherName} 👋
            </Text><Text style={[styles.subtitle, { color: themeColors.textSecondary }]}>
              Here&apos;s what&apos;s happening with your classes today.
            </Text></View></View>

        {/* Filters */}
        <DashboardFilters
          classes={data.uniqueClasses}
          subjects={data.uniqueSubjects}
          selectedClassId={selectedClassId}
          selectedSubjectId={selectedSubjectId}
          onClassChange={handleClassChange}
          onSubjectChange={handleSubjectChange}
        />

        {/* Stats - Horizontal Scrollable Row */}
        <StatsCards
          totalEnrolledStudents={data.totalEnrolledStudents}
          totalClasses={data.uniqueClasses.length}
          totalSubjects={data.uniqueSubjects.length}
          averageAccuracy={data.overallAccuracy}
          activeStudentsToday={data.activeStudentsToday}
        />

        {/* Class Performance - Horizontally Scrollable Bar Chart */}
        <View style={[styles.performanceCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}><View style={styles.performanceHeader}><View><Text style={[styles.performanceTitle, { color: themeColors.text }]}>Class Performance</Text><Text style={[styles.performanceSub, { color: themeColors.textSecondary }]}>
                Accuracy & progress across your assigned class subjects
              </Text></View></View>
         
          {/* Legend */}
          <View style={styles.legend}><View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#10B981' }]} /><Text style={[styles.legendText, { color: themeColors.textSecondary }]}>Accuracy %</Text></View><View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} /><Text style={[styles.legendText, { color: themeColors.textSecondary }]}>Progress %</Text></View></View>

          {/* Performance Chart Component */}
          <PerformanceChart subjects={data.assignedSubjects} /></View>

        {/* Student Activity Feed (Moved up after performance) */}
        <StudentActivity activities={data.recentActivity} />

        {/* Weak Topics */}
        <WeakTopics topics={data.weakTopics} />

        {/* Top Students */}
        <TopStudents students={data.topStudents} />

        {/* Underperforming Students */}
        <UnderperformingStudents students={data.underperformingStudents} /></ScrollView></SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 20, paddingBottom: 40 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  loadingText: { fontSize: 14, fontFamily: fontFamily.nunitoRegular },
  errorText: { fontSize: 14, fontFamily: fontFamily.nunitoSemiBold, textAlign: 'center' },
  header: { marginBottom: 4 },
  headerText: { gap: 4 },
  greeting: { fontSize: 24, fontFamily: fontFamily.nunitoBold },
  subtitle: { fontSize: 14, fontFamily: fontFamily.nunitoRegular },
  // Performance Card
  performanceCard: { borderRadius: 16, borderWidth: 1, padding: 20, gap: 20 },
  performanceHeader: { gap: 4 },
  performanceTitle: { fontSize: 18, fontFamily: fontFamily.nunitoBold },
  performanceSub: { fontSize: 12, fontFamily: fontFamily.nunitoRegular },
  legend: { flexDirection: 'row', gap: 16, marginBottom: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, fontFamily: fontFamily.nunitoBold },
  performanceList: { gap: 24, marginTop: 4 },
  performanceRow: { gap: 10 },
  performanceLabel: { fontSize: 14, fontFamily: fontFamily.nunitoBold },
  barGroup: { gap: 10 },
  barContainer: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barBackground: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  barPercent: { fontSize: 11, fontFamily: fontFamily.nunitoBold, width: 36, textAlign: 'right' },
  // Layout
  twoCol: { gap: 16 },
});


