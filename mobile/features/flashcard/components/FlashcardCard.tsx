import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Modal,
  ScrollView,
} from 'react-native';
import { Flashcard, DifficultyLevel, AnswerContent } from '@features/flashcard/types';
import { fontFamily } from '@core/theme/fonts';
import { useThemeColors } from '@core/hooks/useThemeColors';
import { calculateAccuracy, formatInterval } from '@features/flashcard/utils/srs';
import { flashcardApi } from '@features/flashcard/api/flashcardApi';

interface FlashcardCardProps {
  card: Flashcard;
  isFlipped: boolean;
  selectedDifficulty: DifficultyLevel | null;
  justCompleted: boolean;
  showHint: boolean;
  currentIndex: number;
  totalCards: number;
  flipAnimation: Animated.Value;
  onFlip: () => void;
  onTapToFlip: () => void;
}

interface CardStyle {
  borderColor: string;
  backgroundColor: string;
  titleColor: string;
  badgeColor: string;
  badgeBg: string;
}

const COMPLETION_COLORS: CardStyle = {
  borderColor: '#7C3AED',
  backgroundColor: '#EDE9FE',
  titleColor: '#7C3AED',
  badgeColor: '#FFFFFF',
  badgeBg: '#7C3AED',
};

const DEFAULT_COLORS: CardStyle = {
  borderColor: '#E5E7EB',
  backgroundColor: '#FFFFFF',
  titleColor: '#1F2937',
  badgeColor: '#6B7280',
  badgeBg: '#F3F4F6',
};

const DIFFICULTY_COLORS: Record<DifficultyLevel, CardStyle> = {
  again: {
    borderColor: '#DC2626',
    backgroundColor: '#FEE2E2',
    titleColor: '#DC2626',
    badgeColor: '#FFFFFF',
    badgeBg: '#DC2626',
  },
  hard: {
    borderColor: '#DC2626',
    backgroundColor: '#FEE2E2',
    titleColor: '#DC2626',
    badgeColor: '#FFFFFF',
    badgeBg: '#DC2626',
  },
  good: {
    borderColor: '#EAB308',
    backgroundColor: '#FEFCE8',
    titleColor: '#CA8A04',
    badgeColor: '#FFFFFF',
    badgeBg: '#EAB308',
  },
  easy: {
    borderColor: '#22C55E',
    backgroundColor: '#F0FDF4',
    titleColor: '#16A34A',
    badgeColor: '#FFFFFF',
    badgeBg: '#22C55E',
  },
};

/**
 * Extract content for display from various formats
 */
function getContentText(content: any): string {
  if (!content) return '';
  if (typeof content === 'string') return content;
  if (typeof content === 'object') {
    // TipTap JSON structure
    if (content.content && Array.isArray(content.content)) {
      return flashcardApi.extractTextFromTiptap(content);
    }
    return '';
  }
  return String(content);
}

function getAnswerContent(answer: any): AnswerContent {
  if (!answer) return { correct: '' };
  if (answer.correct !== undefined) return answer;
  return { correct: answer };
}


export function FlashcardCard({
  card,
  isFlipped,
  selectedDifficulty,
  justCompleted,
  showHint,
  currentIndex,
  totalCards,
  flipAnimation,
  onFlip,
  onTapToFlip,
}: FlashcardCardProps) {
  const themeColors = useThemeColors();
  const isDark = themeColors.isDark;
  const [showExplanation, setShowExplanation] = useState(false);

  const getCardStyle = (): CardStyle & { shadowColor: string } => {
    if (justCompleted) return { ...COMPLETION_COLORS, shadowColor: '#7C3AED' };
    if (selectedDifficulty) {
      const colors = DIFFICULTY_COLORS[selectedDifficulty];
      return { ...colors, shadowColor: colors.borderColor };
    }
    
    return {
      borderColor: isDark ? '#374151' : '#E5E7EB',
      backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
      titleColor: isDark ? '#F9FAFB' : '#1F2937',
      badgeColor: isDark ? '#9CA3AF' : '#6B7280',
      badgeBg: isDark ? '#374151' : '#F3F4F6',
      shadowColor: isDark ? '#000000' : 'rgba(0,0,0,0.1)',
    };
  };

  const style = getCardStyle();
  const answerContent = getAnswerContent(card.answer);
  const questionText = getContentText(card.question);
  const answerText = getContentText(answerContent.correct);
  const explanationText = getContentText(answerContent.explanation);

  const accuracy = card.reviewState
    ? calculateAccuracy(card.reviewState.repetition, card.reviewState.lapses)
    : 0;

  const frontInterpolate = flipAnimation.interpolate({
    inputRange: [0, 180],
    outputRange: ['0deg', '180deg'],
  });

  const backInterpolate = flipAnimation.interpolate({
    inputRange: [0, 180],
    outputRange: ['180deg', '360deg'],
  });

  const frontOpacity = flipAnimation.interpolate({
    inputRange: [0, 90, 180],
    outputRange: [1, 0, 0],
  });

  const backOpacity = flipAnimation.interpolate({
    inputRange: [0, 90, 180],
    outputRange: [0, 0, 1],
  });

  const getReviewText = () => {
    if (!selectedDifficulty) return '';
    if (selectedDifficulty === 'easy') {
      return 'You will see this again in 2 days';
    }
    const timeTexts: Record<DifficultyLevel, string> = {
      again: 'Immediate review',
      hard: 'in 1 minute',
      good: 'in 5 minutes',
      easy: 'in 2 days',
    };
    return `You will see this again ${timeTexts[selectedDifficulty]}`;
  };

  return (
    <>
      <View style={styles.cardContainer}>
        {/* Front Side */}
        <Animated.View
          pointerEvents={isFlipped ? 'none' : 'auto'}
          style={[
            styles.card,
            {
              borderColor: style.borderColor,
              backgroundColor: style.backgroundColor,
              transform: [
                { perspective: 1000 },
                { rotateY: frontInterpolate }
              ],
              opacity: frontOpacity,
              shadowColor: style.shadowColor,
              shadowOpacity: selectedDifficulty ? 0.3 : 0.1,
              shadowRadius: 15,
              elevation: selectedDifficulty ? 10 : 8,
            },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={[styles.sideBadge, { backgroundColor: isDark ? '#374151' : '#F3F4F6' }]}>
              <Text style={[styles.sideBadgeText, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
                Front
              </Text>
            </View>

            {/* Repeat Badge */}
            {card.isRepeat && (
              <View style={[styles.sideBadge, { backgroundColor: isDark ? '#2D1B4D' : '#EDE9FE', borderWidth: 1, borderColor: '#7C3AED' }]}>
                <Text style={[styles.sideBadgeText, { color: '#A78BFA' }]}>
                  🧠 Repeat
                </Text>
              </View>
            )}

            <View style={[styles.counterBadge, { backgroundColor: isDark ? '#374151' : '#F3F4F6' }]}>
              <Text style={[styles.counterText, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
                {currentIndex + 1} / {totalCards}
              </Text>
            </View>
          </View>

          <TouchableOpacity style={styles.cardContent} onPress={onTapToFlip} activeOpacity={0.9}>
            <Text style={[styles.cardTitle, { color: style.titleColor }]} numberOfLines={8}>
              {questionText || 'Question not available'}
            </Text>
            <Text style={[styles.tapHint, { color: isDark ? '#9CA3AF' : '#9CA3AF' }]}>Tap to reveal answer</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.flipButton} onPress={onFlip}>
            <Text style={styles.flipButtonText}>Show Answer</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Back Side */}
        <Animated.View
          pointerEvents={isFlipped ? 'auto' : 'none'}
          style={[
            styles.card,
            styles.cardBack,
            {
              borderColor: style.borderColor,
              backgroundColor: style.backgroundColor,
              transform: [
                { perspective: 1000 },
                { rotateY: backInterpolate }
              ],
              opacity: backOpacity,
              shadowColor: style.shadowColor,
              shadowOpacity: selectedDifficulty ? 0.3 : 0.1,
              shadowRadius: 15,
              elevation: selectedDifficulty ? 10 : 8,
            },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={[styles.sideBadge, { backgroundColor: style.badgeBg }]}>
              <Text style={[styles.sideBadgeText, { color: style.badgeColor }]}>
                Back
              </Text>
            </View>

            <View style={[styles.counterBadge, { backgroundColor: style.badgeBg }]}>
              <Text style={[styles.counterText, { color: style.badgeColor }]}>
                {currentIndex + 1} / {totalCards}
              </Text>
            </View>
          </View>

          <ScrollView 
            contentContainerStyle={styles.cardScrollContent} 
            showsVerticalScrollIndicator={false}
          >
            <Text style={[styles.answerLabel, { color: isDark ? '#9CA3AF' : style.titleColor }]}>
              Answer
            </Text>
            <Text style={[styles.answerText, { color: style.titleColor }]} numberOfLines={6}>
              {answerText || 'Answer not available'}
            </Text>

            {/* Accuracy Badge */}
            {accuracy !== 0 && card.reviewState && (
              <View style={styles.badgeRow}>
                <View
                  style={[
                    styles.accuracyBadge,
                    accuracy >= 80 && styles.accuracyGood,
                    accuracy >= 50 && accuracy < 80 && styles.accuracyWarning,
                    accuracy < 50 && styles.accuracyPoor,
                  ]}
                >
                  <Text style={styles.accuracyText}>{accuracy}% Accuracy</Text>
                </View>
                <Text style={styles.statsText}>
                  {card.reviewState.repetition} times • {card.reviewState.lapses} lapses
                </Text>
              </View>
            )}

            {selectedDifficulty && (
              <Text style={[styles.reviewText, { color: style.titleColor }]}>
                {getReviewText()}
              </Text>
            )}

            {showHint && card.hint && (
              <View style={[styles.hintContainer, isDark && { backgroundColor: '#422006', borderColor: '#854D0E' }]}>
                <Text style={[styles.hintLabel, isDark && { color: '#FDE047' }]}>💡 Hint</Text>
                <Text style={[styles.hintText, isDark && { color: '#EAB308' }]}>{card.hint}</Text>
              </View>
            )}

            {/* Explanation Button */}
            {explanationText && (
              <TouchableOpacity
                style={[styles.explanationButton, { borderColor: style.borderColor, backgroundColor: isDark ? '#374151' : '#F9FAFB' }]}
                onPress={() => setShowExplanation(true)}
              >
                <Text style={[styles.explanationButtonText, { color: style.titleColor }]}>
                  ℹ️ Explanation
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity onPress={onTapToFlip}>
              <Text style={styles.tapBackHint}>Tap to flip back</Text>
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      </View>

      {/* Explanation Modal */}
      <Modal visible={showExplanation} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={[styles.modalContent, { backgroundColor: themeColors.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: themeColors.text }]}>Explanation</Text>
              <TouchableOpacity onPress={() => setShowExplanation(false)}>
                <Text style={[styles.closeButton, { color: themeColors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <Text style={[styles.explanationText, { color: themeColors.text }]}>
                {explanationText}
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    height: 340,
    position: 'relative',
  },
  card: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 20,
    borderWidth: 2,
    backgroundColor: '#FFFFFF',
    padding: 20,
    backfaceVisibility: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  cardBack: {
    transform: [{ rotateY: '180deg' }],
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    flexWrap: 'wrap',
    gap: 8,
  },
  sideBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  sideBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    fontFamily: fontFamily.nunitoSemiBold,
  },
  counterBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  counterText: {
    fontSize: 12,
    fontWeight: '600',
    fontFamily: fontFamily.nunitoSemiBold,
  },
  cardContent: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 8,
  },
  cardScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 8,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    color: '#1F2937',
    fontFamily: fontFamily.nunitoBold,
    lineHeight: 24,
  },
  answerLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    fontFamily: fontFamily.nunitoSemiBold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  answerText: {
    fontSize: 15,
    color: '#4B5563',
    textAlign: 'left',
    lineHeight: 22,
    fontFamily: fontFamily.nunitoRegular,
    marginBottom: 12,
  },
  badgeRow: {
    marginVertical: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  accuracyBadge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  accuracyGood: {
    backgroundColor: '#D1FAE5',
    borderWidth: 1,
    borderColor: '#6EE7B7',
  },
  accuracyWarning: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  accuracyPoor: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  accuracyText: {
    fontSize: 12,
    fontWeight: '600',
    fontFamily: fontFamily.nunitoSemiBold,
  },
  statsText: {
    fontSize: 11,
    color: '#6B7280',
    fontFamily: fontFamily.nunitoRegular,
  },
  tapHint: {
    marginTop: 16,
    fontSize: 12,
    color: '#9CA3AF',
    fontFamily: fontFamily.nunitoRegular,
    textAlign: 'center',
  },
  reviewText: {
    marginVertical: 12,
    fontSize: 12,
    textAlign: 'center',
    fontFamily: fontFamily.nunitoMedium,
    fontWeight: '500',
  },
  hintContainer: {
    marginVertical: 12,
    backgroundColor: '#FEFCE8',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#EAB308',
  },
  hintLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#854D0E',
    marginBottom: 6,
    fontFamily: fontFamily.nunitoSemiBold,
  },
  hintText: {
    fontSize: 13,
    color: '#A16207',
    fontFamily: fontFamily.nunitoRegular,
    lineHeight: 18,
  },
  explanationButton: {
    marginVertical: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
  },
  explanationButtonText: {
    fontSize: 13,
    fontWeight: '600',
    fontFamily: fontFamily.nunitoSemiBold,
  },
  tapBackHint: {
    marginTop: 12,
    fontSize: 12,
    color: '#9CA3AF',
    fontFamily: fontFamily.nunitoRegular,
    textAlign: 'center',
  },
  flipButton: {
    alignSelf: 'center',
    backgroundColor: '#7C3AED',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 4,
  },
  flipButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: fontFamily.nunitoSemiBold,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    fontFamily: fontFamily.nunitoBold,
    color: '#1F2937',
  },
  closeButton: {
    fontSize: 24,
    color: '#6B7280',
    padding: 8,
  },
  modalBody: {
    paddingBottom: 24,
  },
  explanationText: {
    fontSize: 15,
    lineHeight: 22,
    color: '#4B5563',
    fontFamily: fontFamily.nunitoRegular,
  },
});

export default FlashcardCard;
