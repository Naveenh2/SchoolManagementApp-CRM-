/**
 * Main Tab Screen with Top Navbar + Sidebar Navigation
 * - No bottom nav bar (removed per design)
 * - Top navbar: hamburger | prepdha logo | search + avatar
 * - Sidebar: Dashboard, Learn, Dharani AI, Practice, Flashcard, Leaderboard, Notes
 */

import React, { useState, useCallback, useContext } from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useRoute, RouteProp } from '@react-navigation/native';
import { ThemeContext } from '@shared/context/ThemeContext';
import { useThemeColors } from '@core/hooks/useThemeColors';

import { TopNavBar, Sidebar } from '@navigation/index';
import { AvatarDropdown } from '@navigation/components/AvatarDropdown';
import type { NavTab, RootStackParamList } from '@navigation/types';
import { fontFamily } from '@core/theme/fonts';

// ── Existing screens ─────────────────────────────────────────────────────
import Dashboard from '@features/dashboard/screens/DashboardScreen';
import RevisionNotesScreen from '@features/revision/screens/RevisionNotesScreen';
import PracticeScreen from '@features/practice/screens/PracticeScreen';
import { ShopScreen } from '@features/shop/screens/ShopScreen';
import CalendarScreen from '@features/calendar/screens/CalendarScreen';
//import LearnScreen from '@features/learn/screens/LearnScreen';
import FlashcardScreen from '@features/flashcard/screens/FlashcardScreen';
import { DharaniChatScreen } from '@features/dharani-ai';

type Props = NativeStackScreenProps<RootStackParamList, 'MainTab'>;

// ─────────────────────────────── Placeholder screen ──────────────────────
function PlaceholderScreen({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  const themeColors = useThemeColors();
  
  return (
    <View style={[PlaceholderStyle.container, { backgroundColor: themeColors.background }]}>
      <Text style={PlaceholderStyle.icon}>{icon}</Text>
      <Text style={[PlaceholderStyle.title, { color: themeColors.text }]}>{title}</Text>
      <Text style={[PlaceholderStyle.desc, { color: themeColors.textSecondary }]}>{description}</Text>
      <View style={[PlaceholderStyle.badge, { backgroundColor: themeColors.tag }]}>
        <Text style={[PlaceholderStyle.badgeText, { color: themeColors.primary }]}>Coming Soon</Text>
      </View>
    </View>
  );
}

const PlaceholderStyle = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 12,
  },
  icon: { fontSize: 56 },
  title: {
    fontSize: 24,
    fontFamily: fontFamily.nunitoBold,
    textAlign: 'center',
  },
  desc: {
    fontSize: 15,
    fontFamily: fontFamily.nunitoRegular,
    textAlign: 'center',
    lineHeight: 22,
  },
  badge: {
    marginTop: 8,
    paddingVertical: 6,
    paddingHorizontal: 18,
    borderRadius: 20,
  },
  badgeText: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontWeight: '600',
    fontSize: 13,
  },
});

// ─────────────────────────────── Main Component ───────────────────────────
export default function MainTabScreen({ navigation }: Props) {
  const route = useRoute<RouteProp<RootStackParamList, 'MainTab'>>();
  const { isDark } = useContext(ThemeContext);
  const themeColors = useThemeColors();
  const [sidebarVisible, setSidebarVisible] = useState(false);

  // Derive activeTab from route params only
  const activeTab: NavTab = route.params?.tab ?? 'dashboard';

  const handleNavigate = useCallback((tab: NavTab) => {
    // Update route params instead of local state
    navigation.setParams({ tab });
    setSidebarVisible(false);
  }, [navigation]); 

  const toggleSidebar = useCallback(() => {
    setSidebarVisible(prev => !prev);
  }, []);

  const closeSidebar = useCallback(() => {
    setSidebarVisible(false);
  }, []);

  // ── Render active screen ────────────────────────────────────────────────
  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'learn': return ( <PlaceholderScreen icon="📚" title="Learn" description="Interactive lessons and topic mastery coming soon." /> );
      case 'dharani':
        return (
          <DharaniChatScreen />
        );
      case 'practice':
        return <PracticeScreen />;
      case 'flashcard':
        return <FlashcardScreen/>;
      case 'leaderboard':
        return (
          <PlaceholderScreen
            icon="🏆"
            title="Leaderboard"
            description="Compete with your peers and climb the rankings."
          />
        );
      case 'notes':
        return <RevisionNotesScreen />;
      case 'calendar':
        return <CalendarScreen />;
      case 'shop':
        return <ShopScreen />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: themeColors.background }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={isDark ? '#1E1E1E' : '#FFFFFF'}
      />

      {/* ── Top Navbar ─────────────────────────────────────────────────── */}
      <TopNavBar
        onMenuPress={toggleSidebar}
        onShopPress={() => handleNavigate('shop')}
        onCalendarPress={() => handleNavigate('calendar')}
      />

      {/* ── Screen Content ─────────────────────────────────────────────── */}
      <View style={styles.content}>
        {renderContent()}
      </View>

      {/* ── Avatar Dropdown ───────────────────────────────────────────── */}
      <AvatarDropdown
        onShopPress={() => handleNavigate('shop')}
        onCalendarPress={() => handleNavigate('calendar')}
      />

      {/* ── Slide-out Sidebar ──────────────────────────────────────────── */}
      <Sidebar
        visible={sidebarVisible}
        activeTab={activeTab}
        onClose={closeSidebar}
        onNavigate={handleNavigate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});