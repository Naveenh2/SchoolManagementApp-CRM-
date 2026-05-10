import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Pressable } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';

interface StreakFreezeShopDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  owned: number;
  totalXp: number;
  isPending: boolean;
  onBuy: (quantity: number) => void;
}

export const StreakFreezeShopDialog: React.FC<StreakFreezeShopDialogProps> = ({
  open,
  onOpenChange,
  owned,
  totalXp,
  isPending,
  onBuy,
}) => {
  const [quantity, setQuantity] = useState(1);
  const maxCanBuy = Math.max(0, 5 - owned);
  const cost = quantity * 100;
  const canAfford = totalXp >= cost;
  const themeColors = useThemeColors();

  const handleBuy = () => {
    if (canAfford && quantity > 0) {
      onBuy(quantity);
    }
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={() => onOpenChange(false)}
    >
      <Pressable 
        style={styles.overlay} 
        onPress={() => onOpenChange(false)}
      >
        <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
        
        <Pressable style={[styles.content, { backgroundColor: themeColors.card, shadowColor: themeColors.shadow }]} onPress={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <View style={[styles.iconCircle, { backgroundColor: themeColors.info + '15' }]}>
              <MaterialCommunityIcons name="snowflake" size={32} color={themeColors.info} />
            </View>
            <Text style={[styles.title, { color: themeColors.text }]}>Streak Freeze</Text>
            <Text style={[styles.subtitle, { color: themeColors.textSecondary }]}>
              Keep your streak alive even if you miss a day!
            </Text>
          </View>

          <View style={styles.statsContainer}>
            <View style={[styles.statBox, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
              <Text style={[styles.statLabel, { color: themeColors.textMuted }]}>OWNED</Text>
              <Text style={[styles.statValue, { color: themeColors.text }]}>{owned}/5</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
              <Text style={[styles.statLabel, { color: themeColors.textMuted }]}>MAX BUY</Text>
              <Text style={[styles.statValue, { color: themeColors.text }]}>{maxCanBuy}</Text>
            </View>
          </View>

          {maxCanBuy > 0 ? (
            <View style={styles.purchaseSection}>
              <View style={[styles.quantityContainer, { backgroundColor: themeColors.surface }]}>
                <TouchableOpacity 
                  style={[styles.qBtn, { backgroundColor: themeColors.card, shadowColor: themeColors.shadow }, quantity <= 1 && styles.qBtnDisabled]}
                  onPress={() => setQuantity(q => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                >
                  <MaterialCommunityIcons name="minus" size={20} color={quantity <= 1 ? themeColors.textMuted : themeColors.text} />
                </TouchableOpacity>
                
                <View style={styles.quantityDisplay}>
                  <Text style={[styles.quantityText, { color: themeColors.text }]}>{quantity}</Text>
                </View>

                <TouchableOpacity 
                  style={[styles.qBtn, { backgroundColor: themeColors.card, shadowColor: themeColors.shadow }, quantity >= maxCanBuy && styles.qBtnDisabled]}
                  onPress={() => setQuantity(q => Math.min(maxCanBuy, q + 1))}
                  disabled={quantity >= maxCanBuy}
                >
                  <MaterialCommunityIcons name="plus" size={20} color={quantity >= maxCanBuy ? themeColors.textMuted : themeColors.text} />
                </TouchableOpacity>
              </View>

              <View style={styles.totalCostRow}>
                <Text style={[styles.totalLabel, { color: themeColors.textSecondary }]}>Total Cost:</Text>
                <View style={[styles.costBadge, { backgroundColor: themeColors.primary + '15' }]}>
                  <MaterialCommunityIcons name="flash" size={14} color={canAfford ? themeColors.primary : themeColors.error} />
                  <Text style={[styles.costValue, { color: canAfford ? themeColors.primary : themeColors.error }]}>
                    {cost} XP
                  </Text>
                </View>
              </View>

              <TouchableOpacity 
                style={[
                  styles.buyButton,
                  (!canAfford || isPending) && styles.buyButtonDisabled
                ]}
                onPress={handleBuy}
                disabled={!canAfford || isPending}
              >
                <LinearGradient
                   colors={canAfford ? [themeColors.primary, themeColors.primary] : [themeColors.surface, themeColors.border]}
                   start={{ x: 0, y: 0 }}
                   end={{ x: 1, y: 0 }}
                   style={styles.buyGradient}
                >
                  <Text style={styles.buyButtonText}>
                    {isPending ? 'PROCESSING...' : `BUY ${quantity} FREEZE${quantity > 1 ? 'S' : ''}`}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.maxedOut}>
              <MaterialCommunityIcons name="check-circle" size={24} color={themeColors.success} />
              <Text style={[styles.maxedText, { color: themeColors.textSecondary }]}>You&apos;ve reached the maximum capacity!</Text>
            </View>
          )}

          <TouchableOpacity 
            style={styles.closeBtn}
            onPress={() => onOpenChange(false)}
          >
            <Text style={[styles.closeBtnText, { color: themeColors.textSecondary }]}>CANCEL</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  content: {
    width: '100%',
    borderRadius: 32,
    padding: 24,
    alignItems: 'center',
    elevation: 20,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontFamily: fontFamily.nunitoExtraBold,
    color: '#1E293B',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: fontFamily.nunitoMedium,
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statBox: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 10,
    fontFamily: fontFamily.nunitoBold,
    letterSpacing: 1,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontFamily: fontFamily.nunitoExtraBold,
  },
  purchaseSection: {
    width: '100%',
    alignItems: 'center',
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    padding: 6,
    marginBottom: 20,
  },
  qBtn: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  qBtnDisabled: {
    backgroundColor: 'transparent',
    elevation: 0,
    shadowOpacity: 0,
  },
  quantityDisplay: {
    width: 60,
    alignItems: 'center',
  },
  quantityText: {
    fontSize: 20,
    fontFamily: fontFamily.nunitoExtraBold,
  },
  totalCostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 8,
  },
  totalLabel: {
    fontSize: 14,
    fontFamily: fontFamily.nunitoSemiBold,
  },
  costBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  costValue: {
    fontSize: 14,
    fontFamily: fontFamily.nunitoExtraBold,
  },
  insufficientFunds: {
    // left empty or removed as logic moved to inline
  },
  buyButton: {
    width: '100%',
    height: 56,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
  },
  buyButtonDisabled: {
    opacity: 1,
  },
  buyGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buyButtonText: {
    fontSize: 16,
    fontFamily: fontFamily.nunitoExtraBold,
    color: 'white',
    letterSpacing: 0.5,
  },
  maxedOut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 16,
    marginBottom: 8,
  },
  maxedText: {
    fontSize: 14,
    fontFamily: fontFamily.nunitoSemiBold,
  },
  closeBtn: {
    paddingVertical: 8,
  },
  closeBtnText: {
    fontSize: 13,
    fontFamily: fontFamily.nunitoExtraBold,
    letterSpacing: 1,
  },
});