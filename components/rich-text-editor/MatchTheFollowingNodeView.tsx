"use client";

import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { useMemo, useState } from "react";
import { Pencil } from "lucide-react";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MathContentRenderer } from "./MathContentRenderer";
import { MatchTheFollowingDialog, type MatchTheFollowingData } from "@/features/match-the-following";
import { jsonContentToHtml } from "@/lib/rich-text/json-content-to-html";

type MatchAttrs = {
  data: MatchTheFollowingData | null;
};

export const MatchTheFollowingNodeView = ({ node, updateAttributes, editor }: ReactNodeViewProps) => {
  const attrs = node.attrs as MatchAttrs;
  const hasData = !!attrs.data;
  const data: MatchTheFollowingData = useMemo(
    () =>
      attrs.data ?? {
        prompt: "",
        leftItems: [],
        rightItems: [],
        correctPairs: [],
        explanation: "",
      },
    [attrs.data],
  );
  const isEditable = editor.isEditable;
  const [editingOpen, setEditingOpen] = useState(false);

  const size = useMemo(
    () => Math.min(data.leftItems.length, data.rightItems.length),
    [data.leftItems.length, data.rightItems.length],
  );

  const correctByLeft = useMemo(() => {
    const map = new Map<number, number>();
    data.correctPairs.forEach((p) => map.set(p.leftIndex, p.rightIndex));
    return map;
  }, [data]);

  const [selectedLeft, setSelectedLeft] = useState<number | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>(() => Array.from({ length: size }, () => null));
  const [submitted, setSubmitted] = useState(false);

  const hasAtLeastOneAnswer = answers.some((v) => typeof v === "number");

  const score = useMemo(() => {
    let s = 0;
    for (let i = 0; i < size; i++) {
      const expected = correctByLeft.get(i);
      const got = answers[i];
      if (typeof expected === "number" && typeof got === "number" && expected === got) {
        s += 1;
      }
    }
    return s;
  }, [answers, correctByLeft, size]);
  const maxScore = size;

  const assignMatch = (leftIndex: number, rightIndex: number) => {
    setAnswers((prev) => {
      const next = [...prev];
      for (let i = 0; i < next.length; i++) {
        if (next[i] === rightIndex) next[i] = null;
      }
      next[leftIndex] = rightIndex;
      return next;
    });
  };

  const isCorrect = useMemo(() => {
    if (!submitted) return false;
    for (let i = 0; i < size; i++) {
      const expected = correctByLeft.get(i);
      const got = answers[i];
      if (typeof expected !== "number" || typeof got !== "number" || expected !== got) return false;
    }
    return true;
  }, [submitted, size, correctByLeft, answers]);

  const handleSubmit = () => {
    if (submitted) return;
    setSubmitted(true);
  };

  return (
    <NodeViewWrapper>
      <MatchTheFollowingDialog
        open={editingOpen}
        onOpenChange={setEditingOpen}
        initialData={hasData ? data : undefined}
        onSubmit={(next: MatchTheFollowingData) => {
          updateAttributes({ data: next });
          setEditingOpen(false);
          setSubmitted(false);
          setSelectedLeft(null);
          setAnswers(Array.from({ length: size }, () => null));
        }}
      />

      <Card className="my-4 border-dashed">
        <CardHeader className="flex items-start justify-between gap-3 pb-2">
          <div className="flex flex-col gap-1">
            <div className="font-semibold text-lg">
              {hasData ? (
                <MathContentRenderer html={jsonContentToHtml(data.prompt)} />
              ) : (
                <span className="text-sm text-red-600">Invalid Match the Following data</span>
              )}
            </div>
            {hasData && (
              <div className="text-xs text-muted-foreground">
                Drag a left item onto a right item to match (or click left then right).
              </div>
            )}
          </div>
          {isEditable && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setEditingOpen(true)}
              title="Edit Match the Following"
              className="hover:bg-transparent"
            >
              <Pencil className="h-4 w-4 text-black" />
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4 pt-2">
          {hasData && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-sm font-medium">Column I</div>
              {data.leftItems.slice(0, size).map((html, i) => {
                const userChoice = answers[i];
                const expected = correctByLeft.get(i);
                const isRowCorrect = submitted && typeof userChoice === "number" && userChoice === expected;
                const isRowWrong = submitted && typeof userChoice === "number" && userChoice !== expected;
                const isRowMissed = submitted && (userChoice === null || userChoice === undefined);
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={submitted}
                    draggable={!submitted}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", String(i));
                    }}
                    onClick={() => setSelectedLeft(i)}
                    className={[
                      "w-full text-left rounded-md border-2 px-3 py-2 transition",
                      !submitted && selectedLeft === i
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "bg-white hover:bg-slate-50",
                      submitted ? "cursor-default" : "",
                      isRowCorrect ? "border-green-600 bg-green-50" : "",
                      isRowWrong ? "border-red-500 bg-red-50" : "",
                      isRowMissed ? "border-amber-400 bg-amber-50/50" : "",
                      !submitted && !isRowCorrect && !isRowWrong && !isRowMissed ? "border-slate-200" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <MathContentRenderer html={jsonContentToHtml(html)} className="not-prose" />
                      </div>
                      <div className="shrink-0 text-xs font-medium">
                        {typeof userChoice === "number" ? (
                          <span className={isRowCorrect ? "text-green-700" : isRowWrong ? "text-red-700" : ""}>
                            → Option {userChoice + 1}
                            {submitted && (isRowCorrect ? " ✓" : isRowWrong ? " ✗" : "")}
                          </span>
                        ) : (
                          isRowMissed && <span className="text-amber-700">— Not matched</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

              <div className="space-y-2">
                <div className="text-sm font-medium">Column II</div>
               {data.rightItems.slice(0, size).map((html, j) => {
                  const usedByRow = submitted ? answers.findIndex((a) => a === j) ?? -1 : -1;
                  const correctForRow = usedByRow >= 0 ? correctByLeft.get(usedByRow) : undefined;
                  const isOptionCorrect = submitted && usedByRow >= 0 && correctForRow === j;
                  const isOptionWrong = submitted && usedByRow >= 0 && correctForRow !== j;
                  return (
                    <button
                      key={j}
                      type="button"
                      disabled={submitted}
                      onClick={() => {
                        if (selectedLeft === null) return;
                        assignMatch(selectedLeft, j);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const raw = e.dataTransfer.getData("text/plain");
                        const leftIndex = Number(raw);
                        if (!Number.isFinite(leftIndex)) return;
                        assignMatch(leftIndex, j);
                      }}
                      className={[
                        "w-full text-left rounded-md border-2 px-3 py-2 transition",
                        !submitted ? "border-slate-200 bg-white hover:bg-slate-50" : "cursor-default",
                        isOptionCorrect ? "border-green-600 bg-green-50" : "",
                        isOptionWrong ? "border-red-500 bg-red-50" : "",
                        submitted && !isOptionCorrect && !isOptionWrong ? "border-slate-200 bg-slate-50/50" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={[
                            "text-xs font-semibold shrink-0",
                            isOptionCorrect ? "text-green-700" : isOptionWrong ? "text-red-700" : "text-slate-500",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                        >
                          Option {j + 1}
                          {submitted && (isOptionCorrect ? " ✓" : isOptionWrong ? " ✗" : "")}
                        </span>
                        <MathContentRenderer html={jsonContentToHtml(html ?? "")} className="not-prose flex-1 min-w-0" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {hasData && !submitted && (
            <Button onClick={handleSubmit} disabled={!hasAtLeastOneAnswer}>
              Submit
            </Button>
          )}

          {hasData && submitted && (
            <div className="space-y-2 mt-3 p-3 bg-muted rounded-md">
              {isCorrect ? (
                <div className="text-green-600 font-medium text-sm">Correct!</div>
              ) : (
                <div className="text-red-600 font-medium text-sm">Incorrect</div>
              )}

              <div className="text-sm font-medium">
                Marks: {score} / {maxScore}
              </div>

              <div className="text-sm">
                <span className="font-semibold text-foreground">Correct answers: </span>
                <ul className="mt-1.5 space-y-1 list-none pl-0">
                  {Array.from({ length: size }, (_, i) => i).map((i) => {
                    const rightIdx = correctByLeft.get(i);
                    if (typeof rightIdx !== "number") return null;
                    return (
                      <li key={i} className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-foreground">{String.fromCharCode(65 + i)} →</span>
                        <span className="text-muted-foreground">Option {rightIdx + 1}:</span>
                        <span className="min-w-0">
                          <MathContentRenderer
                            html={jsonContentToHtml(data.rightItems[rightIdx] ?? "")}
                            className="not-prose text-foreground"
                          />
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">Explanation: </span>
                <MathContentRenderer html={jsonContentToHtml(data.explanation)} />
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSubmitted(false);
                  setSelectedLeft(null);
                  setAnswers(Array.from({ length: size }, () => null));
                }}
                className="mt-2"
              >
                Reset
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </NodeViewWrapper>
  );
};

