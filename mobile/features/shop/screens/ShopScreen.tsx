import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
  RefreshControl,
  StatusBar,
  TouchableOpacity,
  Dimensions,
} from 'react-native';

import { useThemeColors } from '@core/hooks/useThemeColors';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '@core/hooks/useAuth';
import { fontFamily } from '@core/theme/fonts';
import { shopApi } from '@features/shop/api/shop.api';
import { AvatarData } from '@features/shop/types/shop-types';
import { useAvatar } from '@features/shop/context/AvatarContext';
import { ShopHero } from '../components/ShopHero';
import { RarityTabs } from '../components/RarityTabs';
import { AvatarCard } from '../components/AvatarCard';
import { GenderFilter } from '../components/GenderFilter';
import { StreakFreezeBanner } from '../components/StreakFreezeBanner';
import { StreakFreezeShopDialog } from '../components/StreakFreezeShopDialog';
import { SafeAreaView, useSafeAreaInsets as _useSafeAreaInsets } from 'react-native-safe-area-context';
import ConfettiCannon from 'react-native-confetti-cannon';
import { SuccessOverlay } from '../components/SuccessOverlay';


export const ShopScreen: React.FC = () => {
  const themeColors = useThemeColors();
  const { user } = useAuth();
  const { setAvatarUrl } = useAvatar();
  const navigation = useNavigation();
  const userId = user?.userId || 0;
  const schoolId = user?.schoolId || 1;
  const userName = user?.name || "Student";

  useFocusEffect(
    useCallback(() => {
      if (!user) {
        Alert.alert('Please log in', 'You need to be logged in to access the shop.', [
          { text: 'OK', onPress: () => navigation.navigate('Login' as never) }
        ]);
        return;
      }
    }, [user, navigation])
  );

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [streakFreezeDialogOpen, setStreakFreezeDialogOpen] = useState(false);
  const [successVisible, setSuccessVisible] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [showConfetti, setShowConfetti] = useState(false);
  const [screenDimensions, setScreenDimensions] = useState({ width: 0, height: 0 });

  // Data States
  const [avatars, setAvatars] = useState<AvatarData[]>([]);
  const [ownedAvatarIds, setOwnedAvatarIds] = useState<string[]>([]);
  const [selectedAvatarId, setSelectedAvatarId] = useState<string | null>(null);
  const [totalXp, setTotalXp] = useState(0);
  const [streakFreezeOwned, setStreakFreezeOwned] = useState(0);

  // Filter States
  const [activeTab, setActiveTab] = useState<string>('MY_COLLECTION');
  const [genderFilter, setGenderFilter] = useState<'all' | 'boy' | 'girl'>('all');

  const fetchData = useCallback(async () => {
    if (userId === 0) {
      setLoading(false);
      return;
    }
    try {
      const [allAvatars, userPurchases, xp, selection, freezes] = await Promise.all([
        shopApi.getAvatars().catch(() => []),
        shopApi.getUserAvatars(userId, schoolId).catch(() => []),
        shopApi.getStudentXp(userId, schoolId).catch(() => 0),
        shopApi.getSelectedAvatar(userId, schoolId).catch(() => ({ avatar_id: null, name: '' })),
        shopApi.getStreakFreezes(userId).catch(() => 0),
      ]);

      setAvatars(allAvatars);
      setOwnedAvatarIds(userPurchases.map(p => p.avatar_id));
      setTotalXp(Number(xp) || 0);
      setSelectedAvatarId(selection.avatar_id);
      setStreakFreezeOwned(freezes);
    } catch (_err) {
      console.error('Failed to fetch shop data:', _err);
      Alert.alert('Error', 'Failed to load shop items. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId, schoolId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const { width, height } = Dimensions.get('window');
    setScreenDimensions({ width, height });
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
  }, [fetchData]);

  const handleBuy = async (avatarId: string, avatarName: string, price: number) => {
    if (userId === 0) {
      Alert.alert('Error', 'Please log in.');
      return;
    }
    if (totalXp < price) {
      Alert.alert('Insufficient XP', `You need ${price - totalXp} more XP to unlock this!`);
      return;
    }

    const previousOwned = [...ownedAvatarIds];
    const previousXp = totalXp;

    setOwnedAvatarIds(prev => [...prev, avatarId]);
    setTotalXp(prev => prev - price);
    setIsPending(true);

    try {
      const res = await shopApi.buyAvatar(userId, schoolId, avatarId);
      if (res.success) {
        setSuccessMessage("🎉 Item Unlocked!");
        setSuccessVisible(true);
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 3000);
      } else {
        Alert.alert('Purchase Failed', res.message || 'Unknown error occurred');
        setOwnedAvatarIds(previousOwned);
        setTotalXp(previousXp);
      }
    } catch (err) {
      const error = err as { message?: string };
      setOwnedAvatarIds(previousOwned);
      setTotalXp(previousXp);
      Alert.alert('Error', error.message || 'Failed to complete purchase.');
    } finally {
      setIsPending(false);
    }
  };

  const handleBuyStreakFreeze = async (quantity: number) => {
    if (userId === 0) return;
    const previousXp = totalXp;
    const previousFreezes = streakFreezeOwned;
    const cost = quantity * 100;

    setTotalXp(prev => prev - cost);
    setStreakFreezeOwned(prev => prev + quantity);
    setIsPending(true);
    setStreakFreezeDialogOpen(false);

    try {
      const res = await shopApi.buyStreakFreeze(userId, quantity);
      if (res.success) {
        setSuccessMessage(`You unlocked ${quantity} Streak Freeze${quantity > 1 ? 's' : ''}!`);
        setSuccessVisible(true);
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 3000);
      } else {
        throw new Error(res.message || 'Purchase failed');
      }
    } catch (err: unknown) {
      const error = err as { message?: string };
      setTotalXp(previousXp);
      setStreakFreezeOwned(previousFreezes);
      Alert.alert('Error', error.message || 'Failed to buy streak freezes.');
    } finally {
      setIsPending(false);
    }
  };

  const handleSelect = async (id: string | null, _name: string) => {
    if (userId === 0) {
      Alert.alert('Error', 'Please log in.');
      return;
    }
    const previousSelected = selectedAvatarId;
    setSelectedAvatarId(id);
    setIsPending(true);

    try {
      const res = await shopApi.selectAvatar(userId, schoolId, id);
      if (!res.success) {
        Alert.alert('Equip Failed', res.message || 'Unknown error occurred');
        throw new Error('Selection failed');
      }
      setSuccessMessage("✨ Avatar Updated!");
      setSuccessVisible(true);
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3000);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setSelectedAvatarId(previousSelected);
      Alert.alert('Error', error.message || 'Failed to equip avatar.');
    } finally {
      setIsPending(false);
    }
  };

  const getGender = (url: string) => {
    if (url.toLowerCase().includes('/boy/')) return 'boy';
    if (url.toLowerCase().includes('/girl/')) return 'girl';
    return 'other';
  };

  const filteredAvatars = useMemo(() => {
    let list = avatars;

    if (activeTab === 'MY_COLLECTION') {
      list = avatars.filter(a => ownedAvatarIds.includes(a.id));
    } else {
      list = avatars.filter(a => a.rarity === activeTab);
    }

    if (genderFilter !== 'all') {
      list = list.filter(a => {
        const g = getGender(a.imageUrl);
        return g === genderFilter || g === 'other';
      });
    }

    return list.sort((a, b) => {
      const nameA = a.name.replace('Boy ', '').replace('Girl ', '');
      const nameB = b.name.replace('Boy ', '').replace('Girl ', '');
      return nameA.localeCompare(nameB) || a.name.localeCompare(b.name);
    });
  }, [avatars, activeTab, genderFilter, ownedAvatarIds]);

  const avatarCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    avatars.forEach(a => {
      counts[a.rarity] = (counts[a.rarity] || 0) + 1;
    });
    return counts;
  }, [avatars]);

  const selectedAvatar = avatars.find(a => a.id === selectedAvatarId);

  useEffect(() => {
    setAvatarUrl(selectedAvatar?.imageUrl ?? null);
  }, [selectedAvatar, setAvatarUrl]);

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: themeColors.background }]}>
        <ActivityIndicator size="large" color={themeColors.primary} />
        <Text style={[styles.loadingText, { color: themeColors.textSecondary }]}>Loading Avatar Shop...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView
      edges={['left', 'right', 'bottom']}
      style={[styles.container, { backgroundColor: themeColors.background }]}
    >
      <StatusBar barStyle={themeColors.text === '#FFFFFF' ? 'light-content' : 'dark-content'} />
      <FlatList
        data={activeTab === 'MY_COLLECTION'
          ? [{ id: '__DEFAULT__', name: 'Default', imageUrl: '', priceXP: 0, rarity: 'COMMON' as const }, ...filteredAvatars]
          : filteredAvatars
        }
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <>
            <View style={styles.header}>
              <Text style={[styles.title, { color: themeColors.text }]}>Avatar Shop</Text>
              <Text style={[styles.subtitle, { color: themeColors.textSecondary }]}>
                Spend your XP to unlock exclusive avatars and personalise your profile!
              </Text>
            </View>
            <ShopHero
              selectedAvatar={selectedAvatar}
              userName={userName}
              totalXp={totalXp}
            />
            <StreakFreezeBanner
              owned={streakFreezeOwned}
              onBuy={() => setStreakFreezeDialogOpen(true)}
              isPending={isPending}
              totalXp={totalXp}
            />
            <RarityTabs
              activeTab={activeTab}
              onTabChange={setActiveTab}
              ownedCount={ownedAvatarIds.length + 1}
              avatarCounts={avatarCounts}
            />
            {activeTab !== 'MY_COLLECTION' && (
              <GenderFilter
                currentFilter={genderFilter}
                onFilterChange={setGenderFilter}
              />
            )}
            {filteredAvatars.length === 0 && (
              <View style={styles.emptyContainer}>
                <MaterialCommunityIcons name="shopping-outline" size={48} color={themeColors.textMuted} />
                <Text style={[styles.emptyText, { color: themeColors.textMuted }]}>
                  {activeTab === 'MY_COLLECTION'
                    ? "You haven't unlocked any avatars yet. Go to the shop and spend some XP!"
                    : `No avatars found for ${activeTab.toLowerCase()} rarity.`}
                </Text>
              </View>
            )}
          </>
        }
        renderItem={({ item }) => {
          if (item.id === '__DEFAULT__') {
            const isDefaultSelected = !selectedAvatarId;
            return (
              <View style={[
                styles.defaultCard,
                { backgroundColor: themeColors.card, borderColor: isDefaultSelected ? themeColors.primary : themeColors.border },
                isDefaultSelected && { borderWidth: 2.5 }
              ]}>
                <View style={[styles.defaultStrip, { backgroundColor: themeColors.textMuted }]} />
                {isDefaultSelected && (
                  <View style={[styles.defaultCheckBadge, { backgroundColor: themeColors.primary }]}>
                    <MaterialCommunityIcons name="check" size={12} color="white" />
                  </View>
                )}
                <View style={[styles.defaultImageArea, { backgroundColor: themeColors.input }]}>
                  <Text style={[styles.defaultInitials, { color: themeColors.textMuted }]}>
                    {userName.split(' ').filter(Boolean).map(n => n[0]).join('').toUpperCase().slice(0, 2) || '??'}
                  </Text>
                </View>
                <Text style={[styles.defaultName, { color: themeColors.text }]}>Default</Text>
                <View style={styles.defaultAction}>
                  {isDefaultSelected ? (
                    <View style={[styles.defaultEquippedBtn, { backgroundColor: themeColors.success }]}>
                      <MaterialCommunityIcons name="check-circle" size={14} color="white" />
                      <Text style={styles.defaultBtnText}>EQUIPPED</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[styles.defaultEquipBtn, { borderColor: themeColors.text }]}
                      onPress={() => handleSelect(null, 'Default Initials')}
                      disabled={isPending}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.defaultEquipBtnText, { color: themeColors.text }]}>EQUIP</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          }

          return (
            <AvatarCard
              avatar={item as AvatarData}
              isOwned={ownedAvatarIds.includes(item.id)}
              isSelected={selectedAvatarId === item.id}
              canAfford={totalXp >= item.priceXP}
              isPending={isPending}
              onBuy={handleBuy}
              onSelect={handleSelect}
              userXp={totalXp}
            />
          );
        }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[themeColors.primary]} />
        }
      />

      <StreakFreezeShopDialog
        open={streakFreezeDialogOpen}
        onOpenChange={setStreakFreezeDialogOpen}
        owned={streakFreezeOwned}
        totalXp={totalXp}
        isPending={isPending}
        onBuy={handleBuyStreakFreeze}
      />

      {showConfetti && screenDimensions.height > 0 && (
        <ConfettiCannon
          count={250}
          origin={{ x: screenDimensions.width / 2, y: screenDimensions.height }}
          fadeOut={true}
          explosionSpeed={350}
          fallSpeed={3000}
        />
      )}

      <SuccessOverlay
        visible={successVisible}
        message={successMessage}
        onClose={() => setSuccessVisible(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    fontFamily: fontFamily.nunitoSemiBold,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 28,
    fontFamily: fontFamily.nunitoExtraBold,
  },
  subtitle: {
    fontSize: 12,
    fontFamily: fontFamily.nunitoMedium,
    marginTop: 4,
    lineHeight: 18,
  },
  listContent: {
    paddingBottom: 40,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  emptyContainer: {
    padding: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    marginTop: 16,
    textAlign: 'center',
    fontSize: 14,
    fontFamily: fontFamily.nunitoMedium,
    lineHeight: 20,
  },
  defaultCard: {
    width: (Dimensions.get('window').width - 48) / 2,
    borderRadius: 20,
    borderWidth: 2,
    marginBottom: 16,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  defaultStrip: {
    height: 4,
    width: '100%',
  },
  defaultCheckBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 10,
    borderRadius: 10,
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  defaultImageArea: {
    height: (Dimensions.get('window').width - 48) / 2 - 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  defaultInitials: {
    fontSize: 28,
    fontFamily: fontFamily.nunitoExtraBold,
  },
  defaultName: {
    fontSize: 12,
    fontFamily: fontFamily.nunitoExtraBold,
    textAlign: 'center',
    paddingHorizontal: 8,
    paddingBottom: 4,
  },
  defaultAction: {
    padding: 8,
    paddingTop: 4,
  },
  defaultEquippedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 32,
    borderRadius: 8,
    gap: 4,
  },
  defaultBtnText: {
    fontSize: 11,
    fontFamily: fontFamily.nunitoExtraBold,
    color: 'white',
  },
  defaultEquipBtn: {
    height: 32,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  defaultEquipBtnText: {
    fontSize: 11,
    fontFamily: fontFamily.nunitoExtraBold,
  },
});