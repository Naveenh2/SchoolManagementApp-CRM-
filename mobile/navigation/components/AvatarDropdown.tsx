/**
 * AvatarDropdown - The dropdown menu that appears when clicking the avatar
 * Rendered at the MainTabScreen level so it can be closed from anywhere
 */

import React, { useContext, useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { ThemeContext } from '@shared/context/ThemeContext';
import { AuthContext } from '@features/auth/context/AuthContext';
import { DropdownContext } from '@navigation/context/DropdownContext';
import { fontFamily } from '@core/theme/fonts';
import type { RootStackParamList } from '../types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export function AvatarDropdown({ onShopPress, onCalendarPress }: { onShopPress?: () => void; onCalendarPress?: () => void }) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavProp>();
  const { isDark, toggleTheme } = useContext(ThemeContext);
  const authCtx = useContext(AuthContext);
  const { showDropdown, closeDropdown } = useContext(DropdownContext);

  // Animated values
  const menuOpacity = useMemo(() => new Animated.Value(0), []);
  const menuTransY = useMemo(() => new Animated.Value(-10), []);
  const menuScale = useMemo(() => new Animated.Value(0.95), []);

  // Animate in when showDropdown changes
  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(menuOpacity, {
        toValue: showDropdown ? 1 : 0,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(menuTransY, {
        toValue: showDropdown ? 0 : -10,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.spring(menuScale, {
        toValue: showDropdown ? 1 : 0.95,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, [showDropdown, menuOpacity, menuTransY, menuScale]);

  const handleShopPress = useCallback(() => {
    closeDropdown();
    if (onShopPress) {
      onShopPress();
    }
  }, [closeDropdown, onShopPress]);

  const handleCalendarPress = useCallback(() => {
    closeDropdown();
    if (onCalendarPress) {
      onCalendarPress();
    } else {
      navigation.navigate('Calendar');
    }
  }, [closeDropdown, navigation, onCalendarPress]);

  const handleLogout = useCallback(async () => {
    closeDropdown();
    try { await authCtx?.logout(); } catch (_) {}
  }, [authCtx, closeDropdown]);

  // Theme colours
  const dropdownBg = isDark ? '#2A2A2A' : '#FFFFFF';
  const dividerCol = isDark ? '#3A3A3A' : '#E8E9F0';
  const menuText = isDark ? '#EEEEEE' : '#333333';

  if (!showDropdown) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <View style={StyleSheet.absoluteFill} pointerEvents="auto">
        <TouchableOpacity 
          style={StyleSheet.absoluteFill} 
          onPress={closeDropdown} 
          activeOpacity={1}
        />
      </View>
      <Animated.View
        style={[
          styles.dropdown,
          {
            top: 70 + insets.top,
            backgroundColor: dropdownBg,
            opacity: menuOpacity,
            transform: [{ translateY: menuTransY }, { scale: menuScale }],
            borderColor: dividerCol,
            ...Platform.select({
              ios: { shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
              android: { elevation: 10 },
              web: { boxShadow: '0px 6px 14px 0px rgba(0, 0, 0, 0.14)' },
            }),
          },
        ]}
        pointerEvents="box-none"
      >
        {/* Dark Mode toggle */}
        <TouchableOpacity style={styles.dropdownRow} onPress={toggleTheme} activeOpacity={0.7}>
          <Ionicons name={isDark ? 'sunny' : 'moon'} size={18} color={isDark ? '#F59E0B' : '#6C5CE7'} />
          <Text style={[styles.dropdownLabel, { color: menuText }]}>{isDark ? 'Light Mode' : 'Dark Mode'}</Text>
          <View style={[styles.pill, { backgroundColor: isDark ? '#6C5CE7' : '#E2E8F0' }]}>
            <View style={[styles.pillThumb, { alignSelf: isDark ? 'flex-end' : 'flex-start' }]} />
          </View>
        </TouchableOpacity>

        {/* Shop */}
        <TouchableOpacity style={styles.dropdownRow} onPress={handleShopPress} activeOpacity={0.7}>
          <Ionicons name="bag-outline" size={18} color={menuText} />
          <Text style={[styles.dropdownLabel, { color: menuText }]}>Shop</Text>
        </TouchableOpacity>

        {/* Calendar */}
        <TouchableOpacity style={styles.dropdownRow} onPress={handleCalendarPress} activeOpacity={0.7}>
          <Ionicons name="calendar" size={18} color={menuText} />
          <Text style={[styles.dropdownLabel, { color: menuText }]}>Calendar</Text>
        </TouchableOpacity>

        <View style={[styles.dropdownDivider, { backgroundColor: dividerCol }]} />

        {/* Logout */}
        <TouchableOpacity style={styles.dropdownRow} onPress={handleLogout} activeOpacity={0.7}>
          <Ionicons name="log-out-outline" size={18} color="#EF4444" />
          <Text style={[styles.dropdownLabel, { color: '#EF4444' }]}>Logout</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  dropdown: {
    position: 'absolute',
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
