import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { Flashcard, DifficultyLevel, CardReview, ReviewState } from '@features/flashcard/types';
import {
  calculateNextIntervalByRating,
  calculateAccuracy,
  INTERVAL_LADDER,
  ratingToIntervalMap,
} from '@features/flashcard/utils/srs';
import { AppState } from 'react-native';
import { flashcardApi } from '@features/flashcard/api/flashcardApi';

interface UseFlashcardsOptions {
  initialCards: Flashcard[];
}

interface UseFlashcardsReturn {
  currentCard: Flashcard;
  currentIndex: number;
  totalCards: number;
  progress: number;
  isFlipped: boolean;
  selectedDifficulty: DifficultyLevel | null;
  justCompleted: boolean;
  showHint: boolean;
  completedCardIds: (string | number)[];
  xpEarned: number;
  accuracy: number;
  flipCard: () => void;
  nextCard: () => void;
  previousCard: () => void;
  selectDifficulty: (level: DifficultyLevel) => void;
  markAsKnown: () => void;
  toggleHint: () => void;
  resetSession: () => void;
  isFinished: boolean;
}

const XP_PER_CARD = 4;

export function useFlashcards({ initialCards }: UseFlashcardsOptions): UseFlashcardsReturn {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel | null>(null);
  const [justCompleted, setJustCompleted] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [completedCardIds, setCompletedCardIds] = useState<(string | number)[]>([]);
  const [xpEarned, setXpEarned] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [reviewedCards, setReviewedCards] = useState<Map<string | number, ReviewState>>(new Map());
  const sessionDataRef = useRef<Array<{ flashcard: Flashcard; reviewState?: ReviewState }>>(
    []
  );

  const [isFinished, setIsFinished] = useState(false);

  const currentCard = initialCards[currentIndex] || {
    id: '',
    question: '',
    answer: { correct: '' },
    hint: '',
  };
  const totalCards = initialCards.length;
  const progress = totalCards > 0 ? ((currentIndex + 1) / totalCards) * 100 : 0;

  // Session-wide accuracy
  const sessionAccuracy = useMemo(() => {
    if (completedCardIds.length === 0) return 0;
    // For simplicity in this session, we can track it. 
    // But since we want to match web, we can calculate it from the reviewedCards map.
    let totalLapses = 0;
    let totalReps = 0;
    reviewedCards.forEach((state) => {
      totalReps += state.repetition;
      totalLapses += state.lapses;
    });
    if (totalReps === 0) return 0;
    return Math.round(((totalReps - totalLapses) / totalReps) * 100);
  }, [reviewedCards, completedCardIds]);

  // Calculate accuracy for current card
  const accuracy = currentCard?.reviewState
    ? calculateAccuracy(currentCard.reviewState.repetition, currentCard.reviewState.lapses)
    : 0;

  const flipCard = useCallback(() => {
    setIsFlipped((prev) => !prev);
    setShowHint(false);
  }, []);

  const resetCardState = useCallback(() => {
    setIsFlipped(false);
    setSelectedDifficulty(null);
    setShowHint(false);
    setJustCompleted(false);
  }, []);

  const nextCard = useCallback(() => {
    if (currentIndex < totalCards - 1) {
      setCurrentIndex((prev) => prev + 1);
      resetCardState();
    } else {
      setIsFinished(true);
    }
  }, [currentIndex, totalCards, resetCardState]);

  const previousCard = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      resetCardState();
      setIsFinished(false);
    }
  }, [currentIndex, resetCardState]);

  const selectDifficulty = useCallback((level: DifficultyLevel) => {
    setSelectedDifficulty(level);
  }, []);

  /**
   * Save review to database using SRS algorithm
   */
  const saveReviewToDatabase = useCallback(
    async (card: Flashcard, difficulty: DifficultyLevel) => {
      try {
        const currentInterval = card.reviewState?.interval_factor ?? 0;
        const { newInterval, nextReviewAt } = calculateNextIntervalByRating(
          currentInterval,
          difficulty
        );

        const updatedReviewState: ReviewState = {
          id: card.reviewState?.id ?? 0,
          student_id: card.reviewState?.student_id ?? 0,
          flashcard_id: typeof card.id === 'string' ? parseInt(card.id) : card.id,
          interval_factor: newInterval,
          next_review_at: nextReviewAt,
          repetition: (card.reviewState?.repetition ?? 0) + 1,
          lapses:
            ['hard', 'again'].includes(difficulty)
              ? (card.reviewState?.lapses ?? 0) + 1
              : (card.reviewState?.lapses ?? 0),
          last_quality: difficulty,
          last_reviewed_at: new Date(),
          created_at: card.reviewState?.created_at ?? new Date(),
          updated_at: new Date(),
        };

        // Save to database
        const saveResult = await flashcardApi.saveReview({
          flashcard_id: typeof card.id === 'string' ? parseInt(card.id) : card.id,
          difficulty,
          interval_factor: newInterval,
          next_review_at: nextReviewAt.toISOString(),
          repetition: updatedReviewState.repetition,
          lapses: updatedReviewState.lapses,
        });

        if (saveResult.ok) {
          // Update XP locally from response
          if (saveResult.xpEarned) {
            setXpEarned((prev) => prev + (saveResult.xpEarned || 0));
          }

          // Update local state
          setReviewedCards((prev) => {
            const newMap = new Map(prev);
            newMap.set(card.id, updatedReviewState);
            return newMap;
          });

          // Also mark as known to track progress in current session
          if (!completedCardIds.includes(card.id)) {
            setCompletedCardIds((prev) => [...prev, card.id]);
          }

          // Delay and move to next card
          setTimeout(() => {
            nextCard();
          }, 800);
        } else {
          console.error('Failed to save review:', saveResult.error);
        }
      } catch (error) {
        console.error('Error saving review to database:', error);
      }
    },
    [completedCardIds, nextCard]
  );

  const markAsKnown = useCallback(() => {
    if (!currentCard.id) return;

    if (!completedCardIds.includes(currentCard.id)) {
      setCompletedCardIds((prev) => [...prev, currentCard.id]);
      setXpEarned((prev) => prev + XP_PER_CARD);
    }
    setJustCompleted(true);

    // Delay before moving to next card
    setTimeout(() => {
      nextCard();
    }, 800);
  }, [currentCard.id, completedCardIds, nextCard]);

  /**
   * Handle difficulty selection and save to DB
   */
  const handleSelectDifficulty = useCallback(
    async (level: DifficultyLevel) => {
      if (isProcessing) return;

      setSelectedDifficulty(level);
      setIsProcessing(true);

      try {
        await saveReviewToDatabase(currentCard, level);
      } finally {
        setIsProcessing(false);
      }
    },
    [currentCard, isProcessing, saveReviewToDatabase]
  );

  // Override selectDifficulty to use the new handler
  const originalSelectDifficulty = selectDifficulty;

  const toggleHint = useCallback(() => {
    setShowHint((prev) => !prev);
  }, []);

  const resetSession = useCallback(() => {
    setCurrentIndex(0);
    setCompletedCardIds([]);
    setXpEarned(0);
    setReviewedCards(new Map());
    sessionDataRef.current = [];
    setIsFinished(false);
    resetCardState();
  }, [resetCardState]);

  // Auto-save session on app background/inactive (React Native)
  useEffect(() => {
    const handleAppStateChange = async (nextAppState: string) => {
      if (['background', 'inactive'].includes(nextAppState) && sessionDataRef.current.length > 0) {
        try {
          const sessionData = {
            learningQueue: sessionDataRef.current,
          };
          // Use client for better auth handling if possible, or keep simple fetch
          await fetch('/api/flashcard/v1/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(sessionData),
            keepalive: true,
          }).catch((err) => console.error('Failed to save session:', err));
        } catch (error) {
          console.error('Error in AppState handler:', error);
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, []);

  return {
    currentCard,
    currentIndex,
    totalCards,
    progress,
    isFlipped,
    selectedDifficulty,
    justCompleted,
    showHint,
    completedCardIds,
    xpEarned,
    accuracy: sessionAccuracy || accuracy,
    isFinished,
    flipCard,
    nextCard,
    previousCard,
    selectDifficulty: handleSelectDifficulty,
    markAsKnown,
    toggleHint,
    resetSession,
  };
}
