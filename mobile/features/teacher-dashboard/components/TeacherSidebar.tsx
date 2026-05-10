/**
 * Teacher/Principal Sidebar
 * Mirrors the student Sidebar but with teacher-specific nav items.
 */

import React, { useEffect, useCallback, useContext, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
  Easing,
  StatusBar,
  Platform,
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { AuthContext } from '@features/auth/context/AuthContext';
import type { TeacherNavTab } from '@navigation/types';

const { width: WINDOW_WIDTH } = Dimensions.get('window');
const SIDEBAR_WIDTH = Platform.OS === 'web' ? 280 : WINDOW_WIDTH * 0.75;
const STAGGER_DELAY = 45;

const TEACHER_NAV_ITEMS: { key: TeacherNavTab; label: string; icon: string; principalOnly?: boolean }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { key: 'students',  label: 'Students',  icon: 'people' },
  { key: 'books',     label: 'Books',     icon: 'menu-book' },
  { key: 'teachers',  label: 'Teachers',  icon: 'supervisor-account', principalOnly: true },
  { key: 'reports',   label: 'Reports',   icon: 'bar-chart' },
  { key: 'settings',  label: 'Settings',  icon: 'settings' },
];

interface TeacherSidebarProps {
  visible: boolean;
  activeTab: TeacherNavTab;
  onClose: () => void;
  onNavigate: (tab: TeacherNavTab) => void;
  isPrincipal?: boolean;
}

function AnimatedNavItem({
  item,
  active,
  onPress,
  entryAnim,
  themeColors,
}: {
  item: (typeof TEACHER_NAV_ITEMS)[0];
  active: boolean;
  onPress: () => void;
  entryAnim: Animated.Value;
  themeColors: ReturnType<typeof useThemeColors>;
}) {
  const pressScale = useMemo(() => new Animated.Value(1), []);

  const handlePressIn = () =>
    Animated.spring(pressScale, { toValue: 0.95, useNativeDriver: true, speed: 60 }).start();
  const handlePressOut = () =>
    Animated.spring(pressScale, { toValue: 1, useNativeDriver: true, speed: 30 }).start();

  return (
    <Animated.View
      style={[
        styles.itemWrapper,
        {
          opacity: entryAnim,
          transform: [
            { translateX: entryAnim.interpolate({ inputRange: [0, 1], outputRange: [-28, 0] }) },
            { scale: pressScale },
          ],
        },
      ]}
    >
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        {active ? (
          <LinearGradient
            colors={['#6C5CE7', '#7F5AF0']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.navItem, styles.activeItemShadow]}
          >
            <View style={styles.activeIconCircle}>
              <MaterialIcons
                name={item.icon as React.ComponentProps<typeof MaterialIcons>['name']}
                size={20}
                color="#FFFFFF"
              />
            </View>
            <Text style={[styles.navLabel, styles.navLabelActive]}>{item.label}</Text>
            <MaterialIcons name="chevron-right" size={18} color="rgba(255,255,255,0.6)" />
          </LinearGradient>
        ) : (
          <View style={[styles.navItem, styles.inactiveItem, { backgroundColor: themeColors.surface }]}>
            <View style={[styles.inactiveIconCircle, { backgroundColor: themeColors.border }]}>
              <MaterialIcons
                name={item.icon as React.ComponentProps<typeof MaterialIcons>['name']}
                size={20}
                color={themeColors.textSecondary}
              />
            </View>
            <Text style={[styles.navLabel, { color: themeColors.text }]}>{item.label}</Text>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

export function TeacherSidebar({ visible, activeTab, onClose, onNavigate, isPrincipal = false }: TeacherSidebarProps) {
  const insets = useSafeAreaInsets();
  const themeColors = useThemeColors();
  const authCtx = useContext(AuthContext);
  const user = authCtx?.user;

  const slideAnim = useMemo(() => new Animated.Value(-SIDEBAR_WIDTH), []);
  const overlayAnim = useMemo(() => new Animated.Value(0), []);
  const logoPulse = useMemo(() => new Animated.Value(1), []);
  const closeRotate = useMemo(() => new Animated.Value(0), []);
  const itemAnims = useMemo(() => TEACHER_NAV_ITEMS.map(() => new Animated.Value(0)), []);

  useEffect(() => {
    if (visible) {
      itemAnims.forEach((a) => a.setValue(0));
      closeRotate.setValue(0);

      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 70, friction: 12 }),
        Animated.timing(overlayAnim, { toValue: 1, duration: 260, easing: Easing.out(Easing.exp), useNativeDriver: true }),
        Animated.sequence([
          Animated.timing(logoPulse, { toValue: 1.06, duration: 180, useNativeDriver: true }),
          Animated.timing(logoPulse, { toValue: 1, duration: 180, useNativeDriver: true }),
        ]),
        Animated.timing(closeRotate, { toValue: 1, duration: 350, easing: Easing.out(Easing.back(1.5)), useNativeDriver: true }),
        Animated.stagger(STAGGER_DELAY, itemAnims.map((anim) =>
          Animated.spring(anim, { toValue: 1, useNativeDriver: true, tension: 80, friction: 10 })
        )),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: -SIDEBAR_WIDTH, duration: 220, easing: Easing.in(Easing.exp), useNativeDriver: true }),
        Animated.timing(overlayAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const handleNavPress = useCallback(
    (tab: TeacherNavTab) => { onNavigate(tab); onClose(); },
    [onNavigate, onClose]
  );

  const statusBarHeight = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0;
  const topPad = insets.top + statusBarHeight;

  if (!visible) return null;

  const closeSpin = closeRotate.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '0deg'] });
  const roleLabel = user?.role === 'principal' ? 'Principal' : 'Teacher';

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View style={[styles.backdrop, { opacity: overlayAnim }]} pointerEvents={visible ? 'auto' : 'none'}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} activeOpacity={1} />
      </Animated.View>

      <Animated.View
        style={[
          styles.sidebar,
          {
            transform: [{ translateX: slideAnim }],
            paddingTop: topPad,
            backgroundColor: themeColors.card,
            shadowColor: themeColors.shadow,
          },
        ]}
      >
        {/* Profile Header */}
        <View style={[styles.profileHeader, { borderBottomColor: themeColors.border }]}>
          <View style={[styles.avatarPlaceholder, { backgroundColor: '#7C3AED20', borderColor: '#7C3AED' }]}>
            <Text style={[styles.avatarInitial, { color: '#7C3AED' }]}>
              {user?.name?.charAt(0).toUpperCase() || '?'}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, { color: themeColors.text }]} numberOfLines={1}>
              {user?.name || roleLabel}
            </Text>
            <View style={[styles.rolePill, { backgroundColor: '#7C3AED20' }]}>
              <Text style={[styles.rolePillText, { color: '#7C3AED' }]}>{roleLabel}</Text>
            </View>
          </View>
        </View>

        {/* Header */}
        <View style={styles.header}>
          <Animated.View style={[styles.logoRow, { transform: [{ scale: logoPulse }] }]}>
            <Text style={[styles.menuTitle, { color: themeColors.text }]}>Menu</Text>
          </Animated.View>
          <Animated.View style={{ transform: [{ rotate: closeSpin }] }}>
            <TouchableOpacity style={[styles.closeBtn, { backgroundColor: themeColors.surface }]} onPress={onClose} activeOpacity={0.7}>
              <Ionicons name="close" size={20} color={themeColors.primary ?? '#7C3AED'} />
            </TouchableOpacity>
          </Animated.View>
        </View>

        <View style={[styles.divider, { backgroundColor: themeColors.border }]} />

        {/* Nav items */}
        <View style={styles.navContainer}>
          {TEACHER_NAV_ITEMS.filter((item) => !item.principalOnly || isPrincipal).map((item, index) => (
            <AnimatedNavItem
              key={item.key}
              item={item}
              active={activeTab === item.key}
              onPress={() => handleNavPress(item.key)}
              entryAnim={itemAnims[index]}
              themeColors={themeColors}
            />
          ))}
        </View>

        {/* Footer */}
        <View style={[styles.footer, { borderTopColor: themeColors.border }]}>
          <View style={[styles.footerDot, { backgroundColor: themeColors.primary ?? '#7C3AED' }]} />
          <Text style={[styles.footerText, { color: themeColors.textMuted }]}>prepdha © 2025</Text>
          <View style={[styles.footerDot, { backgroundColor: themeColors.primary ?? '#7C3AED' }]} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.32)', zIndex: 999 },
  sidebar: {
    position: 'absolute', left: 0, top: 0, bottom: 0, width: SIDEBAR_WIDTH,
    borderTopRightRadius: 28, borderBottomRightRadius: 28,
    paddingHorizontal: 14, paddingBottom: 24, zIndex: 1000,
    shadowOffset: { width: 6, height: 0 }, shadowOpacity: 0.14, shadowRadius: 20, elevation: 14,
  },
  profileHeader: {
    paddingHorizontal: 20, paddingVertical: 24, paddingTop: 8,
    flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1,
  },
  avatarPlaceholder: {
    width: 52, height: 52, borderRadius: 26,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2,
  },
  avatarInitial: { fontSize: 20, fontFamily: fontFamily.nunitoBold },
  profileInfo: { flex: 1, flexDirection: 'column', gap: 4 },
  profileName: { fontSize: 18, fontFamily: fontFamily.nunitoBold },
  rolePill: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  rolePillText: { fontSize: 11, fontFamily: fontFamily.nunitoSemiBold },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 18, paddingBottom: 14 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  menuTitle: { fontSize: 18, fontFamily: fontFamily.nunitoBold, letterSpacing: 0.3 },
  closeBtn: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  divider: { height: 1, marginBottom: 10, marginHorizontal: 2 },
  navContainer: { flex: 1 },
  itemWrapper: { marginVertical: 3 },
  navItem: { flexDirection: 'row', alignItems: 'center', height: 58, borderRadius: 14, paddingHorizontal: 14, gap: 12 },
  inactiveItem: {},
  activeItemShadow: { shadowColor: '#6C5CE7', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.38, shadowRadius: 10, elevation: 7 },
  activeIconCircle: { width: 34, height: 34, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  inactiveIconCircle: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  navLabel: { flex: 1, fontSize: 15, fontFamily: fontFamily.nunitoSemiBold },
  navLabelActive: { color: '#FFFFFF', fontFamily: fontFamily.nunitoBold, fontSize: 15 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, gap: 8, borderTopWidth: 1 },
  footerDot: { width: 4, height: 4, borderRadius: 2 },
  footerText: { fontSize: 12, fontFamily: fontFamily.nunitoRegular },
});
