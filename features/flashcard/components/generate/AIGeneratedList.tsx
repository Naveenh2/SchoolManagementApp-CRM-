"use client";

import { Button } from "@/components/ui/button";
import { type JSONContent } from "@tiptap/react";
import { AIGeneratedCard } from "../../types/generate";
import { FlashcardInputItem } from "../shared/FlashcardInputItem";

interface AIGeneratedListProps {
    cards: AIGeneratedCard[];
    loading: boolean;
    maxCardsReached: boolean;
    onGenerateMore: () => void;
    onAddCard: () => void;
    onUpdateCard: (id: number, field: keyof AIGeneratedCard, value: JSONContent) => void;
    onRemoveCard: (id: number) => void;
    onFinish: () => void;
}

export function AIGeneratedList({
    cards,
    loading,
    maxCardsReached,
    onGenerateMore,
    onAddCard,
    onUpdateCard,
    onRemoveCard,
    onFinish
}: AIGeneratedListProps) {
    if (cards.length === 0 && loading) {
        return (
            <div className="flex flex-col items-center justify-center py-10 space-y-3">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                <p className="text-xs text-muted-foreground font-medium">Generating your flashcards...</p>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {cards.map((card, index) => (
                <FlashcardInputItem
                    key={card.id}
                    id={card.id}
                    index={index}
                    question={card.question}
                    answer={card.answerCorrect}
                    explanation={card.answerExplanation}
                    onUpdate={(id, field, value) => {
                        const mappedField = 
                            field === "answer" ? "answerCorrect" : 
                            field === "explanation" ? "answerExplanation" : 
                            field as keyof AIGeneratedCard;
                        onUpdateCard(id, mappedField, value);
                    }}
                    onRemove={onRemoveCard}
                    isRemovable={cards.length > 1}
                />
            ))}

            <div className="flex flex-col gap-2 pt-2">
                <div className="flex flex-col gap-2">
                    {!maxCardsReached && (
                        <Button
                            onClick={onGenerateMore}
                            disabled={loading}
                            variant="outline"
                            className="flex-1 py-1.5 text-xs font-medium relative"
                        >
                            {loading ? (
                                <span className="flex items-center gap-2">
                                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                                    Generating...
                                </span>
                            ) : (
                                `+ Generate More AI Flashcards (${cards.length}/50)`
                            )}
                        </Button>
                    )}

                    <Button
                        onClick={onAddCard}
                        variant="outline"
                        className="flex-1 py-1.5 text-xs font-medium"
                        disabled={loading}
                    >
                        + Add Empty Card
                    </Button>
                </div>

                <Button
                    onClick={onFinish}
                    disabled={loading}
                    className="w-full py-2 mt-1 text-xs font-semibold text-white rounded-lg shadow-sm active:scale-[0.98] transition-all"
                    style={{ backgroundColor: "rgb(124, 58, 237)" }}
                >
                    Finish
                </Button>
            </div>
        </div>
    );
}
