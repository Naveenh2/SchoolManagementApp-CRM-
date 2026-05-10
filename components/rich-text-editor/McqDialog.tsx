"use client";

import { useState, useEffect } from "react";
import type { JSONContent } from "@tiptap/react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { McqFieldEditor } from "./McqFieldEditor";
import { hasContent } from "@/lib/rich-text/html-content";

export interface McqData {
  question: string | JSONContent;
  options: (string | JSONContent)[];
  correctAnswer: number;
  explanation: string | JSONContent;
}

interface McqDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: McqData) => void;
  initialData?: McqData;
}

function normalizeMcqData(raw?: McqData): McqData {
  const fallback: McqData = {
    question: "",
    options: ["", "", "", ""],
    correctAnswer: 0,
    explanation: "",
  };

  const base = raw ?? fallback;
  const options = base.options && base.options.length > 0 ? base.options : fallback.options;
  const maxIndex = Math.max(options.length - 1, 0);

  const nextCorrect =
    Number.isInteger(base.correctAnswer) && base.correctAnswer >= 0 && base.correctAnswer <= maxIndex
      ? base.correctAnswer
      : 0;

  return {
    ...base,
    options,
    correctAnswer: nextCorrect,
  };
}

export function McqDialog({
  open,
  onOpenChange,
  onSubmit,
  initialData,
}: McqDialogProps) {
  const [data, setData] = useState<McqData>(() => normalizeMcqData(initialData));

  useEffect(() => {
    if (!open) return;

    const nextData = normalizeMcqData(initialData);

    const timeoutId = window.setTimeout(() => {
      setData(nextData);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [open, initialData]);

  const handleSubmit = () => {
    if (!hasContent(data.question)) return;
    if (data.options.some((opt) => !hasContent(opt))) return;

    onSubmit(data);
    onOpenChange(false);
  };

  const updateOption = (index: number, value: JSONContent) => {
    const newOptions = [...data.options];
    newOptions[index] = value;
    setData((prev) => ({ ...prev, options: newOptions }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-svh flex-col gap-0 p-0 sm:max-w-2xl">
        <DialogHeader className="shrink-0 border-b px-6 py-4">
          <DialogTitle>{initialData ? "Edit MCQ" : "Insert MCQ"}</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="grid gap-5">
            <div className="grid gap-1.5">
              <Label className="font-medium">Question <span className="text-xs font-normal text-muted-foreground">(supports text and math)</span></Label>
              <McqFieldEditor
                value={data.question}
                onChange={(value) => setData((prev) => ({ ...prev, question: value }))}
              />
            </div>

            <div className="grid gap-1.5">
              <Label className="font-medium">Options <span className="text-xs font-normal text-muted-foreground">(select the correct answer)</span></Label>
              <RadioGroup
                value={String(data.correctAnswer)}
                onValueChange={(val) =>
                  setData((prev) => ({ ...prev, correctAnswer: Number(val) }))
                }
                className="grid gap-2"
              >
                {data.options.map((opt, i) => (
                  <div
                    key={i}
                    className={`flex items-start gap-3 rounded-md border px-3 py-2 transition-colors ${
                      data.correctAnswer === i
                        ? "border-primary/40 bg-primary/5"
                        : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <RadioGroupItem
                      value={String(i)}
                      id={`opt-${i}`}
                      className="mt-6 shrink-0"
                      checked={data.correctAnswer === i}
                    />
                    <span className="mt-6 shrink-0 text-xs font-semibold text-muted-foreground w-4">
                      {String.fromCharCode(65 + i)}.
                    </span>
                    <div className="flex-1 min-w-0">
                      <McqFieldEditor
                        value={opt}
                        onChange={(value) => updateOption(i, value)}
                      />
                    </div>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="grid gap-1.5">
              <Label className="font-medium">Explanation <span className="text-xs font-normal text-muted-foreground">(optional — shown after answer)</span></Label>
              <McqFieldEditor
                value={data.explanation}
                onChange={(value) => setData((prev) => ({ ...prev, explanation: value }))}
              />
            </div>
          </div>
        </div>

        <DialogFooter className="shrink-0 border-t px-6 py-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit}>{initialData ? "Save Changes" : "Insert MCQ"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
