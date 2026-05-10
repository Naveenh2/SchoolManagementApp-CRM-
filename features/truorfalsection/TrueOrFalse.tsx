"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Pencil } from "lucide-react";
import { MathContentRenderer } from "@/components/rich-text-editor/MathContentRenderer";
import { TrueOrFalseDialog, type TrueOrFalseData } from "./TrueOrFalseDialog";
import { jsonContentToHtml } from "@/lib/rich-text/json-content-to-html";

type TrueOrFalseProps = {
  question?: TrueOrFalseData | null;
  onChange?: (data: TrueOrFalseData) => void;
};

export function TrueOrFalse({ question, onChange }: TrueOrFalseProps) {
  const [editingOpen, setEditingOpen] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<"true" | "false" | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const firstItem = question?.items[0];
  const correctValue: "true" | "false" =
    firstItem?.correct === "false" ? "false" : "true";

  const isCorrect = useMemo(() => {
    if (!submitted || selectedAnswer === null) return false;
    return selectedAnswer === correctValue;
  }, [submitted, selectedAnswer, correctValue]);

  if (!question) return null;

  return (
    <>
      <TrueOrFalseDialog
        open={editingOpen}
        onOpenChange={setEditingOpen}
        initialData={question}
        onSubmit={(data) => {
          onChange?.(data);
          setEditingOpen(false);
        }}
      />

      <Card className="my-2 border-dashed shadow-sm">
        <CardHeader className="space-y-2 pb-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center rounded-full bg-primary px-3 py-0.5 text-xs font-medium text-white w-fit">
                TRUE / FALSE
              </span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setEditingOpen(true)}
              title="Edit True or False"
              className="hover:bg-transparent"
            >
              <Pencil className="h-4 w-4 text-black" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-2">
          <div>
            <div className="text-sm font-medium text-muted-foreground mb-1">Question</div>
            <MathContentRenderer html={jsonContentToHtml(question.prompt)} />
          </div>

          {!submitted && (
            <div className="space-y-3">
              <div className="text-sm font-medium text-muted-foreground">Select your answer</div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedAnswer("true")}
                  className={[
                    "px-4 py-2 rounded-full border text-sm font-medium transition-colors",
                    selectedAnswer === "true"
                      ? "bg-emerald-600 text-white border-emerald-700"
                      : "bg-background text-emerald-700 border-emerald-500/60 hover:bg-emerald-50",
                  ].join(" ")}
                >
                  True
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedAnswer("false")}
                  className={[
                    "px-4 py-2 rounded-full border text-sm font-medium transition-colors",
                    selectedAnswer === "false"
                      ? "bg-red-600 text-white border-red-700"
                      : "bg-background text-red-700 border-red-500/60 hover:bg-red-50",
                  ].join(" ")}
                >
                  False
                </button>
              </div>
              <Button
                type="button"
                disabled={selectedAnswer === null}
                onClick={() => setSubmitted(true)}
              >
                Check answer
              </Button>
            </div>
          )}

          {submitted && (
            <div className="space-y-3">
              <div className="text-sm font-medium">
                {isCorrect ? (
                  <span className="text-emerald-700">Correct!</span>
                ) : (
                  <span className="text-red-700">Incorrect</span>
                )}
              </div>

              <div>
                <div className="text-sm font-medium text-muted-foreground mb-1">Correct answer</div>
                <div className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                  {correctValue === "false" ? "False" : "True"}
                </div>
              </div>

              <div>
                <div className="text-sm font-medium text-muted-foreground mb-1">Explanation</div>
                <div className="text-sm text-muted-foreground">
                  <MathContentRenderer html={jsonContentToHtml(question.explanation)} />
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSubmitted(false);
                  setSelectedAnswer(null);
                }}
              >
                Try again
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}

export default TrueOrFalse;
