"use client";

import { useState, useEffect, useRef } from "react";
import { PlusCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export interface FillBlankData {
  question: string;
  answer: string;
  explanation: string;
}

interface FillBlankDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: FillBlankData) => void;
  initialData?: FillBlankData;
}

const emptyData: FillBlankData = { question: "", answer: "", explanation: "" };

export function FillBlankDialog({
  open,
  onOpenChange,
  onSubmit,
  initialData,
}: FillBlankDialogProps) {
  const [data, setData] = useState<FillBlankData>(initialData ?? emptyData);

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setData(initialData ?? emptyData);
    }
  }, [open, initialData]);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insertPlaceholder = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const currentQuestion = data.question;
    const newQuestion =
      currentQuestion.substring(0, start) +
      "____" +
      currentQuestion.substring(end);
    setData((prev) => ({ ...prev, question: newQuestion }));

    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + 4, start + 4);
    }, 0);
  };

  const handleSubmit = () => {
    if (!data.answer.trim()) return;
    onSubmit(data);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{initialData ? "Edit Fill in the Blank" : "Insert Fill in the Blank"}</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {/* Question */}
          <div className="grid gap-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="fb-question">Question</Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs gap-1 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                onClick={insertPlaceholder}
              >
                <PlusCircle className="h-3 w-3" />
                Add Blank
              </Button>
            </div>
            <Textarea
              ref={textareaRef}
              id="fb-question"
              placeholder="e.g. The capital of France is ____."
              rows={2}
              value={data.question}
              onChange={(e) => setData((prev) => ({ ...prev, question: e.target.value }))}
            />
          </div>

          {/* Answers */}
          <div className="grid gap-2">
            <Label>Answers</Label>
            {(() => {
              const blankCount = (data.question.match(/____/g) || []).length;
              if (blankCount === 0) {
                return (
                  <p className="text-xs text-muted-foreground italic">
                    Add &quot;____&quot; to the question to create blanks.
                  </p>
                );
              }
              const currentAnswers = data.answer.split(",").map(a => a.trim());
              return Array.from({ length: blankCount }).map((_, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground w-16">Blank {i + 1}:</span>
                  <Input
                    placeholder={`Answer for blank ${i + 1}`}
                    value={currentAnswers[i] ?? ""}
                    onChange={(e) => {
                      const newAnswers = [...currentAnswers];
                      // Ensure the array is long enough
                      while (newAnswers.length < blankCount) newAnswers.push("");
                      newAnswers[i] = e.target.value;
                      setData(prev => ({ ...prev, answer: newAnswers.join(", ") }));
                    }}
                  />
                </div>
              ));
            })()}
          </div>

          {/* Explanation */}
          <div className="grid gap-1.5">
            <Label htmlFor="fb-explanation">Explanation (optional)</Label>
            <Textarea
              id="fb-explanation"
              placeholder="e.g. Paris has been the capital since..."
              rows={2}
              value={data.explanation}
              onChange={(e) => setData((prev) => ({ ...prev, explanation: e.target.value }))}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!data.answer.trim()}>
            {initialData ? "Save" : "Insert"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
