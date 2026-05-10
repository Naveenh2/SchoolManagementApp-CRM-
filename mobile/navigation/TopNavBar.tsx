/**
 * TopNavBar — Full-featured animated navbar
 *
 * Layout:  [☰]   prepdha   [🔍] [Avatar ▾]
 *
 * Changes in this version:
 *  • Icons turn YELLOW (#F5A623) on press/hover (via active state)
 *  • Shop and Calendar moved to avatar dropdown menu
 *  • Avatar is dynamic — reads imageUrl from AvatarContext (set by ShopScreen)
 *  • Dark/Light mode via ThemeContext
 *  • All animations kept: logo fade-in, search slide, dropdown slide
 */

import React, {
  useRef,
  useEffect,
  useState,
  useContext,
  useCallback,
  useMemo,
} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Animated,
  Easing,
  StyleSheet,
  Image,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useState as useReactState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { ThemeContext } from '@shared/context/ThemeContext';
import { AuthContext } from '@features/auth/context/AuthContext';
import { AvatarContext } from '@features/shop/context/AvatarContext';
import { DropdownContext } from '@navigation/context/DropdownContext';
import { fontFamily } from '@core/theme/fonts';
import type { RootStackParamList } from './types';
import prepdhaLogo from '@assets/prepdha-logo.png';



// ─────────────────────────────────────────────────────────────────────────────
type NavProp = NativeStackNavigationProp<RootStackParamList>;

interface Props {
  onMenuPress: () => void;
  /** Called when the Shop icon is tapped — should switch the tab to 'shop' */
  onShopPress?: () => void;
  onCalendarPress?: () => void;
}

const YELLOW = '#F5A623';

// ─────────────────────────────────────────────────────────────────────────────
export function TopNavBar({ onMenuPress, onShopPress, onCalendarPress }: Props) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavProp>();

  const { isDark, toggleTheme } = useContext(ThemeContext);
  const authCtx = useContext(AuthContext);
  const { avatarUrl, isLoading } = useContext(AvatarContext);
  const { showDropdown, toggleDropdown, closeDropdown } = useContext(DropdownContext);

  // ── local state ─────────────────────────────────────────────────────────
  const [showSearch, setShowSearch] = useState(false);
  const [searchText, setSearchText] = useState('');
  const hasNavigatedRef = useRef(false);

  // Which icon is currently "active" (yellow highlight)
  const [activeIcon, setActiveIcon] = useState<'search' | null>(null);

  // ── animated values (useMemo — Animated.Value is mutable, no ref needed) ─
  const logoOpacity   = useMemo(() => new Animated.Value(0), []);
  const searchHeight  = useMemo(() => new Animated.Value(0), []);
  const searchOpacity = useMemo(() => new Animated.Value(0), []);
  const searchTransY  = useMemo(() => new Animated.Value(-20), []);

  // ── logo fade-in on mount ────────────────────────────────────────────────
  useEffect(() => {
    Animated.timing(logoOpacity, {
      toValue: 1,
      duration: 600,
      easing: Easing.out(Easing.exp),
      useNativeDriver: true,
    }).start();
  }, [logoOpacity]);

  // ── search bar open/close ────────────────────────────────────────────────
  const toggleSearch = useCallback(() => {
    const opening = !showSearch;
    setShowSearch(opening);
    setActiveIcon(opening ? 'search' : null);
    if (showDropdown) closeDropdown();
    // Reset navigation lock when closing search
    if (!opening) {
      hasNavigatedRef.current = false;
    }

    Animated.parallel([
      Animated.timing(searchHeight, {
        toValue: opening ? 58 : 0,
        duration: 260,
        easing: Easing.out(Easing.exp),
        useNativeDriver: false,
      }),
      Animated.timing(searchOpacity, {
        toValue: opening ? 1 : 0,
        duration: 240,
        easing: Easing.out(Easing.exp),
        useNativeDriver: false,
      }),
      Animated.timing(searchTransY, {
        toValue: opening ? 0 : -20,
        duration: 260,
        easing: Easing.out(Easing.exp),
        useNativeDriver: false,
      }),
    ]).start();
  }, [showSearch, showDropdown, closeDropdown, searchHeight, searchOpacity, searchTransY]);

  // ── shop press ───────────────────────────────────────────────────────────
  const handleShopPress = useCallback(() => {
    closeDropdown();
    if (onShopPress) {
      onShopPress();
    }
  }, [closeDropdown, onShopPress]);

  // ── calendar press ───────────────────────────────────────────────────────
  const handleCalendarPress = useCallback(() => {
    closeDropdown();
    if (onCalendarPress) {
      onCalendarPress();
    } else {
      navigation.navigate('Calendar');
    }
  }, [closeDropdown, navigation, onCalendarPress]);

  const handleLogoPress = useCallback(() => {
    // Navigate to the dashboard tab
    navigation.setParams({ tab: 'dashboard' });
  }, [navigation]);

  // ── logout ───────────────────────────────────────────────────────────────
  const handleLogout = useCallback(async () => {
    closeDropdown();
    try { await authCtx?.logout(); } catch (_) {}
  }, [authCtx, closeDropdown]);

  // ── theme colours ─────────────────────────────────────────────────────────
  const bg         = isDark ? '#1E1E1E' : '#FFFFFF';
  const _logoColor  = isDark ? '#FFFFFF' : '#2B6CB0';
  const iconColor  = isDark ? '#CCCCCC' : '#444444';
  const inputBg    = isDark ? '#2A2A2A' : '#F2F3F7';
  const dropdownBg = isDark ? '#2A2A2A' : '#FFFFFF';
  const dividerCol = isDark ? '#3A3A3A' : '#E8E9F0';
  const menuText   = isDark ? '#EEEEEE' : '#333333';
  const subtleText = isDark ? '#999999' : '#94A3B8';

  // ── avatar ────────────────────────────────────────────────────────────────
  const userName = authCtx?.user?.name ?? '';
  const [imgError, setImgError] = useReactState(false);

  // Icon colour helper — yellow when active, else default
  const iconC = (key: 'search') =>
    activeIcon === key ? YELLOW : iconColor;

  return (
    <View style={{ backgroundColor: bg, paddingTop: insets.top }}>

      {/* ── Main bar ──────────────────────────────────────────────────────── */}
      <View style={[styles.bar, { backgroundColor: bg, borderBottomColor: dividerCol }]}>

        {/* LEFT — hamburger */}
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={onMenuPress}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="menu" size={24} color={iconColor} />
        </TouchableOpacity>

        {/* CENTER — animated logo */}
        <Animated.View style={[styles.logoContainer, { opacity: logoOpacity }]}>
          <TouchableOpacity onPress={handleLogoPress} activeOpacity={0.8}>
            <Image source={prepdhaLogo} style={styles.logoImage} resizeMode="contain" accessibilityLabel="Prepdha logo" />
          </TouchableOpacity>
        </Animated.View>


        {/* RIGHT — action row */}
        <View style={styles.rightGroup}>

          {/* 🔍 Search */}
          <TouchableOpacity
            style={[styles.iconBtn, activeIcon === 'search' && styles.activeIconBtn]}
            onPress={toggleSearch}
            activeOpacity={0.8}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={showSearch ? 'close' : 'search'}
              size={22}
              color={showSearch ? YELLOW : iconC('search')}
            />
          </TouchableOpacity>

          {/*  Avatar */}
          <TouchableOpacity
            style={[
              styles.avatarBtn,
              { borderColor: isDark ? '#555' : '#E2E8F0' },
            ]}
            onPress={toggleDropdown}
            activeOpacity={0.8}
          >
            {isLoading ? (
              <View style={[styles.avatarSpinnerContainer, { backgroundColor: isDark ? '#3A3A3A' : '#EDE9FE' }]}>
                <ActivityIndicator size="small" color={isDark ? '#CCCCCC' : '#7C3AED'} />
              </View>
            ) : avatarUrl && !imgError ? (
              <Image
                source={{ uri: avatarUrl }}
                style={styles.avatarImg}
                onError={() => setImgError(true)}
              />
            ) : (
              <View style={[styles.avatarInitialContainer, { backgroundColor: isDark ? '#3A3A3A' : '#EDE9FE' }]}>
                <Text style={styles.avatarInitial}>
                  {userName.charAt(0).toUpperCase() || '?'}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Animated Search Bar ──────────────────────────────────────────── */}
      <Animated.View
        style={[
          styles.searchWrapper,
          {
            height: searchHeight,
            opacity: searchOpacity,
            transform: [{ translateY: searchTransY }],
            backgroundColor: bg,
          },
        ]}
        pointerEvents={showSearch ? 'auto' : 'none'}
      >
        <View style={[styles.searchBar, { backgroundColor: inputBg }]}>
          <Ionicons name="search" size={18} color={subtleText} style={{ marginRight: 8 }} />
          <TextInput
            style={[styles.searchInput, { color: isDark ? '#FFF' : '#1E293B' }]}
            placeholder="Search topics, subjects..."
            placeholderTextColor={subtleText}
            value={searchText}
            onChangeText={(text) => {
              setSearchText(text);
              // Only navigate once on first valid input
              if (text.trim() && !hasNavigatedRef.current) {
                hasNavigatedRef.current = true;
                // Use setTimeout to ensure state updates before navigation
                setTimeout(() => {
                  navigation.navigate('Search', { initialQuery: text });
                  setSearchText('');
                  toggleSearch();
                }, 0);
              }
            }}
            autoCorrect={false}
            returnKeyType="search"
          />
        </View>
      </Animated.View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  bar: {
    height: 70,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    ...Platform.select({
      ios:     { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6,  shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 4 },
      web:     { boxShadow: '0px 2px 6px 0px rgba(0, 0, 0, 0.08)' },
    }),
  },

  logoContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    height: 30,
  },
  logoImage: {
    width: 100,
    height: 30,
  },


  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 0,
  },

  iconBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    marginLeft: 4,
  },

  // Yellow tint background when active
  activeIconBtn: {
    backgroundColor: 'rgba(245, 166, 35, 0.12)',
  },

  // ── Avatar ─────────────────────────────────────────────────────────────────
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginLeft: 8,
    overflow: 'hidden',
    borderWidth: 1.5,
  },
  avatarImg: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  avatarSpinnerContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitialContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 15,
    fontFamily: fontFamily.nunitoBold,
    color: '#7C3AED',
  },

  // ── Search bar ─────────────────────────────────────────────────────────────
  searchWrapper: {
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  searchBar: {
    height: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    marginTop: 4,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: fontFamily.nunitoRegular,
    paddingVertical: 0,
  },

  // ── Dropdown ───────────────────────────────────────────────────────────────
  dropdown: {
    position: 'absolute',
    top: 72,
    right: 16,
    width: 190,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 6,
    zIndex: 9999,
  },
  dropdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    gap: 10,
    borderRadius: 10,
  },
  dropdownLabel: {
    flex: 1,
    fontSize: 14,
    fontFamily: fontFamily.nunitoSemiBold,
  },
  dropdownDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 2,
    marginHorizontal: 8,
  },

  // Toggle pill
  pill: {
    width: 34,
    height: 20,
    borderRadius: 10,
    padding: 2,
    justifyContent: 'center',
  },
  pillThumb: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
});

export default TopNavBar;
