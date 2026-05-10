import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Animated,
  ActivityIndicator,
  AppState,
  AppStateStatus,
  TouchableOpacity,
  Text,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { fontFamily } from '@core/theme/fonts';

import {
  FlashcardCard,
  ReviewButtons,
  ActionButtons,
} from '@features/flashcard/components';
import { SessionComplete } from '@features/flashcard/components/SessionComplete';
import { useFlashcards } from '@features/flashcard/hooks/useFlashcards';
import { flashcardApi } from '@features/flashcard/api/flashcardApi';
import { Flashcard } from '@features/flashcard/types';

interface FlashcardScreenProps {
  chapterId?: string;
  chapterTitle?: string;
  onClose?: () => void;
}

export function FlashcardScreen({
  chapterId,
  chapterTitle = 'Flashcards',
  onClose,
}: FlashcardScreenProps) {
  const themeColors = useThemeColors();
  const flipAnimation = useRef(new Animated.Value(0)).current;
  const appState = useRef(AppState.currentState);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFlashcards = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await flashcardApi.getFlashcardsByChapter(chapterId || '');

      if (response.ok && response.flashcards.length > 0) {
        setFlashcards(response.flashcards);
        console.log(
          `[Flashcard] Loaded ${response.flashcards.length} flashcards using smart scheduling`
        );
      } else {
        setError('No flashcards available for review');
      }
    } catch (err) {
      console.error('Error fetching flashcards:', err);
      setError('Failed to load flashcards');
    } finally {
      setLoading(false);
    }
  }, [chapterId]);

  useEffect(() => {
    fetchFlashcards();
  }, [fetchFlashcards]);

  // handleAppStateChange moved below to fix scope
  const handleAppStateChange = useCallback(
    async (nextAppState: AppStateStatus) => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        console.log('[Flashcard] App has come to foreground');
      } else if (nextAppState.match(/inactive|background/)) {
        console.log('[Flashcard] App has come to background/inactive');
      }
      appState.current = nextAppState;
    },
    []
  );

  const {
    currentCard,
    currentIndex,
    totalCards,
    progress,
    isFlipped,
    selectedDifficulty,
    justCompleted,
    showHint,
    xpEarned,
    accuracy,
    isFinished,
    flipCard,
    nextCard,
    previousCard,
    selectDifficulty,
    markAsKnown,
    toggleHint,
    resetSession,
  } = useFlashcards({ initialCards: flashcards });

  useEffect(() => {
    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => {
      subscription.remove();
    };
  }, [handleAppStateChange]);

  // Reset flip animation when moving to next/previous card
  useEffect(() => {
    flipAnimation.setValue(0);
  }, [currentIndex, flipAnimation]);

  const handleFlip = () => {
    Animated.spring(flipAnimation, {
      toValue: isFlipped ? 0 : 180,
      friction: 8,
      tension: 10,
      useNativeDriver: true,
    }).start();
    flipCard();
  };

  const handleSelectDifficulty = (level: any) => {
    selectDifficulty(level);
    setDropdownOpen(false);
  };

  // LOADING
  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: themeColors.background }]}>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#7C3AED" />
          <Text style={styles.loadingText}>Loading flashcards...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // FINISHED
  if (isFinished) {
    return (
      <SessionComplete
        xpEarned={xpEarned}
        totalCards={totalCards}
        accuracy={accuracy}
        onFinish={onClose || (() => {})}
        onRestart={resetSession}
      />
    );
  }

  // ERROR
  if (error || flashcards.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: themeColors.background }]}>
        <View style={styles.centerContent}>
          <Text style={styles.errorText}>{error || 'No flashcards available'}</Text>
          {error && (
            <Text style={styles.errorSubtext}>
              Please ensure you have created flashcards for this topic.
            </Text>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: themeColors.background }]}>


      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1 }}
      >
        <FlashcardCard
          card={currentCard}
          isFlipped={isFlipped}
          selectedDifficulty={selectedDifficulty}
          justCompleted={justCompleted}
          showHint={showHint}
          currentIndex={currentIndex}
          totalCards={totalCards}
          flipAnimation={flipAnimation}
          onFlip={handleFlip}
          onTapToFlip={handleFlip}
        />

        {/* Navigation arrows below card */}
        <View style={styles.navigationArrowsRow}>
          <TouchableOpacity
            style={[
              styles.navArrowButton, 
              currentIndex === 0 && styles.disabledNavButton
            ]}
            onPress={previousCard}
            disabled={currentIndex === 0 || justCompleted}
          >
            <Text style={styles.navArrowText}>‹</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.navArrowButton,
              currentIndex === totalCards - 1 && styles.disabledNavButton
            ]}
            onPress={nextCard}
            disabled={currentIndex === totalCards - 1 || justCompleted}
          >
            <Text style={styles.navArrowText}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Controls */}
        <View style={styles.controls}>
          {isFlipped && (
            <ReviewButtons
              onSelect={handleSelectDifficulty}
              currentInterval={currentCard.reviewState?.interval_factor ?? 0}
              disabled={justCompleted}
            />
          )}

          <ActionButtons
            showHint={showHint}
            hintText={currentCard.hint}
            onToggleHint={toggleHint}
            onMarkKnown={markAsKnown}
            disabled={justCompleted}
          />



          {/* Prominent Next Button */}
          {selectedDifficulty && !isFinished && (
            <TouchableOpacity
              style={[styles.prominentNextButton, { backgroundColor: '#7C3AED' }]}
              onPress={nextCard}
            >
              <Text style={styles.prominentNextButtonText}>Next Card →</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  closeButton: {
    padding: 8,
  },
  closeIcon: {
    fontSize: 20,
    fontWeight: '600',
    fontFamily: fontFamily.nunitoBold,
  },
  titleContainer: {
    alignItems: 'center',
  },
  screenTitle: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: fontFamily.nunitoBold,
  },
  progressText: {
    fontSize: 12,
    fontFamily: fontFamily.nunitoRegular,
    marginTop: 2,
  },
  container: {
    flex: 1,
  },
  xpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  xpIcon: {
    fontSize: 12,
  },
  xpText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7C3AED',
    fontFamily: fontFamily.nunitoSemiBold,
  },
  scrollContent: {
    padding: 16,
    flexGrow: 1,
  },
  sectionSpacing: {
    marginBottom: 24,
  },
  navigationArrowsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: 24,
    marginBottom: 24,
  },
  navArrowButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    
    shadowColor: '#9CA3AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  navArrowText: {
    color: '#000000',
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '400',
    textAlign: 'center',
    fontFamily: fontFamily.nunitoRegular,
  },
  disabledNavButton: {
    opacity: 0.5,
    backgroundColor: '#F3F4F6',
    borderColor: '#9CA3AF',
  },
  controls: {
    gap: 16,
    zIndex: 1,
    paddingBottom: 20,
  },
  backButton: {
    alignSelf: 'center',
    paddingVertical: 8,
  },
  backButtonText: {
    fontSize: 14,
    fontFamily: fontFamily.nunitoSemiBold,
  },
  prominentNextButton: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  prominentNextButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    fontFamily: fontFamily.nunitoBold,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 12,
    fontFamily: fontFamily.nunitoMedium,
  },
  errorText: {
    fontSize: 16,
    color: '#DC2626',
    textAlign: 'center',
    paddingHorizontal: 24,
    fontWeight: '600',
    fontFamily: fontFamily.nunitoBold,
  },
  errorSubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    paddingHorizontal: 24,
    marginTop: 8,
    fontFamily: fontFamily.nunitoRegular,
  },
});

export default FlashcardScreen;