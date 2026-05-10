/**
 * Teacher/Principal Main Tab Screen
 *
 * Handles all navigation for teacher and principal roles:
 *   Dashboard → main dashboard
 *   Students  → list → student detail
 *   Teachers  → list → teacher detail  (principal only)
 *   Reports   → reports + CSV export
 *   Settings  → profile / account info
 */

import React, { useState, useCallback, useContext } from 'react';
import { View, StyleSheet, StatusBar } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useRoute, RouteProp } from '@react-navigation/native';
import { ThemeContext } from '@shared/context/ThemeContext';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { AuthContext } from '@features/auth/context/AuthContext';

import { TopNavBar } from '@navigation/TopNavBar';
import { TeacherSidebar } from '../components/TeacherSidebar';
import type { TeacherNavTab, RootStackParamList } from '@navigation/types';
import TeacherDashboardScreen from './TeacherDashboardScreen';
import StudentsScreen from './StudentsScreen';
import StudentDetailScreen from './StudentDetailScreen';
import TeachersScreen from './TeachersScreen';
import TeacherDetailScreen from './TeacherDetailScreen';
import ReportsScreen from './ReportsScreen';
import SettingsScreen from './SettingsScreen';
import BooksScreen from './BooksScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'TeacherMainTab'>;

// Sub-navigation state for drill-down within a tab
type SubView =
  | { type: 'none' }
  | { type: 'studentDetail'; studentId: number; studentName: string }
  | { type: 'teacherDetail'; teacherId: number; teacherName: string };

export default function TeacherMainTabScreen({ navigation }: Props) {
  const route = useRoute<RouteProp<RootStackParamList, 'TeacherMainTab'>>();
  const { isDark } = useContext(ThemeContext);
  const themeColors = useThemeColors();
  const authCtx = useContext(AuthContext);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [subView, setSubView] = useState<SubView>({ type: 'none' });

  const activeTab: TeacherNavTab = route.params?.tab ?? 'dashboard';
  const isPrincipal = authCtx?.user?.role === 'principal';

  const handleNavigate = useCallback(
    (tab: TeacherNavTab) => {
      navigation.setParams({ tab });
      setSidebarVisible(false);
      setSubView({ type: 'none' }); // reset drill-down when switching tabs
    },
    [navigation]
  );

  const toggleSidebar = useCallback(() => setSidebarVisible((prev) => !prev), []);
  const closeSidebar = useCallback(() => setSidebarVisible(false), []);

  // ── Sub-navigation handlers ──────────────────────────────────────────────
  const handleViewStudent = useCallback((studentId: number, studentName: string) => {
    setSubView({ type: 'studentDetail', studentId, studentName });
  }, []);

  const handleViewTeacher = useCallback((teacherId: number, teacherName: string) => {
    setSubView({ type: 'teacherDetail', teacherId, teacherName });
  }, []);

  const handleBack = useCallback(() => {
    setSubView({ type: 'none' });
  }, []);

  // ── Render active content ────────────────────────────────────────────────
  const renderContent = () => {
    // Handle drill-down views first (they overlay the tab)
    if (subView.type === 'studentDetail') {
      return (
        <StudentDetailScreen
          studentId={subView.studentId}
          studentName={subView.studentName}
          onBack={handleBack}
        />
      );
    }

    if (subView.type === 'teacherDetail') {
      return (
        <TeacherDetailScreen
          teacherId={subView.teacherId}
          teacherName={subView.teacherName}
          onBack={handleBack}
        />
      );
    }

    // Normal tab content
    switch (activeTab) {
      case 'dashboard':
        return <TeacherDashboardScreen />;
      case 'students':
        return <StudentsScreen onViewStudent={handleViewStudent} />;
      case 'books':
        return <BooksScreen />;
      case 'teachers':
        // Only principals see this tab; TeacherSidebar already hides it for teachers
        return isPrincipal ? (
          <TeachersScreen onViewTeacher={handleViewTeacher} />
        ) : (
          <TeacherDashboardScreen />
        );
      case 'reports':
        return <ReportsScreen />;
      case 'settings':
        return <SettingsScreen />;
      default:
        return <TeacherDashboardScreen />;
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: themeColors.background }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={isDark ? '#1E1E1E' : '#FFFFFF'}
      />

      <TopNavBar onMenuPress={toggleSidebar} />

      <View style={styles.content}>{renderContent()}</View>

      <TeacherSidebar
        visible={sidebarVisible}
        activeTab={activeTab}
        onClose={closeSidebar}
        onNavigate={handleNavigate}
        isPrincipal={isPrincipal}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1 },
});
