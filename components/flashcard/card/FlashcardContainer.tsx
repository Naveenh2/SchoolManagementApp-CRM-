"use client";

import { FlashcardLayout } from "./FlashcardLayout";
import { FlashcardSide } from "./FlashcardSide";
import { cn } from "@/lib/utils";

import { FlashcardCommonProps } from "@/features/flashcard/types/flashcard";

interface FlashcardContainerProps extends FlashcardCommonProps {
  showAnswer: boolean;
}

export default function FlashcardContainer({
  showAnswer,
  isEditing,
  ...props
}: FlashcardContainerProps) {
  return (
    <FlashcardLayout
      flipped={!isEditing && showAnswer}
      className={cn(
        "mx-auto min-w-0 w-full max-w-full",
        // Mobile: avoid min 320×400 forcing overflow; cap height so nav + 2×2 review grid fit
        "h-[clamp(200px,34dvh,440px)] max-h-[calc(100svh-17rem)]",
        "md:h-auto md:max-h-none md:w-[clamp(320px,60vw,960px)] md:aspect-video",
      )}
    >
      <FlashcardSide side="front" isEditing={isEditing} {...props} />
      <FlashcardSide side="back" isEditing={isEditing} {...props} />
    </FlashcardLayout>
  );
}
