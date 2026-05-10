"use client";

import { useEffect, useRef } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreateFlashCard } from "../../types/create";
import { FlashcardInputItem } from "../shared/FlashcardInputItem";
import { useCreateFlashcards } from "../../hooks/useCreateFlashcards";
import { useFlashcardPrefill } from "@/components/student/learn/learning/panels/flashcard-prefill-context";


interface ManualCreationSectionProps {
    overrideTopicId?: number;
    onSuccess?: () => void;
}

export function ManualCreationSection({ overrideTopicId, onSuccess }: ManualCreationSectionProps) {

    const {
        cards,
        isSubmitting,
        error,
        addCard,
        removeCard,
        updateCard,
        appendCardWithQuestion,
        handleFinishManual,
    } = useCreateFlashcards({ overrideTopicId, onSuccess });

    const flashcardPrefill = useFlashcardPrefill();
    // Track the last consumed text so Strict Mode's double-effect fire doesn't append twice.
    const consumedRef = useRef<string | null>(null);

    useEffect(() => {
        const text = flashcardPrefill?.pendingQuestion;
        if (!text || consumedRef.current === text) return;
        consumedRef.current = text;
        appendCardWithQuestion(text);
        flashcardPrefill.clearPendingQuestion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [flashcardPrefill?.pendingQuestion]);

    return (
        <div className="space-y-2">

            {cards.map((card, index) => (
                <FlashcardInputItem
                    key={card.id}
                    id={card.id}
                    index={index}
                    question={card.question}
                    answer={card.answer}
                    explanation={card.explanation}
                    onUpdate={(id, field, value) => {
                        updateCard(id, field as keyof CreateFlashCard, value);
                    }}
                    onRemove={removeCard}
                    isRemovable={cards.length > 1}
                />
            ))}

            {/* Add Card Button */}
            <Button
                onClick={addCard}
                variant="outline"
                className="w-full py-2 sm:py-3 text-xs sm:text-sm font-medium"
                disabled={isSubmitting}
            >
                + Add Another Card
            </Button>

            {/* Finish Button */}
            <Button
                onClick={handleFinishManual}
                className="w-full py-2 sm:py-3 mt-1 text-xs sm:text-sm font-semibold text-white rounded-lg shadow-sm active:scale-[0.98] transition-all"
                style={{ backgroundColor: "rgb(124, 58, 237)" }}
                disabled={isSubmitting}
            >
                {isSubmitting ? "Saving..." : "Finish Manual Creation"}
            </Button>

            {error && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                </div>
            )}
        </div>
    );
}
