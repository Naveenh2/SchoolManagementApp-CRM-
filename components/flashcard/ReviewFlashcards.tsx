"use client";

import { useEffect, useRef, useState } from "react";
import { Flashcard, ReviewQuality } from "@prisma/client";
import { ReviewButtons } from "@/components/flashcard/ReviewButton";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { NextCard } from "@/app/api/flashcard/type";
import { FlashcardScheduler } from "@/features/flashcard/service/flashcard";
import FlashcardContainer from "./card/FlashcardContainer";
import { createSessionCompleteCard } from "@/lib/srs";
import { SESSION_COMPLETE_ID } from "@/features/flashcard/service/types";

type ReviewRatingKey = "again" | "hard" | "good" | "easy";

const CARD_RATING_CLASS_MAP: Record<ReviewRatingKey, string> = {
  again: "flashcard-review-card--again",
  hard: "flashcard-review-card--hard",
  good: "flashcard-review-card--good",
  easy: "flashcard-review-card--easy",
};

const HEADER_RATING_CLASS_MAP: Record<ReviewRatingKey, string> = {
  again: "flashcard-review-header--again",
  hard: "flashcard-review-header--hard",
  good: "flashcard-review-header--good",
  easy: "flashcard-review-header--easy",
};

export function ReviewFlashcards() {
  const [showAnswer, setShowAnswer] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);

  // Scheduler state
  const [cards, setCards] = useState<NextCard[]>([]);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [totalSessionCards, setTotalSessionCards] = useState(0);
  const [ratings, setRatings] = useState<Record<number, ReviewQuality>>({});
  const schedulerRef = useRef<FlashcardScheduler | null>(null);
  const currentCard = cards[currentCardIndex];

  useEffect(() => {
    async function initializeScheduler() {
      try {
        const schedulerObj = new FlashcardScheduler();
        await schedulerObj.init();
        setTotalSessionCards(schedulerObj.getTotalCardsLength());
        const nextCard = await schedulerObj.getNextCard();
        setCards([...(nextCard ? [nextCard] : [])]);
        schedulerRef.current = schedulerObj;
      } finally {
        setIsInitializing(false);
      }
    }

    const handleBeforeUnload = () => {
      if (schedulerRef.current) {
        const data = schedulerRef.current.getSessionData();
        if (data) {
          const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
          navigator.sendBeacon("/api/flashcard/v1/session", blob);
        }
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    initializeScheduler();

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      if (schedulerRef.current) {
        void schedulerRef.current.saveSession();
      }
    };
  }, []);


  useEffect(() => {
    const ensureCardAvailable = async () => {
      if (cards.length === 0 && schedulerRef.current) {
        const next = await schedulerRef.current.getNextCard();

        if (next) {
          setCards([next]);
          setCurrentCardIndex(0);
        }
      }
    };

    ensureCardAvailable();
  }, [cards.length]);

  const getCardColorClass = () => {
    const card = cards[currentCardIndex];
    if (!card) return "";

    // Additional check: if already reviewed with same rating, prevent re-submission
    const cardId = card.flashcard.id;
    const rating = ratings[cardId];

    if (!rating) {
      return ""; // default style
    }

    return CARD_RATING_CLASS_MAP[rating as ReviewRatingKey] ?? "";
  };

  const getHeaderAccentClass = () => {
    const card = cards[currentCardIndex];
    if (!card) return "";
    const rating = ratings[card.flashcard.id];
    if (!rating) return "";
    return HEADER_RATING_CLASS_MAP[rating as ReviewRatingKey] ?? "";
  };

  const handleReview = async (rating: ReviewQuality) => {
    const card = cards[currentCardIndex];
    if (!card) return;

    // Additional check: if already reviewed with same rating, prevent re-submission
    const cardId = card.flashcard.id;

    if (isProcessing) return;

    // Prevent duplicate DB call
    if (ratings[cardId] === rating) return;

    setIsProcessing(true);

    try {
      await schedulerRef.current?.processAnswer(card, rating);
      setRatings((prev) => ({
        ...prev,
        [cardId]: rating,
      }));
    } finally {
      setIsProcessing(false);
      handleRevealAnswer();
    }
  };

  const handlePrevious = () => {
    if (isEditing) return;
    setCurrentCardIndex((prevIndex) => {
      if (prevIndex === 0) return 0; // stop at first card
      return prevIndex - 1;
    });

    setShowAnswer(false);
  };

  const handleNext = async () => {
    if (isEditing) return;
    if (isProcessing) return;

    const currentCard = cards[currentCardIndex];
    if (!currentCard) return;

    const cardId = currentCard.flashcard.id;
    // Block if no rating selected
    if (!ratings[cardId]) return;

    // If next already exists in array → just move forward
    if (currentCardIndex < cards.length - 1) {
      setCurrentCardIndex((prevIndex) => prevIndex + 1);
      setShowAnswer(false);
      return;
    }
    setIsProcessing(true);
    try {
      const nextCard = await schedulerRef.current?.getNextCard();

      if (!nextCard) {
        setCards((prev) => {
          const updated = [...prev, createSessionCompleteCard()];
          setCurrentCardIndex(updated.length - 1);
          return updated;
        });
        return;
      }

      setCards((prev) => {
        const filtered = prev.filter((c) => c.flashcard?.id !== nextCard.flashcard?.id);
        const updated = [...filtered, nextCard];
        // Update index based on new array
        setCurrentCardIndex(updated.length - 1);
        return updated;
      });

      // To reset the color code for the ui as it will repeat the quetion at certain interval
      setRatings((prev) => {
        const copy = { ...prev };
        delete copy[nextCard.flashcard.id];
        return copy;
      });
      setShowAnswer(false);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRevealAnswer = () => setShowAnswer(true);

  const handleEdit = (updatedCard: Flashcard) => {
    // Update UI session state
    setCards((prev) =>
      prev.map((c) => (c.flashcard.id === updatedCard.id ? { ...c, flashcard: updatedCard } : c)),
    );

    // Update scheduler queues
    schedulerRef.current?.updateCard(updatedCard);
  };

  const handleDelete = (cardId: number) => {
    // Remove from React state
    setCards((prev) => {
      const updated = prev.filter((c) => c.flashcard.id !== cardId);
      setCurrentCardIndex((index) => {
        if (index >= updated.length) {
          return updated.length - 1;
        }
        return index;
      });

      return updated;
    });

    // Remove rating
    setRatings((prev) => {
      const copy = { ...prev };
      delete copy[cardId];
      return copy;
    });

    schedulerRef.current?.removeCard(cardId); // Remove from scheduler queues
    setTotalSessionCards(schedulerRef.current?.getTotalCardsLength() ?? 0);
  };

  const handleAccuracy = () => {
    const lapses = currentCard?.reviewState?.lapses ?? 0;
    const repetition = currentCard?.reviewState?.repetition ?? 0;
    return repetition === 0 ? 0 : Math.round((((repetition - lapses) / repetition) * 10000) / 100);
  };

  const isPrevDisabled = isEditing || isProcessing || currentCardIndex === 0;
  const isNextDisabled =
    isProcessing ||
    !currentCard ||
    !ratings[currentCard.flashcard.id] ||
    currentCard.flashcard.id === SESSION_COMPLETE_ID;

  const chevronButtonClass =
    "border-b-2 border-muted-foreground touch-manipulation min-h-11 min-w-11 sm:min-h-10 sm:min-w-10";

  if (isInitializing) {
    return (
      <div className="w-full h-full bg-background flex flex-col items-center justify-center p-6 space-y-4">
        <div className="size-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="font-medium text-muted-foreground animate-pulse">
          Initializing your review session...
        </p>
      </div>
    );
  }

  // if (cards.length === 0 && !isProcessing && totalSessionCards === 0) {
  //   return (
  //     <div className="w-full h-full bg-background flex flex-col items-center justify-center p-6 space-y-4">
  //       <div className="p-4 bg-violet-50 rounded-full text-violet-600 shadow-sm border border-violet-100">
  //         <WalletCards className="w-12 h-12" />
  //       </div>
  //       <div className="text-center space-y-2">
  //         <h2 className="text-2xl font-bold text-stone-800 tracking-tight">No Cards Available</h2>
  //         <p className="text-stone-500 max-w-md mx-auto">
  //           You don{"'"}t have any cards due for review right now. Great job keeping up with your studies!
  //         </p>
  //       </div>
  //       <Button
  //         variant="outline"
  //         className="mt-4 rounded-xl border-stone-200 hover:bg-stone-50 transition-all font-semibold"
  //         onClick={() => window.location.reload()}
  //       >
  //         Check Again
  //       </Button>
  //     </div>
  //   );
  // }

  return (
    <div className="flex h-full w-full items-center justify-center bg-background p-2 sm:p-6">
      {/*
        Mobile: card → prev/next row below → review buttons (chevrons visible, ~44px touch targets).
        md+: classic [prev][card][next] with review row under the card column.
      */}
      <div className="grid w-full min-w-0 max-w-full gap-2.5 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-x-4 md:gap-y-6">
        {/* Desktop: left chevron */}
        <div className="hidden items-center md:flex md:row-start-1 md:col-start-1">
          <Button
            variant="elevated"
            size="icon"
            className={chevronButtonClass}
            onClick={handlePrevious}
            disabled={isPrevDisabled}
            aria-label="Previous card"
          >
            <ChevronLeft className="size-5" />
          </Button>
        </div>

        {/* Card — full width on mobile, center column on md+ */}
        <div className="min-w-0 md:row-start-1 md:col-start-2">
          <FlashcardContainer
            key={currentCard?.flashcard?.id}
            currentCard={currentCard?.flashcard}
            currentCardIndex={currentCardIndex}
            flashcardLength={totalSessionCards}
            isEditing={isEditing}
            showAnswer={showAnswer}
            onReveal={() => setShowAnswer(true)}
            onFlipBack={() => setShowAnswer(false)}
            onEditCancel={() => setIsEditing(false)}
            onEditActive={() => setIsEditing(true)}
            onDelete={() => handleDelete(currentCard?.flashcard?.id)}
            cardClassName={getCardColorClass()}
            headerAccentClassName={getHeaderAccentClass()}
            onEdit={handleEdit}
            handleAccuracy={handleAccuracy}
            isRepeat={currentCard?.isRepeat}
          />
        </div>

        {/* Desktop: right chevron */}
        <div className="hidden items-center md:flex md:row-start-1 md:col-start-3">
          <Button
            variant="elevated"
            size="icon"
            className={chevronButtonClass}
            onClick={handleNext}
            disabled={isNextDisabled}
            aria-label="Next card"
          >
            <ChevronRight className="size-5" />
          </Button>
        </div>

        {/* Mobile: prev / next below card (above review grades) */}
        <div className="flex items-center justify-between gap-3 md:hidden">
          <Button
            variant="elevated"
            size="icon"
            className={chevronButtonClass}
            onClick={handlePrevious}
            disabled={isPrevDisabled}
            aria-label="Previous card"
          >
            <ChevronLeft className="size-5" />
          </Button>
          <Button
            variant="elevated"
            size="icon"
            className={chevronButtonClass}
            onClick={handleNext}
            disabled={isNextDisabled}
            aria-label="Next card"
          >
            <ChevronRight className="size-5" />
          </Button>
        </div>

        {/* Review buttons — under card column on md+; after mobile nav on small screens */}
        <div className="min-w-0 md:row-start-2 md:col-start-2">
          <ReviewButtons
            onSelect={handleReview}
            disabled={isProcessing || currentCard?.flashcard.id === SESSION_COMPLETE_ID}
            currentInterval={currentCard?.reviewState?.interval_factor ?? 1}
          />
        </div>
      </div>
    </div>
  );
}
