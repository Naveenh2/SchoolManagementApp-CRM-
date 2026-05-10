import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { fontFamily } from '@core/theme/fonts';
import { fetchReports, type ReportRow, type ReportStudent } from '../api/teacher-dashboard.api';

function buildCSV(headers: string[], rows: string[][]): string {
  return [headers, ...rows]
    .map((row) => row.map((cell) => `"${cell}"`).join(','))
    .join('\n');
}

function ExportCard({
  title,
  description,
  icon,
  color,
  onPress,
  success,
}: {
  title: string;
  description: string;
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  color: string;
  onPress: () => void;
  success: boolean;
}) {
  const themeColors = useThemeColors();
  return (
    <View style={[cardStyles.card, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
      <View style={[cardStyles.iconBox, { backgroundColor: color + '20' }]}>
        <MaterialIcons name={icon} size={22} color={color} />
      </View>
      <Text style={[cardStyles.title, { color: themeColors.text }]}>{title}</Text>
      <Text style={[cardStyles.desc, { color: themeColors.textSecondary }]}>{description}</Text>
      <TouchableOpacity
        style={[
          cardStyles.btn,
          {
            backgroundColor: success ? '#10B98115' : themeColors.surface,
            borderColor: success ? '#10B981' : themeColors.border,
          },
        ]}
        onPress={onPress}
        activeOpacity={0.7}
      >
        <MaterialIcons
          name={success ? 'check-circle' : 'file-download'}
          size={16}
          color={success ? '#10B981' : themeColors.textSecondary}
        />
        <Text style={[cardStyles.btnText, { color: success ? '#10B981' : themeColors.text }]}>
          {success ? 'Downloaded!' : 'Download CSV'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const cardStyles = StyleSheet.create({
  card: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 10 },
  iconBox: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15, fontFamily: fontFamily.nunitoBold },
  desc: { fontSize: 13, fontFamily: fontFamily.nunitoRegular, lineHeight: 18 },
  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 10, borderRadius: 10, borderWidth: 1, marginTop: 4,
  },
  btnText: { fontSize: 13, fontFamily: fontFamily.nunitoSemiBold },
});

export default function ReportsScreen() {
  const themeColors = useThemeColors();
  const [reportData, setReportData] = useState<ReportRow[]>([]);
  const [students, setStudents] = useState<ReportStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shared, setShared] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      if (error) setError(null);
      const data = await fetchReports();
      setReportData(data.reportData);
      setStudents(data.students);
    } catch {
      setError('Failed to load reports.');
    } finally {
      setLoading(false);
    }
  }, [error]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const downloadCSV = useCallback(async (type: 'performance' | 'students' | 'heatmap') => {
    let csv = '';
    let filename = '';

    if (type === 'performance') {
      csv = buildCSV(
        ['Class', 'Subject', 'Avg Accuracy', 'Students Tracked'],
        reportData.map((r) => [`Class ${r.className}`, r.subjectName, `${r.avgAccuracy}%`, String(r.studentCount)])
      );
      filename = 'class_performance.csv';
    } else if (type === 'students') {
      csv = buildCSV(
        ['Student ID', 'Name', 'Login ID'],
        students.map((s) => [String(s.id), s.name, s.login_id])
      );
      filename = 'students_list.csv';
    } else {
      csv = buildCSV(
        ['Class', 'Subject', 'Accuracy'],
        reportData.map((r) => [`Class ${r.className}`, r.subjectName, `${r.avgAccuracy}%`])
      );
      filename = 'subject_heatmap.csv';
    }

    try {
      const fileUri = FileSystem.cacheDirectory + filename;
      await FileSystem.writeAsStringAsync(fileUri, csv, { encoding: 'utf8' });
      
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: `Download ${filename}`,
          UTI: 'public.comma-separated-values-text',
        });
        setShared(type);
        setTimeout(() => setShared(null), 2000);
      } else {
        Alert.alert('Download Error', 'Sharing/Saving is not available on this device');
      }
    } catch (err) {
      console.error('[Download CSV] Error:', err);
      Alert.alert('Download failed', 'Could not generate or save the report.');
    }
  }, [reportData, students]);

  if (loading) {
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
          <Text style={[styles.title, { color: themeColors.text }]}>Analytics & Reports</Text>
          <Text style={[styles.subtitle, { color: themeColors.textSecondary }]}>
            View performance insights and export data for your classes.
          </Text>
        </View>

        {error ? (
          <Text style={[styles.errorText, { color: themeColors.error }]}>{error}</Text>
        ) : (
          <>
            {/* Export Cards */}
            <ExportCard
              title="Class Performance CSV"
              description="Accuracy per class-subject with student counts."
              icon="bar-chart"
              color="#7C3AED"
              onPress={() => downloadCSV('performance')}
              success={shared === 'performance'}
            />
            <ExportCard
              title="Student List CSV"
              description="Full list of enrolled students with name and Login ID."
              icon="trending-up"
              color="#10B981"
              onPress={() => downloadCSV('students')}
              success={shared === 'students'}
            />
            <ExportCard
              title="Subject Heatmap CSV"
              description="Accuracy per subject across all your classes."
              icon="pie-chart"
              color="#3B82F6"
              onPress={() => downloadCSV('heatmap')}
              success={shared === 'heatmap'}
            />


          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  header: { gap: 4 },
  title: { fontSize: 22, fontFamily: fontFamily.nunitoBold },
  subtitle: { fontSize: 13, fontFamily: fontFamily.nunitoRegular, lineHeight: 18 },
  errorText: { fontSize: 14, fontFamily: fontFamily.nunitoSemiBold, textAlign: 'center' },
  tableCard: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  tableTitle: { fontSize: 15, fontFamily: fontFamily.nunitoBold, padding: 14, paddingBottom: 10 },
  tableHeader: {
    flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tableRow: {
    flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, alignItems: 'center',
  },
  thClass: { flex: 1 },
  thNum: { width: 70, textAlign: 'right', fontSize: 12, fontFamily: fontFamily.nunitoSemiBold },
  rowClass: { fontSize: 13, fontFamily: fontFamily.nunitoSemiBold },
  rowSubject: { fontSize: 11, fontFamily: fontFamily.nunitoRegular },
  accBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  accText: { fontSize: 12, fontFamily: fontFamily.nunitoBold },
});
