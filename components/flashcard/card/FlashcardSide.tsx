"use client";

import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BrainCircuit, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { FlashcardCommonProps, AnswerContent } from "@/features/flashcard/types/flashcard";
import { deleteFlashcardAction } from "@/features/flashcard/action/manage.action";
import { FlashcardRichText } from "../FlashcardRichText";
import { JSONContent } from "@tiptap/core";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FlashcardActionsDropdown } from "./FlashcardActionsDropdown";

interface FlashcardSideProps extends FlashcardCommonProps {
  side: "front" | "back";
}

export function FlashcardSide({
  side,
  currentCard,
  onEdit,
  currentCardIndex,
  flashcardLength,
  onReveal,
  onFlipBack,
  onDelete,
  isEditing,
  cardClassName,
  headerAccentClassName,
  handleAccuracy,
  isRepeat,
}: FlashcardSideProps) {
  const isBack = side === "back";
  const access = currentCard?.id === undefined || currentCard?.scope === "global";

  // Handle both old { text: "..." } format and new TipTap JSON format
  const rawQuestion = currentCard?.question as JSONContent;
  const questionContent =
    rawQuestion?.type === "doc" ? rawQuestion : (rawQuestion?.text ?? rawQuestion ?? "No questions available");

  const rawAnswer = currentCard?.answer as JSONContent;
  const answerContent =
    rawAnswer?.correct?.type === "doc"
      ? rawAnswer.correct
      : (rawAnswer?.correct ?? rawAnswer ?? "There are no flashcards available for this topic yet. Check back later or create your own cards to get started.");

  const accuracy = handleAccuracy();

  const handleCardDelete = async (cardId: number) => {
    await deleteFlashcardAction(cardId);
    onDelete();
  };

  return (
    <Card
      className={cn(
        "absolute inset-0",
        "border border-border border-b-4 border-b-primary-border bg-card shadow-2xl rounded-3xl",
        "flex flex-col overflow-hidden",
        side === "back" && "rotate-y-180 backface-hidden",
        side === "front" && "backface-hidden",
        cardClassName,
      )}
    >
      {/* Header */}
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border py-2 px-4 sm:gap-4 sm:py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Badge
            variant="secondary"
            className={cn(
              "px-3 py-1 text-[11px] uppercase font-bold tracking-wider rounded-full border",
              headerAccentClassName || "bg-muted text-foreground border-border",
            )}
          >
            {isBack ? "Back Side" : "Front Side"}
          </Badge>
        </div>

        <div className="flex items-center gap-4">
          <span
            className={cn(
              "text-xs font-bold tabular-nums px-3 py-1 rounded-full border",
              headerAccentClassName || "bg-muted text-muted-foreground border-border",
            )}
          >
            {flashcardLength && currentCardIndex < flashcardLength
              ? currentCardIndex + 1
              : currentCardIndex}{" "}
            / {flashcardLength}
          </span>

          <div className={cn("flex items-center gap-1", access && "opacity-30 cursor-not-allowed")}>
            <FlashcardActionsDropdown
              card={currentCard}
              onEdit={onEdit}
              onDelete={() => handleCardDelete(currentCard?.id)}
              disabled={access}
            />
          </div>
        </div>
      </CardHeader>

      {/* Main Content — tap to flip when not editing */}
      <CardContent
        className={cn(
          "flex-1 flex items-center justify-center text-center overflow-hidden",
          !isEditing && "cursor-pointer select-none",
        )}
        role={isEditing ? undefined : "button"}
        tabIndex={isEditing ? undefined : 0}
        onClick={isEditing ? undefined : isBack ? () => onFlipBack?.() : onReveal}
        onKeyDown={
          isEditing
            ? undefined
            : (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                if (isBack) {
                  onFlipBack?.();
                } else {
                  onReveal();
                }
              }
            }
        }
      >
        {isBack ? (
          <div className="w-full max-h-full animate-in slide-in-from-bottom-4 duration-500 space-y-2 overflow-y-auto px-2 py-2 md:space-y-4 md:py-4">
            {/* <div className="scale-90 opacity-60 pointer-events-none hidden md:block">
              <FlashcardRichText content={questionContent} />
            </div>
            <div className="h-px w-20 bg-zinc-200 mx-auto hidden md:block" /> */}
            <div className="text-left flex flex-col items-center relative group/back">
              <FlashcardRichText content={answerContent} className="w-full" isAnswer />
            </div>
            <p className="pt-2 text-[11px] font-bold uppercase tracking-widest text-muted-foreground animate-pulse md:pt-4">
              Tap to flip back
            </p>
          </div>
        ) : (
          <div className="w-full max-h-full animate-in zoom-in-95 duration-500 space-y-4 overflow-y-auto py-2 md:space-y-8 md:py-4">
            <div className="text-left flex justify-center">
              <FlashcardRichText content={questionContent} className="w-full" />
            </div>
            <p className="pt-1 text-[11px] font-bold uppercase tracking-widest text-muted-foreground md:pt-2">
              Tap to reveal answer
            </p>
          </div>
        )}
      </CardContent>

      {/* Footer */}
      {isBack || isRepeat ? (
        <CardFooter className="flex items-center justify-between py-3 px-6 border-t border-border relative z-20">
          <div className="flex items-center gap-2">
            {!isBack && isRepeat && (
              <Badge
                variant="outline"
                className="px-3 py-1 rounded-full bg-primary/10 text-primary border-primary/25 uppercase text-[10px] font-bold"
              >
                <BrainCircuit className="w-4 h-4" />
                Repeat
              </Badge>
            )}
            {accuracy !== 0 && isBack && (
              <Badge
                variant="outline"
                className={cn(
                  "text-xs font-semibold px-3 py-1 rounded-full",
                  accuracy >= 80 && "bg-success/10 text-success border-success/25",
                  accuracy >= 50 &&
                  accuracy < 80 &&
                  "bg-warning/10 text-warning border-warning/25",
                  accuracy < 50 && "bg-error/10 text-error border-error/25",
                )}
              >
                {accuracy}% Accuracy
              </Badge>
            )}
          </div>

          {isBack && (currentCard?.answer as unknown as AnswerContent)?.explanation && (
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    "h-8 rounded-full gap-2 font-bold text-[10px] uppercase tracking-wider px-3",
                    headerAccentClassName ||
                    "border-border bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground",
                  )}
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <Info className="w-3.5 h-3.5" />
                  Explanation
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-xl font-bold">
                    <Info className="w-5 h-5 text-muted-foreground" />
                    Explanation
                  </DialogTitle>
                  <DialogDescription className="sr-only">
                    Read the detailed explanation for this flashcard{"'"}s answer.
                  </DialogDescription>
                </DialogHeader>
                <div className="prose prose-neutral max-w-none pt-4 text-foreground dark:prose-invert">
                  <FlashcardRichText
                    content={
                      (currentCard.answer as unknown as AnswerContent)
                        .explanation as unknown as JSONContent
                    }
                    className="text-left"
                  />
                </div>
              </DialogContent>
            </Dialog>
          )}
        </CardFooter>
      ) : null}
    </Card>
  );
}
