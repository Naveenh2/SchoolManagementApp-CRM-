"use client";

import { useAIGenerated } from "../../hooks/useAIGenerated";
import { ConfigSummary } from "./ConfigSummary";
import { AIGeneratedList } from "./AIGeneratedList";
import { GenerationConfig } from "../../types/generate";

interface AIGeneratedContainerProps {
    config?: GenerationConfig;
    onBack?: () => void;
    onSuccess?: () => void;
}

export function AIGeneratedContainer({ config: overrideConfig, onBack, onSuccess }: AIGeneratedContainerProps) {
    const {
        cards,
        config,
        loading,
        isSaving,
        error,
        handleGenerateMore,
        addCard,
        removeCard,
        updateCard,
        handleFinish,
        maxCardsReached,
    } = useAIGenerated({ overrideConfig, onSuccess });

    if (isSaving) {
        return (
            <div className="w-full h-full bg-background flex flex-col items-center justify-center space-y-6 py-20">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                <h2 className="text-xl font-semibold animate-pulse text-foreground">Flashcards saving...</h2>
                <div className="max-w-2xl w-full space-y-4 px-4">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="bg-muted animate-pulse h-32 w-full rounded-xl"></div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="w-full h-full bg-background">
            <div className="max-w-3xl mx-auto p-4 sm:p-6 pb-20">
                
                <ConfigSummary config={config} />

                {error && (
                    <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6">
                        {error}
                    </div>
                )}

                <AIGeneratedList
                    cards={cards}
                    loading={loading}
                    maxCardsReached={maxCardsReached}
                    onGenerateMore={handleGenerateMore}
                    onAddCard={addCard}
                    onUpdateCard={updateCard}
                    onRemoveCard={removeCard}
                    onFinish={handleFinish}
                />
            </div>
        </div>
    );
}
