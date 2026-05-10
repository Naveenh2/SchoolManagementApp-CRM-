import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { fontFamily } from '@core/theme/fonts';
import { fetchStudents, type StudentStat } from '../api/teacher-dashboard.api';

interface Props {
  onViewStudent: (studentId: number, studentName: string) => void;
}

type SortKey = 'name_asc' | 'name_desc' | 'accuracy_desc' | 'accuracy_asc' | 'progress_desc' | 'progress_asc';

function MetricCard({ label, value, icon, color, progress }: {
  label: string;
  value: string;
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  color: string;
  progress?: number;
}) {
  const themeColors = useThemeColors();
  return (
    <View style={[styles.metricCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
      <View style={styles.metricHeader}>
        <View style={styles.metricTextContent}>
          <Text style={[styles.metricLabel, { color: themeColors.textSecondary }]}>{label.toUpperCase()}</Text>
          <Text style={[styles.metricValue, { color: themeColors.text }]}>{value}</Text>
        </View>
        <View style={[styles.metricIconCircle, { backgroundColor: color + '15' }]}>
          <MaterialIcons name={icon} size={24} color={color} />
        </View>
      </View>
      {progress !== undefined && (
        <View style={[styles.metricBar, { backgroundColor: themeColors.border }]}>
          <View style={[styles.metricBarFill, { width: `${Math.min(progress, 100)}%`, backgroundColor: color }]} />
        </View>
      )}
    </View>
  );
}

function StudentRow({ student, onPress, themeColors }: {
  student: StudentStat;
  onPress: () => void;
  themeColors: ReturnType<typeof useThemeColors>;
}) {
  const accColor = student.accuracy < 50 ? '#EF4444' : student.accuracy < 80 ? '#F59E0B' : '#10B981';

  return (
    <View style={[styles.tableRow, { borderBottomColor: themeColors.border }]}>
      {/* Student Name & ID */}
      <View style={styles.colName}>
        <View style={[styles.avatar, { backgroundColor: '#F3F4F6' }]}>
          <Text style={[styles.avatarText, { color: '#374151' }]}>
            {student.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.nameBlock}>
          <Text style={[styles.rowName, { color: themeColors.text }]} numberOfLines={1}>
            {student.name}
          </Text>
          <Text style={[styles.rowSub, { color: themeColors.textSecondary }]} numberOfLines={1}>
            ID: {student.loginId}
          </Text>
        </View>
      </View>

      {/* Class */}
      <View style={styles.colClass}>
        {student.className && (
          <View style={[styles.classBadge, { backgroundColor: '#7C3AED10' }]}>
            <Text style={[styles.classBadgeText, { color: '#7C3AED' }]}>{student.className}</Text>
          </View>
        )}
      </View>

      {/* Progress */}
      <View style={styles.colProgress}>
        <View style={styles.rowMetric}>
          <View style={[styles.rowProgressBar, { backgroundColor: themeColors.border }]}>
            <View style={[styles.rowProgressFill, { width: `${Math.min(student.progress, 100)}%`, backgroundColor: themeColors.primary }]} />
          </View>
          <Text style={[styles.rowMetricText, { color: themeColors.textSecondary }]}>{student.progress}%</Text>
        </View>
      </View>

      {/* Accuracy */}
      <View style={styles.colAccuracy}>
        <View style={[styles.accBadge, { backgroundColor: accColor + '10' }]}>
          <Text style={[styles.accText, { color: accColor }]}>{student.accuracy.toFixed(1)}%</Text>
        </View>
      </View>

      {/* Action */}
      <View style={styles.colAction}>
        <TouchableOpacity onPress={onPress} style={styles.viewLink}>
          <Text style={styles.viewLinkText}>View Report</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function StudentsScreen({ onViewStudent }: Props) {
  const themeColors = useThemeColors();
  const [students, setStudents] = useState<StudentStat[]>([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [avgAccuracy, setAvgAccuracy] = useState(0);
  const [totalProgress, setTotalProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [scrollX, setScrollX] = useState(0);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async (q: string, p: number, append = false) => {
    try {
      setError(null);
      const data = await fetchStudents({ q, page: p });
      if (append) {
        setStudents(prev => [...prev, ...data.students]);
      } else {
        setStudents(data.students);
      }
      setTotalStudents(data.totalStudents);
      setAvgAccuracy(data.avgAccuracy);
      setTotalProgress(data.totalProgress);
      setTotalPages(data.totalPages);
    } catch {
      setError('Failed to load students.');
    }
  }, []);

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        await load('', 1, false);
      } finally {
        setLoading(false);
      }
    };

    fetchStudents();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setPage(1);
    await load(query, 1, false);
    setRefreshing(false);
  }, [load, query]);

  const onLoadMore = useCallback(async () => {
    if (loadingMore || page >= totalPages) return;
    setLoadingMore(true);
    const nextPage = page + 1;
    await load(query, nextPage, true);
    setPage(nextPage);
    setLoadingMore(false);
  }, [load, page, totalPages, loadingMore, query]);

  const onSearchChange = useCallback((text: string) => {
    setQuery(text);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setPage(1);
      setLoading(true);
      load(text, 1, false).finally(() => setLoading(false));
    }, 400);
  }, [load]);



  if (loading && students.length === 0) {
    return (
      <View style={[styles.centered, { backgroundColor: themeColors.background }]}>
        <ActivityIndicator size="large" color={themeColors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: themeColors.background }]} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={themeColors.primary} colors={[themeColors.primary]} />}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: themeColors.text }]}>Students</Text>
        </View>

        {/* Metrics */}
        <View style={styles.metricsContainer}>
          <MetricCard label="Overall Student Accuracy" value={`${avgAccuracy}%`} icon="pie-chart" color="#7C3AED" />
          <MetricCard label="Overall Student Progress" value={`${totalProgress}%`} icon="trending-up" color="#10B981" progress={totalProgress} />
        </View>

        {/* Responsive Data Table */}
        <View style={[styles.tableCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
          <View style={styles.tableHeader}>
            <View>
              <Text style={[styles.tableTitle, { color: themeColors.text }]}>All Enrolled Students</Text>
              <Text style={[styles.tableSubtitle, { color: themeColors.textSecondary }]}>{totalStudents} Total students</Text>
            </View>
          </View>

          {/* Search */}
          <View style={[styles.searchBox, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <MaterialIcons name="search" size={18} color={themeColors.textSecondary} />
            <TextInput
              style={[styles.searchInput, { color: themeColors.text }]}
              placeholder="Search by student name or ID..."
              placeholderTextColor={themeColors.textSecondary}
              value={query}
              onChangeText={onSearchChange}
            />
          </View>

          {/* Scroll Hint Indicator */}
          <View style={styles.scrollHint}>
            <MaterialIcons name="swipe" size={14} color={themeColors.textSecondary} />
            <Text style={[styles.scrollHintText, { color: themeColors.textSecondary }]}>
              Swipe horizontally to view all columns
            </Text>
          </View>

          {error ? (
            <Text style={[styles.errorText, { color: '#EF4444' }]}>{error}</Text>
          ) : (
            <View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                onScroll={(e) => {
                  const x = e.nativeEvent.contentOffset.x;
                  const contentWidth = e.nativeEvent.contentSize.width;
                  const layoutWidth = e.nativeEvent.layoutMeasurement.width;
                  setScrollX(x / (contentWidth - layoutWidth));
                }}
                scrollEventThrottle={16}
              >
                <View style={styles.tableContainer}>
                  {/* Table Header (Matching Web) */}
                  <View style={[styles.tableListHeader, { borderBottomColor: themeColors.border }]}>
                    <Text style={[styles.th, styles.colName, { color: themeColors.textSecondary }]}>Student Name</Text>
                    <Text style={[styles.th, styles.colClass, { color: themeColors.textSecondary }]}>Class</Text>
                    <Text style={[styles.th, styles.colProgress, { color: themeColors.textSecondary }]}>Overall Progress</Text>
                    <Text style={[styles.th, styles.colAccuracy, { color: themeColors.textSecondary, textAlign: 'center' }]}>Avg. Accuracy</Text>
                    <Text style={[styles.th, styles.colAction, { color: themeColors.textSecondary, textAlign: 'right' }]}>Actions</Text>
                  </View>

                  {/* Rows */}
                  <View style={styles.list}>
                    {students.map((student) => (
                      <StudentRow
                        key={student.id}
                        student={student}
                        onPress={() => onViewStudent(student.id, student.name)}
                        themeColors={themeColors}
                      />
                    ))}
                    {students.length === 0 && (
                      <Text style={[styles.emptyText, { color: themeColors.textSecondary }]}>No students found.</Text>
                    )}

                    {page < totalPages && (
                      <TouchableOpacity
                        style={styles.loadMoreBtn}
                        onPress={onLoadMore}
                        disabled={loadingMore}
                      >
                        {loadingMore ? (
                          <ActivityIndicator size="small" color="#7C3AED" />
                        ) : (
                          <Text style={styles.loadMoreText}>Load More</Text>
                        )}
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </ScrollView>

              {/* Custom Scrollbar (The "Bar" symbol) */}
              <View style={[styles.scrollTrack, { backgroundColor: themeColors.border }]}>
                <View
                  style={[
                    styles.scrollThumb,
                    {
                      backgroundColor: '#7C3AED',
                      left: `${scrollX * 70}%` // Thumb is 30% width, so it can move 70%
                    }
                  ]}
                />
              </View>
            </View>
          )}
        </View>
      </ScrollView>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  title: { fontSize: 24, fontFamily: fontFamily.nunitoBold },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  metricsContainer: { gap: 12 },
  metricCard: { borderRadius: 16, borderWidth: 1, padding: 20, gap: 12 },
  metricHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metricTextContent: { gap: 4 },
  metricLabel: { fontSize: 11, fontFamily: fontFamily.nunitoBold, letterSpacing: 0.5 },
  metricValue: { fontSize: 28, fontFamily: fontFamily.nunitoBold },
  metricIconCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  metricBar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  metricBarFill: { height: '100%', borderRadius: 3 },
  // Table Card
  tableCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 16 },
  tableHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tableTitle: { fontSize: 18, fontFamily: fontFamily.nunitoBold },
  tableSubtitle: { fontSize: 13, fontFamily: fontFamily.nunitoRegular, marginTop: 2 },
  searchBox: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, borderWidth: 1, gap: 8 },
  searchInput: { flex: 1, fontSize: 13, fontFamily: fontFamily.nunitoRegular },

  scrollHint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 4, marginBottom: -4, opacity: 0.8 },
  scrollHintText: { fontSize: 10, fontFamily: fontFamily.nunitoSemiBold, fontStyle: 'italic' },

  scrollTrack: { height: 4, width: 100, borderRadius: 2, alignSelf: 'center', marginTop: 12, overflow: 'hidden', position: 'relative' },
  scrollThumb: { height: '100%', width: '30%', borderRadius: 2, position: 'absolute' },

  tableContainer: { minWidth: 610 },
  tableListHeader: { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1 },
  th: { fontSize: 11, fontFamily: fontFamily.nunitoBold, textTransform: 'uppercase', letterSpacing: 0.5 },

  list: { gap: 0 },
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },

  colName: { width: 180, flexDirection: 'row', alignItems: 'center', gap: 10 },
  colClass: { width: 80 },
  colProgress: { width: 150 },
  colAccuracy: { width: 120, alignItems: 'center' },
  colAction: { width: 80, alignItems: 'flex-end' },

  avatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 14, fontFamily: fontFamily.nunitoBold },
  nameBlock: { flex: 1, gap: 1 },
  rowName: { fontSize: 13, fontFamily: fontFamily.nunitoBold },
  rowSub: { fontSize: 10, fontFamily: fontFamily.nunitoRegular },

  classBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start' },
  classBadgeText: { fontSize: 10, fontFamily: fontFamily.nunitoBold },

  rowMetric: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 10 },
  rowProgressBar: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' },
  rowProgressFill: { height: '100%' }, // backgroundColor set dynamically
  rowMetricText: { fontSize: 10, fontFamily: fontFamily.nunitoSemiBold, minWidth: 28 },

  accBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, minWidth: 50, alignItems: 'center' },
  accText: { fontSize: 11, fontFamily: fontFamily.nunitoBold },

  viewLink: { paddingVertical: 4 },
  viewLinkText: { fontSize: 12, color: '#7C3AED', fontFamily: fontFamily.nunitoBold },

  loadMoreBtn: { paddingVertical: 16, alignItems: 'center', justifyContent: 'center' },
  loadMoreText: { fontSize: 14, color: '#7C3AED', fontFamily: fontFamily.nunitoBold },
  errorText: { fontSize: 14, fontFamily: fontFamily.nunitoSemiBold, textAlign: 'center', padding: 20 },
  emptyText: { fontSize: 14, fontFamily: fontFamily.nunitoRegular, textAlign: 'center', padding: 20, width: 610 },
});
