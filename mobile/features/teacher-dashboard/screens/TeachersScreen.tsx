import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { fontFamily } from '@core/theme/fonts';
import { fetchTeachers, type TeacherStat } from '../api/teacher-dashboard.api';

interface Props {
  onViewTeacher: (teacherId: number, teacherName: string) => void;
}

type SortKey = 'name_asc' | 'name_desc' | 'accuracy_desc' | 'progress_desc';

function TeacherRow({ teacher, onPress, themeColors }: {
  teacher: TeacherStat;
  onPress: () => void;
  themeColors: ReturnType<typeof useThemeColors>;
}) {
  const accColor = teacher.accuracy < 50 ? '#EF4444' : teacher.accuracy < 80 ? '#F59E0B' : '#10B981';
  return (
    <TouchableOpacity
      style={[styles.row, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.avatar, { backgroundColor: '#0EA5E920' }]}>
        <Text style={[styles.avatarText, { color: '#0EA5E9' }]}>
          {teacher.name.charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.rowInfo}>
        <Text style={[styles.rowName, { color: themeColors.text }]} numberOfLines={1}>{teacher.name}</Text>
        <Text style={[styles.rowSub, { color: themeColors.textSecondary }]}>ID: {teacher.loginId}</Text>
        <View style={styles.progressRow}>
          <View style={[styles.progressBar, { backgroundColor: themeColors.border }]}>
            <View style={[styles.progressFill, { width: `${Math.min(teacher.progress, 100)}%` }]} />
          </View>
          <Text style={[styles.progressText, { color: themeColors.textSecondary }]}>{teacher.progress}%</Text>
        </View>
      </View>
      <View style={[styles.accBadge, { backgroundColor: accColor + '20' }]}>
        <Text style={[styles.accText, { color: accColor }]}>{teacher.accuracy}%</Text>
      </View>
      <MaterialIcons name="chevron-right" size={18} color={themeColors.textSecondary} />
    </TouchableOpacity>
  );
}

export default function TeachersScreen({ onViewTeacher }: Props) {
  const themeColors = useThemeColors();
  const [teachers, setTeachers] = useState<TeacherStat[]>([]);
  const [totalTeachers, setTotalTeachers] = useState(0);
  const [avgAccuracy, setAvgAccuracy] = useState(0);
  const [totalProgress, setTotalProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('name_asc');
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async (q: string, s: SortKey) => {
    try {
      setError(null);
      const data = await fetchTeachers({ q, sort: s });
      setTeachers(data.teachers);
      setTotalTeachers(data.totalTeachers);
      setAvgAccuracy(data.avgAccuracy);
      setTotalProgress(data.totalProgress);
    } catch {
      setError('Failed to load teachers.');
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    load('', 'name_asc').finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load(query, sort);
    setRefreshing(false);
  }, [load, query, sort]);

  const onSearchChange = useCallback((text: string) => {
    setQuery(text);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setLoading(true);
      load(text, sort).finally(() => setLoading(false));
    }, 400);
  }, [load, sort]);

  const onSortChange = useCallback((s: SortKey) => {
    setSort(s);
    setLoading(true);
    load(query, s).finally(() => setLoading(false));
  }, [load, query]);

  const SORT_OPTIONS: { key: SortKey; label: string }[] = [
    { key: 'name_asc', label: 'Name A-Z' },
    { key: 'accuracy_desc', label: 'Accuracy ↓' },
    { key: 'progress_desc', label: 'Progress ↓' },
  ];

  if (loading && teachers.length === 0) {
    return (
      <View style={[styles.centered, { backgroundColor: themeColors.background }]}>
        <ActivityIndicator size="large" color="#7C3AED" />
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: themeColors.background }]} edges={['bottom']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: themeColors.text }]}>School Teachers</Text>
        <Text style={[styles.subtitle, { color: themeColors.textSecondary }]}>{totalTeachers} teachers</Text>
      </View>

      {/* Metrics */}
      <View style={styles.metrics}>
        <View style={[styles.metricCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
          <Text style={[styles.metricValue, { color: themeColors.text }]}>{avgAccuracy.toFixed(1)}%</Text>
          <Text style={[styles.metricLabel, { color: themeColors.textSecondary }]}>Overall Class Accuracy</Text>
        </View>
        <View style={[styles.metricCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
          <Text style={[styles.metricValue, { color: themeColors.text }]}>{totalProgress.toFixed(1)}%</Text>
          <Text style={[styles.metricLabel, { color: themeColors.textSecondary }]}>Overall Class Progress</Text>
        </View>
      </View>

      {/* Search */}
      <View style={[styles.searchBar, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
        <MaterialIcons name="search" size={18} color={themeColors.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: themeColors.text }]}
          placeholder="Search by name or ID..."
          placeholderTextColor={themeColors.textSecondary}
          value={query}
          onChangeText={onSearchChange}
          autoCorrect={false}
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => onSearchChange('')}>
            <MaterialIcons name="close" size={16} color={themeColors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Sort chips */}
      <View style={styles.sortRow}>
        {SORT_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.key}
            style={[
              styles.sortChip,
              {
                backgroundColor: sort === opt.key ? '#7C3AED' : themeColors.surface,
                borderColor: sort === opt.key ? '#7C3AED' : themeColors.border,
              },
            ]}
            onPress={() => onSortChange(opt.key)}
            activeOpacity={0.7}
          >
            <Text style={[styles.sortChipText, { color: sort === opt.key ? '#fff' : themeColors.textSecondary }]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {error ? (
        <View style={styles.centered}>
          <Text style={[styles.errorText, { color: '#EF4444' }]}>{error}</Text>
        </View>
      ) : (
        <FlatList
          data={teachers}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <TeacherRow
              teacher={item}
              onPress={() => onViewTeacher(item.id, item.name)}
              themeColors={themeColors}
            />
          )}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7C3AED" colors={['#7C3AED']} />
          }
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={[styles.emptyText, { color: themeColors.textSecondary }]}>No teachers found.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  header: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  title: { fontSize: 22, fontFamily: fontFamily.nunitoBold },
  subtitle: { fontSize: 13, fontFamily: fontFamily.nunitoRegular, marginTop: 2 },
  metrics: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 12 },
  metricCard: { flex: 1, borderRadius: 12, borderWidth: 1, padding: 12, gap: 4 },
  metricValue: { fontSize: 20, fontFamily: fontFamily.nunitoBold },
  metricLabel: { fontSize: 11, fontFamily: fontFamily.nunitoRegular },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginHorizontal: 16, marginBottom: 10,
    borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: fontFamily.nunitoRegular, paddingVertical: 0 },
  sortRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 10 },
  sortChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  sortChipText: { fontSize: 12, fontFamily: fontFamily.nunitoSemiBold },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 8 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderRadius: 12, borderWidth: 1, padding: 12,
  },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarText: { fontSize: 16, fontFamily: fontFamily.nunitoBold },
  rowInfo: { flex: 1, gap: 3 },
  rowName: { fontSize: 14, fontFamily: fontFamily.nunitoSemiBold },
  rowSub: { fontSize: 11, fontFamily: fontFamily.nunitoRegular },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  progressBar: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2, backgroundColor: '#0EA5E9' },
  progressText: { fontSize: 10, fontFamily: fontFamily.nunitoSemiBold, width: 28, textAlign: 'right' },
  accBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  accText: { fontSize: 12, fontFamily: fontFamily.nunitoBold },
  errorText: { fontSize: 14, fontFamily: fontFamily.nunitoSemiBold, textAlign: 'center' },
  emptyText: { fontSize: 14, fontFamily: fontFamily.nunitoRegular },
});
