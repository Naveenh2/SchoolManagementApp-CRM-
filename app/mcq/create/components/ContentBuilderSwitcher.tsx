"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QuestionBuilder } from "@/features/question-cards/components/question-builder/QuestionBuilder";
import { FlashcardAdminBuilder } from "@/features/flashcard/components/admin-builder/FlashcardAdminBuilder";
import type { Question } from "@/features/question-cards/components/question-builder/types";
import { Flashcard } from "@prisma/client";

interface ContentBuilderSwitcherProps {
  topicId: number;
  initialQuestions: Question[];
  initialFlashcards: Flashcard[];
}

export function ContentBuilderSwitcher({
  topicId,
  initialQuestions,
  initialFlashcards,
}: ContentBuilderSwitcherProps) {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Derive activeTab directly from URL — no state needed, no setState-in-effect
  const activeTab = searchParams.get("type") === "flashcards" ? "flashcards" : "questions";

  const handleTabChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("type", value);
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-background">
      {/* Top Bar for Switcher */}
      <div className="h-14 border-b flex items-center px-4 shrink-0 bg-white shadow-sm z-20">
        <Tabs
          value={activeTab}
          onValueChange={handleTabChange}
          className="w-100"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="questions">Questions / Quiz</TabsTrigger>
            <TabsTrigger value="flashcards">Flashcards</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-hidden relative">
        <div
          className={`absolute inset-0 transition-opacity duration-200 ${activeTab === "questions" ? "z-10 opacity-100 pointer-events-auto" : "z-0 opacity-0 pointer-events-none"}`}
        >
          <QuestionBuilder
            topicId={topicId}
            initialQuestions={initialQuestions}
          />
        </div>

        <div
          className={`absolute inset-0 transition-opacity duration-200 ${activeTab === "flashcards" ? "z-10 opacity-100 pointer-events-auto" : "z-0 opacity-0 pointer-events-none"}`}
        >
          <FlashcardAdminBuilder
            topicId={topicId}
            initialFlashcards={initialFlashcards}
          />
        </div>
      </div>
    </div>
  );
}
