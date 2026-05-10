"use client"
import { useQuery } from "@tanstack/react-query";
import { GenerateHero } from "./GenerateHero";
import { GenerateActions } from "./GenerateActions";
import { FlashcardListClient } from "./FlashcardListClient";
import { GenerationConfig } from "../../types/generate";
import { flashcardsQueryOptions } from "@/lib/query/flashcard-queries";
import { Loader2 } from "lucide-react";

interface GenerateLandingContainerProps {
  topicId: number;
  onCreateManual?: () => void;
  onAIGenerate?: (config: GenerationConfig) => void;
}

export function GenerateLandingContainer({ topicId, onCreateManual, onAIGenerate }: GenerateLandingContainerProps) {
  const { data: cards, isLoading, error } = useQuery(flashcardsQueryOptions(topicId));

  return (
    <div className="w-full h-full bg-background">
      <div className="max-w-3xl mx-auto p-1 sm:p-2 md:p-4 space-y-6">
        <div>
          <div className="bg-card rounded-xl border shadow-sm p-1 sm:p-2 md:p-4">
          <GenerateHero />
            <GenerateActions 
                onCreateManual={onCreateManual} 
                onAIGenerate={onAIGenerate} 
                topicId={topicId}
            />
          </div>
        </div>

        {/* Existing Flashcards List */}
        {isLoading ? (
            <div className="flex flex-col items-center justify-center p-12 gap-3 text-muted-foreground">
                <Loader2 className="w-8 h-8 animate-spin" />
                <p className="text-sm">Loading flashcards...</p>
            </div>
        ) : error ? (
            <div className="bg-red-50 text-red-600 p-4 rounded-lg text-sm">
                Failed to load flashcards: {error instanceof Error ? error.message : "Unknown error"}
            </div>
        ) : (
            <FlashcardListClient initialCards={cards || []} />
        )}
      </div>
    </div>
  );
}
