import React from 'react';
import { View, Text, StyleSheet, Image, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '@core/theme/colors';
import { fontFamily } from '@core/theme/fonts';
import { AvatarData, RARITY_CONFIG } from '@features/shop/types/shop-types';

interface ShopHeroProps {
  selectedAvatar?: AvatarData;
  userName: string;
  totalXp: number;
}

void Dimensions.get('window'); // Dimension access for potential future use

const getInitials = (name: string) =>
  name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

export const ShopHero: React.FC<ShopHeroProps> = ({ selectedAvatar, userName, totalXp }) => {
  const rarityCfg = selectedAvatar && selectedAvatar.rarity in RARITY_CONFIG 
    ? RARITY_CONFIG[selectedAvatar.rarity as keyof typeof RARITY_CONFIG] 
    : null;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#4C1D95', '#7C3AED', '#A855F7']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.content}>
          <View style={styles.mainInfo}>
            {/* Avatar Preview */}
            <View style={styles.avatarContainer}>
              <View style={[
                styles.avatarFrame,
                selectedAvatar ? styles.avatarFrameSelected : styles.avatarFrameDefault
              ]}>
                {selectedAvatar ? (
                  <Image 
                    source={{ uri: selectedAvatar.imageUrl }} 
                    style={styles.avatarImage} 
                    resizeMode="contain"
                  />
                ) : (
                  <Text style={styles.initialsText}>{getInitials(userName)}</Text>
                )}
              </View>
              
              {selectedAvatar && rarityCfg && (
                <LinearGradient
                  colors={rarityCfg.gradient}
                  style={styles.rarityBadge}
                >
                  <MaterialCommunityIcons name={rarityCfg.icon} size={14} color="white" />
                </LinearGradient>
              )}
            </View>

            {/* User Info */}
            <View style={styles.infoContainer}>
              <Text style={styles.label}>ACTIVE AVATAR</Text>
              <Text style={styles.avatarName} numberOfLines={1}>
                {selectedAvatar ? selectedAvatar.name.replace(/^(Boy |Girl )/, "") : "Default Initials"}
              </Text>
              {selectedAvatar && (
                <View style={[styles.rarityTextBadge, { backgroundColor: rarityCfg?.badgeBg }]}>
                  <Text style={[styles.rarityText, { color: rarityCfg?.badgeText }]}>
                    {selectedAvatar.rarity}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* XP Balance moved down/right for better visibility */}
          <View style={styles.footer}>
            <View style={styles.xpCard}>
              <Text style={styles.xpLabel}>TOTAL BALANCE</Text>
              <View style={styles.xpValueRow}>
                <MaterialCommunityIcons name="flash" size={18} color="#FFD700" />
                <Text style={styles.xpText}>{totalXp.toLocaleString()}</Text>
                <Text style={styles.xpUnit}> XP</Text>
              </View>
            </View>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 24,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  gradient: {
    padding: 20,
    width: '100%',
  },
  content: {
    gap: 16,
  },
  mainInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarContainer: {
    position: 'relative',
  },
  avatarFrame: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(11, 17, 136, 0.1)',
  },
  avatarFrameSelected: {
    backgroundColor: 'rgba(30, 58, 138, 0.4)',
  },
  avatarFrameDefault: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
  },
  avatarImage: {
    width: '80%',
    height: '80%',
  },
  initialsText: {
    fontSize: 28,
    fontFamily: fontFamily.nunitoExtraBold,
    color: 'rgba(255,255,255,0.8)',
  },
  rarityBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.black,
  },
  infoContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  label: {
    fontSize: 10,
    fontFamily: fontFamily.nunitoBold,
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  avatarName: {
    fontSize: 22,
    fontFamily: fontFamily.nunitoExtraBold,
    color: colors.white,
    marginBottom: 6,
  },
  rarityTextBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 10,
  },
  rarityText: {
    fontSize: 10,
    fontFamily: fontFamily.nunitoExtraBold,
    textTransform: 'uppercase',
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    paddingTop: 12,
    marginTop: 4,
  },
  xpCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  xpLabel: {
    fontSize: 10,
    fontFamily: fontFamily.nunitoExtraBold,
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1,
  },
  xpValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  xpText: {
    fontSize: 20,
    fontFamily: fontFamily.nunitoExtraBold,
    color: colors.white,
    marginLeft: 6,
  },
  xpUnit: {
    fontSize: 12,
    fontFamily: fontFamily.nunitoBold,
    color: '#FFD700',
    marginTop: 4,
    marginLeft: 2,
  },
});