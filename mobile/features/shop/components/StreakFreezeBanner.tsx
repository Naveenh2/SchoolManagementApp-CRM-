import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fontFamily } from '@core/theme/fonts';

interface StreakFreezeBannerProps {
  owned: number;
  onBuy: () => void;
  isPending: boolean;
  totalXp: number;
}

export const StreakFreezeBanner: React.FC<StreakFreezeBannerProps> = ({
  owned,
  onBuy,
  isPending,
  totalXp: _totalXp,
}) => {
  return (
    <TouchableOpacity 
      style={styles.container}
      onPress={onBuy}
      disabled={isPending}
      activeOpacity={0.8}
    >
      <LinearGradient
        colors={['#8B5CF6', '#7C3AED']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.gradient}
      >
        <View style={styles.left}>
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons name="snowflake" size={24} color="white" />
          </View>
          <View style={styles.textContainer}>
            <Text style={styles.title}>Streak Freeze</Text>
            <Text style={styles.subtitle}>Protects your streak for 1 day</Text>
          </View>
        </View>
        
        <View style={styles.right}>
          <View style={styles.ownedBadge}>
            <Text style={styles.ownedText}>{owned}/5 OWNED</Text>
          </View>
          <TouchableOpacity 
            style={styles.buyBtn} 
            onPress={onBuy}
            disabled={isPending}
          >
            <Text style={styles.buyBtnText}>BUY NOW</Text>
            <Text style={styles.buyBtnPrice}>100 XP</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  gradient: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontFamily: fontFamily.nunitoExtraBold,
    color: 'white',
  },
  subtitle: {
    fontSize: 11,
    fontFamily: fontFamily.nunitoMedium,
    color: 'rgba(255,255,255,0.8)',
  },
  right: {
    alignItems: 'flex-end',
    gap: 4,
  },
  ownedBadge: {
    backgroundColor: 'rgba(0,0,0,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  ownedText: {
    fontSize: 9,
    fontFamily: fontFamily.nunitoExtraBold,
    color: 'white',
  },
  buyBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  buyBtnText: {
    fontSize: 10,
    fontFamily: fontFamily.nunitoExtraBold,
    color: '#2563EB',
  },
  buyBtnPrice: {
    fontSize: 8,
    fontFamily: fontFamily.nunitoBold,
    color: '#2563EB',
    opacity: 0.8,
  },
});