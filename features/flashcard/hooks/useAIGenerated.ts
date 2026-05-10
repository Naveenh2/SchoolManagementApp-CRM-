"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { type JSONContent } from "@tiptap/react";
import { FlashcardScope } from "@prisma/client";
import { saveFlashcardsAction } from "@/features/flashcard/action/create.action";
import { logger } from "@/lib/logger";
import { AIGeneratedCard, GenerationConfig } from "../types/generate";

const MAX_CARDS = 50;

// Helper to convert JSONContent to plain text for AI input
const toPlainText = (content: JSONContent | string | null | undefined): string => {
    if (!content) return "";
    if (typeof content === 'string') return content;

    const json = content as JSONContent;
    // Handle common TipTap JSON structures
    if (json.type === 'doc' && json.content) {
        return json.content.map((node) => toPlainText(node as JSONContent)).join(" ");
    }
    if (json.type === 'paragraph' && json.content) {
        return json.content.map((node) => toPlainText(node as JSONContent)).join("");
    }
    if (json.type === 'text') {
        return json.text || "";
    }

    return "";
};

// Helper to ensure TipTap JSON format
const toJSON = (val: string | JSONContent): JSONContent => {
    if (!val) return { type: "doc", content: [] };
    if (typeof val !== 'string') {
        const jsonVal = val as JSONContent;
        if (jsonVal.type === 'doc') return jsonVal;
        return {
            type: "doc",
            content: [{ type: "paragraph", content: [{ type: "text", text: String(val) }] }]
        };
    }

    try {
        if (val.trim().startsWith('{')) {
            const parsed = JSON.parse(val);
            if (parsed.type === 'doc') return parsed;
            // Handle nested text/correct if they are the only thing passed to toJSON
            if (parsed.text) return toJSON(parsed.text);
            if (parsed.correct) return toJSON(parsed.correct);
        }
    } catch {
        // Ignore parse errors
    }

    return {
        type: "doc",
        content: [{ 
            type: "paragraph", 
            content: [{ type: "text", text: val }] 
        }]
    };
};

export interface UseAIGeneratedProps {
    overrideConfig?: GenerationConfig;
    onSuccess?: () => void;
}

export function useAIGenerated({ overrideConfig, onSuccess }: UseAIGeneratedProps = {}) {
    if (!overrideConfig) {
        throw new Error("overrideConfig is required for useAIGenerated.");
    }
    const topicId = Number(overrideConfig.topicId);
    const config = overrideConfig;

    const [cards, setCards] = useState<AIGeneratedCard[]>([]);
    const [loading, setLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const initialFetch = useRef(false);

    const generateCards = useCallback(async (existingCards: AIGeneratedCard[]) => {
        if (cards.length >= MAX_CARDS) return;

        setLoading(true);
        setError(null);

        try {
            const response = await fetch("/api/flashcard/generate-ai-flashcards", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    existingCards: existingCards.map((c) => ({
                        question: toPlainText(c.question),
                        answer: toPlainText(c.answerCorrect),
                    })),
                    title: config.title,
                    topic: config.topic,
                    difficulty: config.difficulty,
                    userInstructions: config.instructions,
                    topicId: config.topicId,
                }),
            });

            if (!response.ok) {
                throw new Error("Failed to generate flashcards.");
            }

            const data = await response.json();

            if (data.flashcards && Array.isArray(data.flashcards)) {
                setCards((prev) => {
                    const startId = prev.length > 0 ? Math.max(...prev.map((c) => c.id)) : 0;
                    const newCards: AIGeneratedCard[] = data.flashcards.map(
                        (fc: { question: string, answer: string }, index: number) => {
                            let qContent: JSONContent = { type: 'doc', content: [] };
                            let aContent: JSONContent = { type: 'doc', content: [] };
                            let eContent: JSONContent = { type: 'doc', content: [] };

                            try {
                                const parsedQ = typeof fc.question === 'string' && fc.question.trim().startsWith('{') 
                                    ? JSON.parse(fc.question) 
                                    : { text: fc.question };
                                qContent = toJSON(parsedQ.text || fc.question);
                            } catch {
                                qContent = toJSON(fc.question);
                            }

                            try {
                                const parsedA = typeof fc.answer === 'string' && fc.answer.trim().startsWith('{') 
                                    ? JSON.parse(fc.answer) 
                                    : { correct: fc.answer };
                                aContent = toJSON(parsedA.correct || fc.answer);
                                if (parsedA.explanation) {
                                    eContent = toJSON(parsedA.explanation);
                                }
                            } catch {
                                aContent = toJSON(fc.answer);
                            }

                            return {
                                id: startId + index + 1,
                                question: qContent,
                                answerCorrect: aContent,
                                answerExplanation: eContent,
                                scope: FlashcardScope.ai,
                            };
                        }
                    );
                    return [...prev, ...newCards];
                });
            } else {
                throw new Error("Invalid response format from server.");
            }
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : "An error occurred while generating flashcards.";
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    }, [cards.length, config.difficulty, config.instructions, config.title, config.topic, config.topicId]);

    useEffect(() => {
        if (!initialFetch.current) {
            initialFetch.current = true;
            generateCards([]);
        }
    }, [generateCards]);

    const handleGenerateMore = () => generateCards(cards);

    const addCard = () => {
        setCards((prev) => {
            const newId = prev.length > 0 ? Math.max(...prev.map((c) => c.id)) + 1 : 1;
            return [...prev, {
                id: newId,
                question: { type: 'doc', content: [] },
                answerCorrect: { type: 'doc', content: [] },
                answerExplanation: { type: 'doc', content: [] },
                scope: FlashcardScope.personal
            }];
        });
    };

    const removeCard = (id: number) => {
        if (cards.length > 1) {
            setCards(prev => prev.filter((card) => card.id !== id));
        }
    };

    const updateCard = (id: number, field: keyof AIGeneratedCard, value: JSONContent) => {
        setCards(prev =>
            prev.map((card) => (card.id === id ? { ...card, [field]: value } : card))
        );
    };

    const handleFinish = async () => {
        if (!topicId || Number.isNaN(topicId)) {
            const message = "Missing or invalid topicId. Cannot save AI-generated flashcards.";
            logger.error({ topicId }, message);
            setError(message);
            return;
        }

        setIsSaving(true);
        setError(null);
        logger.info({ cards, topicId }, "Saving flashcards");
        try {
            const result = await saveFlashcardsAction(cards.map(c => ({
                question: c.question,
                answerCorrect: c.answerCorrect,
                answerExplanation: c.answerExplanation,
                scope: c.scope,
            })), topicId);
            if (result.success) {
                onSuccess?.();
            } else {
                setError(result.error || "Failed to save flashcards.");
                setIsSaving(false);
            }
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : "An error occurred while saving.";
            logger.error(err, "Failed to save flashcards");
            setError(errorMessage);
            setIsSaving(false);
        }
    };

    return {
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
        maxCardsReached: cards.length >= MAX_CARDS,
    };
}
