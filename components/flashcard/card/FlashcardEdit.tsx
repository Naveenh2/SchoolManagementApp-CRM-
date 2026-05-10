"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Flashcard } from "@prisma/client";
import {
  updateFlashcardAction,
} from "@/features/flashcard/action/manage.action";
import { TipTapEditor } from "@/components/TipTapEditor";
import { type JSONContent } from "@tiptap/react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Save, X, Info } from "lucide-react";
import { AnswerContent } from "@/features/flashcard/types/flashcard";
import { hasContent } from "@/lib/rich-text/html-content";

export function FlashcardEdit({
  currentCard,
  onEdit,
  onCancel,
}: {
  currentCard: Flashcard;
  onEdit: (updatedCard: Flashcard) => void;
  onCancel: () => void;
}) {
  // Handle both old { text: "..." } format and new TipTap JSON format
  const rawQuestion = currentCard?.question as JSONContent;
  const initialQuestion = rawQuestion?.type === 'doc' ? rawQuestion : (rawQuestion?.text ?? rawQuestion ?? "");

  const rawAnswerObj = currentCard?.answer as unknown as AnswerContent;
  const rawAnswer = rawAnswerObj?.correct as unknown as JSONContent;
  const initialAnswer = rawAnswer?.type === 'doc' ? rawAnswer : (rawAnswer ?? "");

  const rawExplanation = rawAnswerObj?.explanation as unknown as JSONContent;
  const initialExplanation = rawExplanation?.type === 'doc' ? rawExplanation : (rawExplanation ?? "");

  const [editedQuestion, setEditedQuestion] = useState<JSONContent | string>(initialQuestion);
  const [editedAnswer, setEditedAnswer] = useState<JSONContent | string>(initialAnswer);
  const [editedExplanation, setEditedExplanation] = useState<JSONContent | string>(initialExplanation);
  const [validationErrors, setValidationErrors] = useState<{ question?: string; answer?: string }>({});

  const [activeTab, setActiveTab] = useState("front");

  const handleSaveEdit = async () => {
    // Validate question and answer are not empty
    const errors: { question?: string; answer?: string } = {};
    if (!hasContent(editedQuestion)) errors.question = "Question (Front) cannot be empty.";
    if (!hasContent(editedAnswer)) errors.answer = "Answer (Back) cannot be empty.";

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      // Navigate to the first tab with an error
      if (errors.question) setActiveTab("front");
      else if (errors.answer) setActiveTab("back");
      return;
    }
    setValidationErrors({});

    // Normalize explanation: if the editor is empty treat it as null (not an empty doc)
    const normalizedExplanation = hasContent(editedExplanation)
      ? (editedExplanation as JSONContent)
      : undefined;

    const updatedData = {
      question: editedQuestion as JSONContent,
      answer: {
        correct: editedAnswer as JSONContent,
        // Only include explanation if there's actual content
        ...(normalizedExplanation ? { explanation: normalizedExplanation } : {}),
      },
    };
    const response = await updateFlashcardAction(currentCard.id, updatedData);
    if (response?.data) {
      onEdit(response.data as Flashcard);
    }

    onCancel();
  };

  return (
    <div className="w-full space-y-4 text-left animate-in slide-in-from-bottom-2 duration-300">
      <div className="flex items-center justify-between mb-2">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="flex items-center justify-between mb-4">
            <TabsList className="bg-gray-200">
              <TabsTrigger value="front" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-2">
                Front
                {hasContent(editedQuestion) && <div className="ml-1.5 w-1.5 h-1.5 rounded-full bg-green-500" />}
              </TabsTrigger>
              <TabsTrigger value="back" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-2">
                Back
                {hasContent(editedAnswer) && <div className="ml-1.5 w-1.5 h-1.5 rounded-full bg-green-500" />}
              </TabsTrigger>
              <TabsTrigger value="explanation" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-2">
                Explanation
                {hasContent(editedExplanation) && <div className="ml-1.5 w-1.5 h-1.5 rounded-full bg-blue-400" />}
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="front" className="mt-0 focus-visible:ring-0">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                  Question (Front)
                </label>
              </div>
              <TipTapEditor
                type="front"
                content={editedQuestion}
                onChange={(val) => {
                  setEditedQuestion(val);
                  if (validationErrors.question) setValidationErrors((e) => ({ ...e, question: undefined }));
                }}
                placeholder="What is the core concept?"
                hideToolbar={true}
                className="min-h-30"
              />
              {validationErrors.question && (
                <p className="text-xs text-red-500 mt-1">{validationErrors.question}</p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="back" className="mt-0 focus-visible:ring-0">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                  Answer (Back)
                </label>
              </div>
              <TipTapEditor
                type="back"
                content={editedAnswer}
                onChange={(val) => {
                  setEditedAnswer(val);
                  if (validationErrors.answer) setValidationErrors((e) => ({ ...e, answer: undefined }));
                }}
                placeholder="The concise answer or definition..."
                hideToolbar={true}
                className="min-h-30"
              />
              {validationErrors.answer && (
                <p className="text-xs text-red-500 mt-1">{validationErrors.answer}</p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="explanation" className="mt-0 focus-visible:ring-0">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1.5">
                  Explanation
                  <Info className="w-3 h-3 text-stone-400" />
                </label>
              </div>
              <TipTapEditor
                type="explanation"
                content={editedExplanation}
                onChange={(val) => setEditedExplanation(val)}
                placeholder="Add context, examples, or deeper insights (optional)..."
                hideToolbar={true}
                className="min-h-30"
              />
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <div className="flex gap-3 mt-8 pt-4 border-t border-stone-100">
        <Button
          onClick={handleSaveEdit}
          className="bg-violet-600 hover:bg-violet-700 flex-1 h-12 text-white font-bold rounded-xl shadow-lg shadow-violet-200 transition-all active:scale-95 gap-2"
        >
          <Save className="w-4 h-4" />
          Save Changes
        </Button>
        <Button
          onClick={onCancel}
          variant="outline"
          className="flex-1 h-12 font-semibold rounded-xl border-2 border-stone-200 hover:bg-stone-50 transition-all active:scale-95 gap-2 text-stone-600"
        >
          <X className="w-4 h-4" />
          Cancel
        </Button>
      </div>
    </div>
  );
}
