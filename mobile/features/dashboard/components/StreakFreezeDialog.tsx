import React, { useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ActivityIndicator } from 'react-native';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { Ionicons } from '@expo/vector-icons';
import { applyStreakFreeze } from '@features/dashboard/api/dashboard.api';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import ConfettiCannon from 'react-native-confetti-cannon';

interface Props {
  open: boolean;
  onClose: () => void;
  streakFreeze: number;
  missingDays: number;
  previousStreak: number;
  totalXp?: number;
  longestStreak?: number;
  onBuyMoreFreezes?: () => void;
}

type RootStackParamList = {
  MainTab: { tab?: string };
  TopicDetail: { topicId: number };
  Home: undefined;
  Calendar: undefined;
  Search: undefined;
};

const MAX_STREAK_FREEZES = 5;

export function StreakFreezeDialog({
  open,
  onClose,
  streakFreeze,
  missingDays,
  previousStreak,
  totalXp = 0,
  longestStreak = 0,
  onBuyMoreFreezes,
}: Props) {
  const theme = useThemeColors();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const confettiRef = useRef<ConfettiCannon>(null);

  const [localFreezes, setLocalFreezes] = useState(streakFreeze);
  const [appliedFreeze, setAppliedFreeze] = useState(false);
  const [freezeResult, setFreezeResult] = useState<{
    newStreak: number;
    freezesUsed: number;
    freezeApplied: boolean;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const freezesNeeded = missingDays;
  const freezesShortfall = Math.max(0, freezesNeeded - localFreezes);
  const maxPurchasable = Math.max(0, MAX_STREAK_FREEZES - localFreezes);
  const canRecoverWithPurchase = localFreezes + maxPurchasable >= missingDays;

  const handleApplyFreeze = useCallback(async () => {
    if (missingDays === 0) return;

    setIsLoading(true);
    setError(null);

    try {
      const freezesUsed = Math.min(localFreezes, freezesNeeded);
      const result = await applyStreakFreeze({
        missingDays,
        freezesUsed,
        xpSpent: 0,
        previousStreak,
      });

      const isSuccess = freezesUsed >= freezesNeeded;
      setFreezeResult({
        newStreak: result.current_streak,
        freezesUsed,
        freezeApplied: isSuccess,
      });

      setAppliedFreeze(true);
      setLocalFreezes(result.streak_freeze);

      if (isSuccess) {
        confettiRef.current?.start();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply freeze');
    } finally {
      setIsLoading(false);
    }
  }, [missingDays, localFreezes, freezesNeeded, previousStreak]);

  const handleGoToShop = useCallback(() => {
    onClose();
    if (onBuyMoreFreezes) {
      onBuyMoreFreezes();
    } else {
      // Navigate to MainTab and pass shop as the target tab parameter
      navigation.navigate('MainTab', { tab: 'shop' });
    }
  }, [navigation, onClose, onBuyMoreFreezes]);

  const handleClose = useCallback(() => {
    setAppliedFreeze(false);
    setFreezeResult(null);
    setError(null);
    onClose();
  }, [onClose]);

  const resultStreak = freezeResult?.newStreak ?? previousStreak;
  const freezesAfterApply = localFreezes;

  if (!open) return null;

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
          {/* Confetti Cannon */}
          <ConfettiCannon
            ref={confettiRef}
            count={50}
            origin={{ x: -10, y: 0 }}
            autoStart={false}
            fadeOut={true}
            fallSpeed={3000}
          />
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              {appliedFreeze 
                ? (freezeResult?.freezeApplied ? 'Streak Preserved!' : 'Streak Reset')
                : 'Streak Status'}
            </Text>
            <Text style={[styles.modalSubtitle, { color: theme.textSecondary }]}>
              {missingDays > 0 && !appliedFreeze
                ? `You have ${missingDays} missing day(s)`
                : 'Manage your consistency stats'}
            </Text>
          </View>

          <View style={styles.content}>
            {/* Error Message */}
            {error && (
              <View style={[styles.errorBox, { backgroundColor: `${theme.error}15`, borderColor: `${theme.error}30` }]}>
                <Ionicons name="alert-circle" size={20} color={theme.error} />
                <Text style={[styles.errorText, { color: theme.error }]}>{error}</Text>
              </View>
            )}

            {/* Stats Grid - Current & Longest */}
            <View style={styles.statsGrid}>
              {/* Current Streak Card - Blue */}
              <View style={[styles.statCard, { 
                backgroundColor: `${theme.primary}15`, 
                borderColor: `${theme.primary}30`,
                borderBottomColor: `${theme.primary}50`,
              }]}>
                <View style={styles.statCardHeader}>
                  <Ionicons name="flash" size={16} color={theme.primary} />
                  <Text style={[styles.statCardLabel, { color: theme.primary }]}>CURRENT</Text>
                </View>
                <Text style={[styles.statCardValue, { color: theme.primary }]}>{resultStreak}</Text>
              </View>

              {/* Longest Streak Card - Orange */}
              <View style={[styles.statCard, { 
                backgroundColor: `${theme.warning}15`, 
                borderColor: `${theme.warning}30`,
                borderBottomColor: `${theme.warning}50`,
              }]}>
                <View style={styles.statCardHeader}>
                  <Ionicons name="trophy" size={16} color={theme.warning} />
                  <Text style={[styles.statCardLabel, { color: theme.warning }]}>LONGEST</Text>
                </View>
                <Text style={[styles.statCardValue, { color: theme.warning }]}>
                  {Math.max(longestStreak, resultStreak)}
                </Text>
              </View>
            </View>

            {/* Main Content Area */}
            {!appliedFreeze ? (
              <View style={styles.spaceY}>
                {/* Info Box */}
                <View style={[styles.infoBox, { backgroundColor: theme.tag, borderColor: theme.border }]}>
                  <View style={styles.infoRow}>
                    <View style={styles.infoItem}>
                      <Ionicons name="shield-checkmark" size={20} color={theme.warning} />
                      <Text style={[styles.infoLabel, { color: theme.text }]}>
                        Freezes: {freezesAfterApply}/{MAX_STREAK_FREEZES}
                      </Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Ionicons name="wallet" size={18} color={theme.textMuted} />
                      <Text style={[styles.infoValue, { color: theme.textMuted }]}>
                        {totalXp} XP
                      </Text>
                    </View>
                  </View>

                  {missingDays > 0 && (
                    <View style={[styles.statusRow, { borderTopColor: theme.border }]}>
                      {freezesShortfall > 0 ? (
                        <Text style={[styles.statusText, { 
                          color: canRecoverWithPurchase ? theme.warning : theme.error 
                        }]}>
                          {canRecoverWithPurchase
                            ? `Need ${freezesShortfall} more freeze(s) to save streak.`
                            : 'Not enough freezes available to recover.'}
                        </Text>
                      ) : (
                        <Text style={[styles.statusText, { color: theme.success }]}>
                          Streak can be recovered with your freezes!
                        </Text>
                      )}
                    </View>
                  )}
                </View>

                {/* Action Buttons */}
                <View style={styles.buttonStack}>
                  {freezesShortfall > 0 && canRecoverWithPurchase ? (
                    <>
                      <TouchableOpacity
                        style={[styles.primaryButton, { backgroundColor: theme.primary }]}
                        onPress={handleGoToShop}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.primaryButtonText}>Go to Shop</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.ghostButton}
                        onPress={handleApplyFreeze}
                        disabled={isLoading}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.ghostButtonText, { color: theme.error }]}>
                          Acknowledge Streak Reset
                        </Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <TouchableOpacity
                      style={[
                        styles.primaryButton, 
                        { backgroundColor: missingDays > 0 ? theme.primary : theme.textMuted },
                        missingDays === 0 && styles.disabledButton,
                      ]}
                      onPress={handleApplyFreeze}
                      disabled={missingDays === 0 || isLoading}
                      activeOpacity={0.8}
                    >
                      {isLoading ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <Text style={styles.primaryButtonText}>
                          {missingDays === 0
                            ? 'Up to date'
                            : freezesShortfall > 0
                              ? 'Reset Streak'
                              : 'Restore Streak'}
                        </Text>
                      )}
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={styles.closeButton}
                    onPress={handleClose}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.closeButtonText, { color: theme.textMuted }]}>
                      Close
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              /* Success / Reset State */
              <View style={styles.resultContainer}>
                <View style={[
                  styles.resultIconContainer,
                  { 
                    backgroundColor: freezeResult?.freezeApplied 
                      ? `${theme.success}15` 
                      : `${theme.warning}15`,
                    borderColor: freezeResult?.freezeApplied 
                      ? `${theme.success}30` 
                      : `${theme.warning}30`,
                  }
                ]}>
                  <Ionicons
                    name={freezeResult?.freezeApplied ? 'checkmark-circle' : 'alert'}
                    size={32}
                    color={freezeResult?.freezeApplied ? theme.success : theme.warning}
                  />
                </View>

                <View style={styles.resultTextContainer}>
                  <Text style={[styles.resultTitle, { color: theme.text }]}>
                    {freezeResult?.freezeApplied ? 'Success!' : 'Reset Finished'}
                  </Text>
                  <Text style={[styles.resultMessage, { color: theme.textSecondary }]}>
                    {freezeResult?.freezeApplied
                      ? 'Used streak freezes to preserve your progress.'
                      : 'Your streak was reset to 1. Start fresh from today!'}
                  </Text>
                </View>

                <TouchableOpacity
                  style={[styles.continueButton, { backgroundColor: theme.primary }]}
                  onPress={handleClose}
                  activeOpacity={0.8}
                >
                  <Text style={styles.continueButtonText}>Continue</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 360,
    maxHeight: '80%',
  },
  header: {
    marginBottom: 16,
  },
  modalTitle: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 20,
    textAlign: 'center',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontFamily: fontFamily.nunitoMedium,
    fontSize: 13,
    textAlign: 'center',
  },
  content: {
    gap: 16,
  },
  // Error Box
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  errorText: {
    fontFamily: fontFamily.nunitoSemiBold,
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  statCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  statCardLabel: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 10,
    letterSpacing: 0.5,
  },
  statCardValue: {
    fontFamily: fontFamily.nunitoExtraBold,
    fontSize: 28,
  },
  // Info Box
  infoBox: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoLabel: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 14,
  },
  infoValue: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 14,
  },
  statusRow: {
    paddingTop: 12,
    borderTopWidth: 1,
  },
  statusText: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 13,
    lineHeight: 18,
  },
  spaceY: {
    gap: 16,
  },
  // Buttons
  buttonStack: {
    gap: 10,
  },
  primaryButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledButton: {
    opacity: 0.5,
  },
  primaryButtonText: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 15,
    color: '#fff',
  },
  ghostButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  ghostButtonText: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 14,
  },
  closeButton: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  closeButtonText: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 12,
    letterSpacing: 0.5,
  },
  // Result State
  resultContainer: {
    alignItems: 'center',
    gap: 20,
    paddingVertical: 8,
  },
  resultIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultTextContainer: {
    alignItems: 'center',
    gap: 6,
  },
  resultTitle: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 20,
  },
  resultMessage: {
    fontFamily: fontFamily.nunitoMedium,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 8,
  },
  continueButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  continueButtonText: {
    fontFamily: fontFamily.nunitoBold,
    fontSize: 15,
    color: '#fff',
  },
});
