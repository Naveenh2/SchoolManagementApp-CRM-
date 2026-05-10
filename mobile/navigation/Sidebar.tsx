/**
 * Mobile Sidebar Component
 *
 * Animations:
 *  • Sidebar slides in from left (spring) + backdrop fades in
 *  • Each menu item staggers in with translateX + opacity on open
 *  • Active item: LinearGradient (#6C5CE7 → #7F5AF0) with purple glow
 *  • Logo area pulses subtly on open
 *  • Close button has a gentle rotate animation
 */


import React, { useEffect, useCallback, useState, useContext, useMemo, useRef } from 'react';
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
  Image,
  ActivityIndicator,
} from 'react-native';

import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { fontFamily } from '@core/theme/fonts';
import { colors } from '@core/theme/colors';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { shopApi } from '@features/shop/api/shop.api';
import { AuthContext } from '@features/auth/context/AuthContext';

import { useAvatar } from '@features/shop/context/AvatarContext';
import type { NavTab } from './types';


const { width: WINDOW_WIDTH } = Dimensions.get('window');
const SIDEBAR_WIDTH = Platform.OS === 'web' ? 280 : WINDOW_WIDTH * 0.75;
const STAGGER_DELAY = 45; // ms between each item animation

// ── Menu items ───────────────────────────────────────────────────────────────
const NAV_ITEMS: { key: NavTab; label: string; icon: string }[] = [
  { key: 'dashboard',    label: 'Dashboard',  icon: 'dashboard' },
  { key: 'learn',        label: 'Learn',       icon: 'menu-book' },
  { key: 'dharani',      label: 'Dharani AI',  icon: 'auto-awesome' },
  { key: 'practice',    label: 'Practice',    icon: 'fitness-center' },
  { key: 'flashcard',   label: 'Flashcard',   icon: 'style' },
  { key: 'leaderboard', label: 'Leaderboard', icon: 'leaderboard' },
  { key: 'notes',       label: 'Notes',       icon: 'sticky-note-2' },
];

interface SidebarProps {
  visible: boolean;
  activeTab: NavTab;
  onClose: () => void;
  onNavigate: (tab: NavTab) => void;
}

// ── Per-item animated row ────────────────────────────────────────────────────
function AnimatedNavItem({
  item,
  active,
  onPress,
  entryAnim,
  themeColors,
}: {
  item: typeof NAV_ITEMS[0];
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
            {
              translateX: entryAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [-28, 0],
              }),
            },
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
              <MaterialIcons name={item.icon as unknown as React.ComponentProps<typeof MaterialIcons>['name']} size={20} color="#FFFFFF" />
            </View>
            <Text style={[styles.navLabel, styles.navLabelActive]}>{item.label}</Text>
            <MaterialIcons name="chevron-right" size={18} color="rgba(255,255,255,0.6)" />
          </LinearGradient>
        ) : (
          <View style={[styles.navItem, styles.inactiveItem, { backgroundColor: themeColors.surface }]}>
            <View style={[styles.inactiveIconCircle, { backgroundColor: themeColors.border }]}>
              <MaterialIcons name={item.icon as unknown as React.ComponentProps<typeof MaterialIcons>['name']} size={20} color={themeColors.textSecondary} />
            </View>
            <Text style={[styles.navLabel, { color: themeColors.text }]} >{item.label}</Text>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

// ── Main Sidebar ─────────────────────────────────────────────────────────────
export function Sidebar({ visible, activeTab, onClose, onNavigate }: SidebarProps) {
  const insets = useSafeAreaInsets();
  const themeColors = useThemeColors();
  const authCtx = useContext(AuthContext);
  const user = authCtx?.user;


  const { avatarUrl, isLoading: avatarLoading } = useAvatar();
  const [xp, setXp] = useState(0);
  const [xpLoading, setXpLoading] = useState(false);

  // Fetch XP when user changes
  useEffect(() => {
    const userId = user?.userId;
    const schoolId = user?.schoolId || 1;
    
    if (!userId) {
      setXp(0);
      return;
    }

    let cancelled = false;
    setXpLoading(true);
    shopApi.getStudentXp(userId, schoolId)
      .then((xpAmount) => {
        if (!cancelled) setXp(xpAmount);
      })
      .catch((err) => console.warn('XP fetch failed:', err))
      .finally(() => {
        if (!cancelled) setXpLoading(false);
      });

    return () => { cancelled = true; };
  }, [user?.userId, user?.schoolId]);

// Drawer + overlay
  const slideAnim   = useMemo(() => new Animated.Value(-SIDEBAR_WIDTH), []);
  const overlayAnim = useMemo(() => new Animated.Value(0), []);

  // Logo pulse
  const logoPulse = useMemo(() => new Animated.Value(1), []);

  // Close button rotation
  const closeRotate = useMemo(() => new Animated.Value(0), []);

  // Staggered item anims
  const itemAnims = useMemo(() => NAV_ITEMS.map(() => new Animated.Value(0)), []);
  
  // Track if animation is running to prevent conflicts from rapid open/close
  const isAnimatingRef = useRef(false);

  // ── Open / close animation ───────────────────────────────────────────────
  useEffect(() => {
    // Prevent animation conflicts if already running
    if (isAnimatingRef.current && visible) return;
    isAnimatingRef.current = true;
    
    if (visible) {
      // Reset items for stagger re-entry
      itemAnims.forEach(a => a.setValue(0));
      closeRotate.setValue(0);

      Animated.parallel([
        // Slide in
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          tension: 70,
          friction: 12,
        }),
        // Overlay
        Animated.timing(overlayAnim, {
          toValue: 1,
          duration: 260,
          easing: Easing.out(Easing.exp),
          useNativeDriver: true,
        }),
        // Logo pulse on open
        Animated.sequence([
          Animated.timing(logoPulse, { toValue: 1.06, duration: 180, useNativeDriver: true }),
          Animated.timing(logoPulse, { toValue: 1, duration: 180, useNativeDriver: true }),
        ]),
        // Close button spins in
        Animated.timing(closeRotate, {
          toValue: 1,
          duration: 350,
          easing: Easing.out(Easing.back(1.5)),
          useNativeDriver: true,
        }),
        // Staggered menu items
        Animated.stagger(
          STAGGER_DELAY,
          itemAnims.map(anim =>
            Animated.spring(anim, {
              toValue: 1,
              useNativeDriver: true,
              tension: 80,
              friction: 10,
            })
          )
        ),
      ]).start(() => {
        isAnimatingRef.current = false;
      });
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -SIDEBAR_WIDTH,
          duration: 220,
          easing: Easing.in(Easing.exp),
          useNativeDriver: true,
        }),
        Animated.timing(overlayAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start(() => {
        isAnimatingRef.current = false;
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // ── All derived values + callbacks MUST be above any conditional return ──
  const handleNavPress = useCallback(
    (tab: NavTab) => {
      onNavigate(tab);
      onClose();
    },
    [onNavigate, onClose]
  );

  const statusBarHeight = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0;
  const topPad = insets.top + statusBarHeight;

  // Guard: hide completely when fully off-screen (no early return — hooks already called)
  // Note: isHidden check removed to avoid reading ref.current during render;
  // sidebar is visually off-screen via translateX animation regardless.
  if (!visible) return null;

  const closeSpin = closeRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '0deg'],
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">

      {/* ── Backdrop ─────────────────────────────────────────────────────── */}
      <Animated.View
        style={[styles.backdrop, { opacity: overlayAnim }]}
        pointerEvents={visible ? 'auto' : 'none'}
      >
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} activeOpacity={1} />
      </Animated.View>

      {/* ── Drawer ───────────────────────────────────────────────────────── */}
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
        {/* ── Student Profile Header ────────────────────────── */}
        <View style={[styles.profileHeader, { borderBottomColor: themeColors.border }]}>
          <View style={[styles.avatarContainer, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            {avatarLoading ? (
              <View style={styles.avatarPlaceholder}>
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            ) : avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.profileAvatar} />
            ) : (
              <View style={[styles.avatarPlaceholder, { backgroundColor: themeColors.surface, borderColor: themeColors.primary }]}>
                <Text style={[styles.avatarInitial, { color: themeColors.primary }]}>
                  {user?.name?.charAt(0).toUpperCase() || '?'}
                </Text>
              </View>
            )}
          </View>
          
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, { color: themeColors.text }]} numberOfLines={1}>
              {user?.name || 'Student'}
            </Text>
            <View style={styles.xpRow}>
              <MaterialIcons name="star" size={14} color={colors.warning} />
              <Text style={styles.xpText}>
                {xpLoading ? '...' : xp.toLocaleString()}
              </Text>
            </View>
          </View>
        </View>

        {/* ── Header ───────────────────────────────────────────────────── */}
        <View style={styles.header}>
          {/* Logo area with pulse */}
          <Animated.View style={[styles.logoRow, { transform: [{ scale: logoPulse }] }]}>
            <Text style={[styles.menuTitle, { color: themeColors.text }]}>Menu</Text>
          </Animated.View>

          {/* Close button with rotation */}
          <Animated.View style={{ transform: [{ rotate: closeSpin }] }}>
            <TouchableOpacity style={[styles.closeBtn, { backgroundColor: themeColors.surface }]} onPress={onClose} activeOpacity={0.7}>
              <Ionicons name="close" size={20} color={themeColors.primary} />
            </TouchableOpacity>
          </Animated.View>
        </View>


        {/* ── Divider ──────────────────────────────────────────────────── */}
        <View style={[styles.divider, { backgroundColor: themeColors.border }]} />

        {/* ── Nav items (staggered) ─────────────────────────────────────── */}
        <View style={styles.navContainer}>
          {NAV_ITEMS.map((item, index) => (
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

        {/* ── Footer ───────────────────────────────────────────────────── */}
        <View style={[styles.footer, { borderTopColor: themeColors.border }]}>
          <View style={[styles.footerDot, { backgroundColor: themeColors.primary }]} />
          <Text style={[styles.footerText, { color: themeColors.textMuted }]}>prepdha © 2025</Text>
          <View style={[styles.footerDot, { backgroundColor: themeColors.primary }]} />
        </View>
      </Animated.View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.32)',
    zIndex: 999,
  },

  sidebar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: SIDEBAR_WIDTH,
    borderTopRightRadius: 28,
    borderBottomRightRadius: 28,
    paddingHorizontal: 14,
    paddingBottom: 24,
    zIndex: 1000,
    shadowOffset: { width: 6, height: 0 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 14,
  },

  // ── Header ─────────────────────────────────────────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 18,
    paddingBottom: 14,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  menuTitle: {
    fontSize: 18,
    fontFamily: fontFamily.nunitoBold,
    letterSpacing: 0.3,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Divider ─────────────────────────────────────────────────────────────────
  divider: {
    height: 1,
    marginBottom: 10,
    marginHorizontal: 2,
  },

  // ── Nav items ───────────────────────────────────────────────────────────────
  navContainer: {
    flex: 1,
  },
  itemWrapper: {
    marginVertical: 3,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 58,
    borderRadius: 14,
    paddingHorizontal: 14,
    gap: 12,
  },
  inactiveItem: {
  },
  activeItemShadow: {
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.38,
    shadowRadius: 10,
    elevation: 7,
  },

  // Icon circles
  activeIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inactiveIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  navLabel: {
    flex: 1,
    fontSize: 15,
    fontFamily: fontFamily.nunitoSemiBold,
  },
  navLabelActive: {
    color: '#FFFFFF',
    fontFamily: fontFamily.nunitoBold,
    fontSize: 15,
  },

  // ── Footer ─────────────────────────────────────────────────────────────────
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
    borderTopWidth: 1,
  },
  footerDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#C4B5FD',
  },
  footerText: {
    fontSize: 12,
    fontFamily: fontFamily.nunitoRegular,
  },

  // ── Profile Header Styles ──────────────────────────────────────────────────
  profileHeader: {
    paddingHorizontal: 20,
    paddingVertical: 24,
    paddingTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
  },
  avatarContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 2,
  },
  profileAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  avatarPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },

  avatarInitial: {
    fontSize: 20,
    fontFamily: fontFamily.nunitoBold,
  },
  profileInfo: {
    flex: 1,
    flexDirection: 'column',
  },
  profileName: {
    fontSize: 18,
    fontFamily: fontFamily.nunitoBold,
    marginBottom: 2,
  },
  xpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  xpText: {
    fontSize: 14,
    fontFamily: fontFamily.nunitoSemiBold,
    color: colors.warning,
  },
});

export default Sidebar;



