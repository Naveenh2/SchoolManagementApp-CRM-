import React from 'react';
import { ScrollView, TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { fontFamily } from '@core/theme/fonts';
import { RARITY_CONFIG, Rarity } from '@features/shop/types/shop-types';

interface RarityTabsProps {
  activeTab: string;
  onTabChange: (tabId: string) => void;
  ownedCount: number;
  avatarCounts: Record<string, number>;
}

export const RarityTabs: React.FC<RarityTabsProps> = ({ 
  activeTab, 
  onTabChange, 
  ownedCount, 
  avatarCounts 
}) => {
  const rarities: (Rarity | 'MY_COLLECTION')[] = ['MY_COLLECTION', 'COMMON', 'RARE', 'EPIC', 'LEGENDARY'];

  return (
    <View style={styles.container}>
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {rarities.map((rarity) => {
          const isActive = activeTab === rarity;
          const isCollection = rarity === 'MY_COLLECTION';
          const cfg = isCollection 
            ? { label: 'My Collection', icon: 'shopping-outline' as unknown as string, gradient: ['#334155', '#1E293B'] as [string, string], badgeBg: 'rgba(255,255,255,0.2)', badgeText: '#fff' }
            : RARITY_CONFIG[rarity as Rarity];
          
          const count = isCollection ? ownedCount : avatarCounts[rarity] || 0;

          const TabContent = (
            <View style={[styles.tabInternal, isActive && styles.tabActive]}>
              <MaterialCommunityIcons 
              name={cfg.icon as never}
                size={16} 
                color={isActive ? '#fff' : '#94A3B8'} 
              />
              <Text style={[styles.tabLabel, isActive ? styles.labelActive : styles.labelInactive]}>
                {cfg.label}
              </Text>
              <View style={[styles.badge, { backgroundColor: isActive ? 'rgba(255,255,255,0.2)' : 'rgba(148, 163, 184, 0.1)' }]}>
                <Text style={[styles.badgeText, isActive ? styles.badgeTextActive : styles.badgeTextInactive]}>
                  {count}
                </Text>
              </View>
            </View>
          );

          return (
            <TouchableOpacity
              key={rarity}
              onPress={() => onTabChange(rarity)}
              activeOpacity={0.7}
              style={styles.tabWrapper}
            >
              {isActive ? (
                <LinearGradient
                  colors={cfg.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.activeGradient}
                >
                  {TabContent}
                </LinearGradient>
              ) : (
                <View style={styles.inactiveTab}>
                  {TabContent}
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 16,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  tabWrapper: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  activeGradient: {
    padding: 2,
    borderRadius: 16,
  },
  tabInternal: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
    borderRadius: 14,
  },
  tabActive: {
    backgroundColor: 'transparent',
  },
  inactiveTab: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    borderRadius: 16,
  },
  tabLabel: {
    fontSize: 13,
    fontFamily: fontFamily.nunitoExtraBold,
  },
  labelActive: {
    color: '#fff',
  },
  labelInactive: {
    color: '#94A3B8',
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    minWidth: 20,
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 10,
    fontFamily: fontFamily.nunitoBold,
  },
  badgeTextActive: {
    color: '#fff',
  },
  badgeTextInactive: {
    color: '#94A3B8',
  },
});