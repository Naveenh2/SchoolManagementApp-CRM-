import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { AvatarData, RARITY_CONFIG } from '@features/shop/types/shop-types';

interface AvatarCardProps {
  avatar: AvatarData;
  isOwned: boolean;
  isSelected: boolean;
  canAfford: boolean;
  isPending: boolean;
  onBuy: (id: string, name: string, price: number) => void;
  onSelect: (id: string | null, name: string) => void;
  userXp: number;
}

const { width } = Dimensions.get('window');
const cardWidth = (width - 48) / 2; // 2 columns with padding

export const AvatarCard: React.FC<AvatarCardProps> = ({
  avatar,
  isOwned,
  isSelected,
  canAfford,
  isPending,
  onBuy,
  onSelect,
  userXp: _userXp,
}) => {
  const cfg = RARITY_CONFIG[avatar.rarity as keyof typeof RARITY_CONFIG] || RARITY_CONFIG.COMMON;
  const themeColors = useThemeColors();

  return (
    <View style={[
      styles.card,
      { backgroundColor: themeColors.card, shadowColor: themeColors.shadow },
      isSelected ? { backgroundColor: themeColors.primary + '20', borderColor: themeColors.primary, borderWidth: 2.5 } : { borderColor: cfg.cardBorder || themeColors.border }
    ]}>
      {/* Selected Indicator */}
      {isSelected && (
        <View style={[styles.selectedBadge, { backgroundColor: themeColors.primary }]}>
          <MaterialCommunityIcons name="check" size={12} color="white" />
        </View>
      )}

      {/* Rarity Color Top Strip */}
      <LinearGradient
        colors={cfg.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.rarityStrip}
      />

      {/* Avatar Image Section */}
      <View style={styles.imageContainer}>
        <LinearGradient
          colors={cfg.bg}
          style={styles.avatarBg}
        />
        <Image
          source={{ uri: avatar.imageUrl }}
          style={styles.avatarImage}
          resizeMode="contain"
        />
      </View>

      {/* Name and Price */}
      <View style={styles.detailsContainer}>
        <Text style={[styles.avatarName, { color: themeColors.text }]} numberOfLines={1}>
          {avatar.name.replace(/^(Boy |Girl )/, "")}
        </Text>
        {!isOwned && (
          <View style={styles.priceRow}>
            <MaterialCommunityIcons
              name="flash"
              size={12}
              color={canAfford ? themeColors.info : themeColors.error}
            />
            <Text style={[
              styles.priceText,
              { color: canAfford ? themeColors.info : themeColors.error }
            ]}>
              {avatar.priceXP} XP
            </Text>
          </View>
        )}
      </View>

      {/* Actions */}
      <View style={styles.actionContainer}>
        {isSelected ? (
          <View style={[styles.equippedButton, { backgroundColor: themeColors.success }]}>
            <MaterialCommunityIcons name="check-circle" size={14} color="white" />
            <Text style={styles.buttonText}>EQUIPPED</Text>
          </View>
        ) : isOwned ? (
          <TouchableOpacity
            style={[styles.equipButton, { borderColor: themeColors.textSecondary }]}
            onPress={() => onSelect(avatar.id, avatar.name)}
            disabled={isPending}
            activeOpacity={0.7}
          >
            <Text style={[styles.equipButtonText, { color: themeColors.textSecondary }]}>EQUIP</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[
              styles.buyButton,
              !canAfford && [styles.buyButtonDisabled, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]
            ]}
            onPress={() => onBuy(avatar.id, avatar.name, avatar.priceXP)}
            disabled={isPending || !canAfford}
            activeOpacity={0.7}
          >
            {canAfford ? (
              <LinearGradient
                colors={cfg.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.buyGradient}
              >
                {isPending ? (
                  <MaterialCommunityIcons name="loading" size={14} color="white" style={styles.spin} />
                ) : (
                  <>
                    <MaterialCommunityIcons name="shopping-outline" size={14} color="white" />
                    <Text style={styles.buttonText}>BUY NOW</Text>
                  </>
                )}
              </LinearGradient>
            ) : (
              <View style={styles.lockedInner}>
                <MaterialCommunityIcons name="lock-outline" size={14} color={themeColors.textSecondary} />
                <Text style={[styles.lockedText, { color: themeColors.textSecondary }]}>{avatar.priceXP} XP</Text>
              </View>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: cardWidth,
    borderRadius: 20,
    borderWidth: 2,
    marginBottom: 16,
    overflow: 'hidden',
    elevation: 3,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  selectedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 10,
    backgroundColor: '#3B82F6',
    borderRadius: 10,
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rarityStrip: {
    height: 4,
    width: '100%',
  },
  imageContainer: {
    height: cardWidth - 20,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    padding: 16,
  },
  avatarBg: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    bottom: 10,
    borderRadius: cardWidth,
    opacity: 0.6,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  detailsContainer: {
    paddingHorizontal: 8,
    paddingBottom: 4,
    alignItems: 'center',
  },
  avatarName: {
    fontSize: 12,
    fontFamily: fontFamily.nunitoExtraBold,
    textAlign: 'center',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 2,
  },
  priceText: {
    fontSize: 11,
    fontFamily: fontFamily.nunitoExtraBold,
  },
  actionContainer: {
    padding: 8,
    paddingTop: 4,
  },
  equippedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 32,
    borderRadius: 8,
    gap: 4,
  },
  equipButton: {
    height: 32,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  equipButtonText: {
    fontSize: 11,
    fontFamily: fontFamily.nunitoExtraBold,
  },
  buyButton: {
    height: 32,
    borderRadius: 8,
    overflow: 'hidden',
  },
  buyButtonDisabled: {
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  buyGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    gap: 6,
  },
  lockedInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  buttonText: {
    fontSize: 11,
    fontFamily: fontFamily.nunitoExtraBold,
    color: 'white',
  },
  lockedText: {
    fontSize: 11,
    fontFamily: fontFamily.nunitoExtraBold,
  },
  spin: {
    // Add real spin animation in main screen if needed
  }
});