import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PanelHeader } from "./PanelHeader";
import { GenerateLandingContainer } from "@/features/flashcard/components/generate/GenerateLandingContainer";
import { CreateFlashcardsContainer } from "@/features/flashcard/components/create/CreateFlashcardsContainer";
import { AIGeneratedContainer } from "@/features/flashcard/components/generate/AIGeneratedContainer";
import { GenerationConfig } from "@/features/flashcard/types/generate";
import { flashcardKeys } from "@/lib/query/flashcard-queries";
import { useFlashcardPrefill } from "./flashcard-prefill-context";
import toast from "react-hot-toast";

type View = "list" | "create" | "ai-generate";

export function FlashcardsPanel({ topicId }: { topicId: number }) {
  const [view, setView] = useState<View>("list");
  const [aiConfig, setAiConfig] = useState<GenerationConfig | null>(null);
  const queryClient = useQueryClient();
  const flashcardPrefill = useFlashcardPrefill();
  const pendingQuestion = flashcardPrefill?.pendingQuestion ?? null;

  useEffect(() => {
    const handleState = (pendingQuestion: string | null) => {
      if (pendingQuestion) {
        setView("create");
      }
    };
    handleState(pendingQuestion);
  }, [pendingQuestion]);

  const handleCreateManual = () => setView("create");
  
  const handleAIGenerate = (config: GenerationConfig) => {
    setAiConfig(config);
    setView("ai-generate");
  };

  const handleBack = () => {
    setView("list");
    setAiConfig(null);
    flashcardPrefill?.clearPendingQuestion();
  };

  const handleSuccess = () => {
    setView("list");
    setAiConfig(null);
    flashcardPrefill?.clearPendingQuestion();
    queryClient.invalidateQueries({ queryKey: flashcardKeys.list(topicId) });
    toast.success("Flashcards created successfully! 🎉");
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <PanelHeader 
        title={view === "list" ? "Flashcards" : view === "create" ? "Create Manually" : "AI Generating"} 
        variant="flashcards" 
        onBack={view !== "list" ? handleBack : undefined}
      />
      
      <div className="flex-1 overflow-y-auto">
        {view === "list" && (
          <GenerateLandingContainer 
            topicId={topicId} 
            onCreateManual={handleCreateManual}
            onAIGenerate={handleAIGenerate}
          />
        )}
        
        {view === "create" && (
          <CreateFlashcardsContainer 
            topicId={topicId} 
            onBack={handleBack}
            onSuccess={handleSuccess}
          />
        )}
        
        {view === "ai-generate" && aiConfig && (
          <AIGeneratedContainer 
            config={aiConfig}
            onBack={handleBack}
            onSuccess={handleSuccess}
          />
        )}
      </div>
    </div>
  );
}
