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
import { fetchTeacherDetail } from '../api/teacher-dashboard.api';
import type { TeacherDashboardData } from '../types/dashboard.types';
import { StatsCards } from '../components/StatsCards';
import { DashboardFilters } from '../components/DashboardFilters';
import { TopStudents } from '../components/TopStudents';
import { UnderperformingStudents } from '../components/UnderperformingStudents';
import { WeakTopics } from '../components/WeakTopics';
import { StudentActivity } from '../components/StudentActivity';

interface Props {
  teacherId: number;
  teacherName: string;
  onBack: () => void;
}

export default function TeacherDetailScreen({ teacherId, teacherName, onBack }: Props) {
  const themeColors = useThemeColors();
  const [data, setData] = useState<TeacherDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedClassId, setSelectedClassId] = useState<number | undefined>(undefined);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | undefined>(undefined);

  const load = useCallback(async (classId?: number, subjectId?: number) => {
    try {
      setError(null);
      const result = await fetchTeacherDetail(teacherId, classId, subjectId);
      setData(result);
    } catch {
      setError('Failed to load teacher report.');
    }
  }, [teacherId]);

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

  const isFirstMount = React.useRef(true);
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      try {
        await load(selectedClassId, selectedSubjectId);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [selectedClassId, selectedSubjectId, load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load(selectedClassId, selectedSubjectId);
    setRefreshing(false);
  }, [load, selectedClassId, selectedSubjectId]);

  if (loading && !data) {
    return (
      <View style={[styles.centered, { backgroundColor: themeColors.background }]}>
        <ActivityIndicator size="large" color="#7C3AED" />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={[styles.centered, { backgroundColor: themeColors.background }]}>
        <Text style={[styles.errorText, { color: '#EF4444' }]}>{error}</Text>
      </View>
    );
  }

  if (!data) return null;

  const filterLabel =
    selectedClassId || selectedSubjectId
      ? [
        selectedClassId
          ? `Class ${data.uniqueClasses.find((c) => c.id === selectedClassId)?.name ?? selectedClassId}`
          : null,
        selectedSubjectId
          ? data.uniqueSubjects.find((s) => s.id === selectedSubjectId)?.name ?? `Subject ${selectedSubjectId}`
          : null,
      ]
        .filter(Boolean)
        .join(' · ')
      : null;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: themeColors.background }]} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7C3AED" colors={['#7C3AED']} />}
      >
        {/* Back */}
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.7}>
          <MaterialIcons name="arrow-back" size={20} color={themeColors.textSecondary} />
          <Text style={[styles.backText, { color: themeColors.textSecondary }]}>Back to Teachers</Text>
        </TouchableOpacity>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: themeColors.text }]}>
              Teacher Report: {data.teacherName}
            </Text>
            <Text style={[styles.subtitle, { color: themeColors.textSecondary }]}>
              {filterLabel
                ? `Showing: ${filterLabel}`
                : 'Overview of all classes and subjects assigned to this teacher.'}
            </Text>
          </View>
        </View>

        {/* Filters — always visible */}
        <DashboardFilters
          classes={data.uniqueClasses}
          subjects={data.uniqueSubjects}
          selectedClassId={selectedClassId}
          selectedSubjectId={selectedSubjectId}
          onClassChange={setSelectedClassId}
          onSubjectChange={setSelectedSubjectId}
        />

        {/* Stats */}
        <StatsCards
          totalEnrolledStudents={data.totalEnrolledStudents}
          totalClasses={data.uniqueClasses.length}
          totalSubjects={data.uniqueSubjects.length}
          averageAccuracy={data.overallAccuracy}
          activeStudentsToday={data.activeStudentsToday}
        />

        {/* Top & Underperforming */}
        <TopStudents students={data.topStudents} />
        <UnderperformingStudents students={data.underperformingStudents} />

        {/* Weak Topics */}
        <WeakTopics topics={data.weakTopics} />

        {/* Activity */}
        <StudentActivity activities={data.recentActivity} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  backText: { fontSize: 13, fontFamily: fontFamily.nunitoSemiBold },
  header: { gap: 4 },
  title: { fontSize: 20, fontFamily: fontFamily.nunitoBold },
  subtitle: { fontSize: 13, fontFamily: fontFamily.nunitoRegular, lineHeight: 18 },
  errorText: { fontSize: 14, fontFamily: fontFamily.nunitoSemiBold, textAlign: 'center' },
});
