import React, { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation, type NavigationProp } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { getDashboardData, DashboardData } from "@features/dashboard/api/dashboard.api";
import { useAuth } from "@core/hooks/useAuth";
import { fontFamily } from "@core/theme/fonts";
import { useThemeColors } from "@core/hooks/useThemeColors";
import { StreakPanel } from "@features/dashboard/components/StreakPanel";
import { FreezeLevelCards } from "@features/dashboard/components/FreezeLevelCards";
import { DailyActivityChart } from "@features/dashboard/components/DailyActivityChart";
import { SubjectFocusChart } from "@features/dashboard/components/SubjectFocusChart";
import { StatisticsPanel } from "@features/dashboard/components/StatisticsPanel";
import { TodayRevisionsSection } from "@features/dashboard/components/TodayRevisionsSection";
import { BacklogSection } from "@features/dashboard/components/BacklogSection";
import { WeakTopicsSection } from "@features/dashboard/components/WeakTopicsSection";
import { SubjectPerformanceChart } from "@features/dashboard/components/SubjectPerformanceChart";
import { TrophiesPanel } from "@features/dashboard/components/TrophiesPanel";
import { DashboardTourStep, DashboardTourProvider, dashboardTourSteps, useDashboardTour } from "@features/dashboard/components/DashboardTourStep";

// ─── Inner Dashboard Content with Tour Scroll Integration ─────────────────────
function DashboardContent({
  data,
  refreshing,
  onRefresh,
  theme,
  displayName,
  error,
  setShowTour,
}: {
  data: DashboardData | null;
  refreshing: boolean;
  onRefresh: () => void;
  theme: ReturnType<typeof useThemeColors>;
  displayName: string;
  error: string | null;
  setShowTour: (show: boolean) => void;
}) {
  const scrollViewRef = useRef<ScrollView>(null);
  const { registerScrollCallback } = useDashboardTour();

  // Register scroll callback for tour steps
  React.useEffect(() => {
    const unregister = registerScrollCallback((y: number) => {
      scrollViewRef.current?.scrollTo({ y, animated: true });
    });
    return unregister;
  }, [registerScrollCallback]);

  return (
    <ScrollView
      ref={scrollViewRef}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
      }
      contentContainerStyle={styles.scrollContent}
    >
      {/* Error banner */}
      {error ? (
        <View style={[styles.errorBanner, { backgroundColor: theme.background === '#0F0F1A' ? '#3A2A2A' : '#FFFBEB', borderBottomColor: theme.background === '#0F0F1A' ? '#5A3A3A' : '#FDE68A' }]}>
          <Ionicons name="warning-outline" size={14} color={theme.warning} />
          <Text style={[styles.errorText, { color: theme.warning }]}>{error}</Text>
        </View>
      ) : null}

      {/* Tour help button */}
      <TouchableOpacity onPress={() => setShowTour(true)} style={styles.tourButton}>
        <Ionicons name="help-circle-outline" size={20} color={theme.primary} />
        <Text style={[styles.tourButtonText, { color: theme.primary }]}>Take a Tour</Text>
      </TouchableOpacity>

      {/* Welcome */}
      <Text style={[styles.welcomeText, { color: theme.text }]}>Welcome {displayName},</Text>

      {/* Streak Panel */}
      <DashboardTourStep target="Streak">
        {data && (
          <StreakPanel
            streak={data.student.streak}
            longestStreak={data.student.longestStreak}
            lastActiveDate={data.student.lastActiveDate}
            streakFreeze={data.student.streakFreeze}
            missingDays={data.student.missingDays}
            pendingMissingDays={data.student.pendingMissingDays}
            recoverableStreak={data.student.recoverableStreak}
            totalXp={data.stats.totalXp}
          />
        )}
      </DashboardTourStep>

      {/* Freeze + Trophies Row */}
      <View style={styles.topRow}>
        <DashboardTourStep target="Freezes" style={styles.topRowItem}>
          {data && (
            <FreezeLevelCards
              streakFreeze={data.student.streakFreeze}
              missingDays={data.student.missingDays}
              totalXp={data.stats.totalXp}
              currentStreak={data.student.streak}
              longestStreak={data.student.longestStreak}
              pendingMissingDays={data.student.pendingMissingDays}
              recoverableStreak={data.student.recoverableStreak}
            />
          )}
        </DashboardTourStep>

        <DashboardTourStep target="Trophies" style={styles.topRowItem}>
          {data && (
            <TrophiesPanel
              currentLevel={data.level.level}
              levelTitle={data.level.title}
              nextTitle={data.level.nextTitle}
              requiredForNext={data.level.requiredForNext}
            />
          )}
        </DashboardTourStep>
      </View>

      {/* Daily Activity */}
      <DashboardTourStep target="DailyActivity" style={styles.topRowItem}>
      <View style={styles.sectionHeaderRow}>
        <SectionHeader title="Daily Activity" theme={theme} />
        <Text style={[styles.sectionSub, { color: theme.textMuted }]}>Last 14 days</Text>
      </View>
      {data && <DailyActivityChart data={data.activityData} />}
      </DashboardTourStep>

      {/* Subject Focus */}
      <DashboardTourStep target="SubjectFocus" style={styles.topRowItem}>
        <SectionHeader title="Subject Focus" theme={theme} />
        {data && <SubjectFocusChart data={data.subjectFocus} />}
      </DashboardTourStep>

      {/* Statistics */}
      <DashboardTourStep target="Statistics">
        <SectionHeader title="Statistics" theme={theme} />
        {data && (
          <StatisticsPanel
            overallProgress={data.stats.overallProgress}
            overallAccuracy={data.stats.overallAccuracy}
            totalXp={data.stats.totalXp}
          />
        )}
      </DashboardTourStep>

      {/* Today's Revisions */}
      <DashboardTourStep target="TodayRevisions">
        <SectionHeader title="Today's Revisions" count={data?.todayRevisions?.length ?? 0} theme={theme} />
        {data && <TodayRevisionsSection items={data.todayRevisions} />}
      </DashboardTourStep>

      {/* Backlogs */}
      <DashboardTourStep target="Backlogs">
        <SectionHeader title="Backlogs" count={data?.backlogs?.length ?? 0} theme={theme} />
        {data && <BacklogSection items={data.backlogs} />}
      </DashboardTourStep>

      {/* Weak Topics */}
      <DashboardTourStep target="WeakTopics">
        <SectionHeader title="Weak Topics" theme={theme} />
        {data && <WeakTopicsSection topics={data.weakTopics} />}
      </DashboardTourStep>

      {/* Subject-wise Performance */}
      <SectionHeader title="Subject-wise Performance" theme={theme} />
      <DashboardTourStep target="SubjectPerformance" placement="top">
        {data && <SubjectPerformanceChart data={data.subjectPerformance} />}
      </DashboardTourStep>

      {/* Bottom padding */}
      <View style={{ height: 16 }} />
    </ScrollView>
  );
}

// ─── Main screen ─────────────────────────────────────────────────────────────
export default function DashboardScreen() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showTour, setShowTour] = useState(false);
  const { user } = useAuth();
  const navigation = useNavigation<NavigationProp<Record<string, unknown>>>();
  const theme = useThemeColors();

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const result = await getDashboardData();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
  }, [fetchData]);

  if (loading && !data) {
    return (
      <SafeAreaView style={[styles.centerContainer, { backgroundColor: theme.background }]} edges={["left", "right", "bottom"]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={{ fontFamily: fontFamily.nunitoSemiBold, fontSize: 14, color: theme.primary }}>Loading Dashboard...</Text>
      </SafeAreaView>
    );
  }

  const displayName = data?.student?.name || user?.name || "Student";

  return (
    <DashboardTourProvider steps={dashboardTourSteps} initialShowTour={showTour} onTourEnd={() => setShowTour(false)}>
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={["left", "right", "bottom"]}>
        <StatusBar style={theme.background === '#0F0F1A' ? 'light' : 'dark'} backgroundColor={theme.background} />
        <DashboardContent
          data={data}
          refreshing={refreshing}
          onRefresh={onRefresh}
          theme={theme}
          displayName={displayName}
          error={error}
          setShowTour={setShowTour}
        />
      </SafeAreaView>
    </DashboardTourProvider>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────
function SectionHeader({ title, count, theme }: { title: string; count?: number; theme: ReturnType<typeof useThemeColors> }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
      {count !== undefined && (
        <View style={[styles.countBadge, { backgroundColor: theme.tag }]}>
          <Text style={[styles.countText, { color: theme.textMuted }]}>{count}</Text>
        </View>
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },

  scrollContent: { paddingTop: 2 },
  welcomeText: {
    fontFamily: fontFamily.nunitoExtraBold,
    fontSize: 24,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 10,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 0,
    paddingBottom: -0.1,
  },
  sectionTitle: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 16,
  },
  countBadge: {
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 1,
  },
  countText: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 12,
  },
  sectionSub: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 12,
    marginTop: 0,
    marginBottom: 0,
  },

  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    marginBottom: 4,
  },
  errorText: {
    fontFamily: fontFamily.nunitoRegular,
    fontSize: 12,
    flex: 1,
  },

  tourButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignSelf: "flex-start",
  },
  tourButtonText: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 13,
  },
  topRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 0,
    marginBottom: 4,
  },
  topRowItem: {
    flex: 1,
    minWidth: 0,
  },
});