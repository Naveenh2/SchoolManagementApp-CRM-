"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { McqFieldEditor } from "@/components/rich-text-editor/McqFieldEditor";
import { stripHtml } from "@/lib/html-utils";
import { hasContent } from "@/lib/rich-text/html-content";
import { jsonContentToHtml } from "@/lib/rich-text/json-content-to-html";
import type { JSONContent } from "@tiptap/react";

export type MatchTheFollowingPair = { leftIndex: number; rightIndex: number };

export interface MatchTheFollowingData {
  prompt: string | JSONContent;
  leftItems: (string | JSONContent)[];
  rightItems: (string | JSONContent)[];
  correctPairs: MatchTheFollowingPair[];
  explanation: string | JSONContent;
}

interface MatchTheFollowingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: MatchTheFollowingData) => void;
  initialData?: MatchTheFollowingData;
}

function normalizeMatchData(raw?: MatchTheFollowingData): MatchTheFollowingData {
  const MAX_PAIRS = 15;
  const fallback: MatchTheFollowingData = {
    prompt: "",
    leftItems: ["", "", "", ""],
    rightItems: ["", "", "", ""],
    correctPairs: [
      { leftIndex: 0, rightIndex: 0 },
      { leftIndex: 1, rightIndex: 1 },
      { leftIndex: 2, rightIndex: 2 },
      { leftIndex: 3, rightIndex: 3 },
    ],
    explanation: "",
  };

  const base = raw ?? fallback;
  const leftItemsRaw =
    raw === undefined
      ? []
      : Array.isArray(base.leftItems) && base.leftItems.length > 0
        ? base.leftItems
        : fallback.leftItems;
  const rightItems =
    raw === undefined
      ? []
      : Array.isArray(base.rightItems) && base.rightItems.length > 0
        ? base.rightItems
        : fallback.rightItems;

  const normalizedLeft = leftItemsRaw.slice(0, MAX_PAIRS);
  const normalizedRight = rightItems.slice(0, MAX_PAIRS);
  const size = Math.min(normalizedLeft.length, normalizedRight.length);

  const map = new Map<number, number>();
  (Array.isArray(base.correctPairs) ? base.correctPairs : []).forEach((p) => {
    if (!p) return;
    const li = Number(p.leftIndex);
    const ri = Number(p.rightIndex);
    if (Number.isFinite(li) && Number.isFinite(ri) && li >= 0 && ri >= 0 && li < size && ri < size) {
      map.set(li, ri);
    }
  });

  const correctPairs: MatchTheFollowingPair[] = [];
  for (let i = 0; i < size; i++) {
    correctPairs.push({ leftIndex: i, rightIndex: map.get(i) ?? i });
  }

  return {
    prompt: base.prompt ?? "",
    leftItems: normalizedLeft,
    rightItems: normalizedRight,
    correctPairs,
    explanation: base.explanation ?? "",
  };
}

export function MatchTheFollowingDialog({
  open,
  onOpenChange,
  onSubmit,
  initialData,
}: MatchTheFollowingDialogProps) {
  const MAX_PAIRS = 15;
  const [data, setData] = useState<MatchTheFollowingData>(() => normalizeMatchData(initialData));

  useEffect(() => {
    if (!open) return;
    const nextData = normalizeMatchData(initialData);
    const timeoutId = window.setTimeout(() => setData(nextData), 0);
    return () => window.clearTimeout(timeoutId);
  }, [open, initialData]);

  const size = useMemo(() => Math.min(data.leftItems.length, data.rightItems.length), [data.leftItems, data.rightItems]);

  const correctRightByLeft = useMemo(() => {
    const map = new Map<number, number>();
    data.correctPairs.forEach((p) => map.set(p.leftIndex, p.rightIndex));
    return map;
  }, [data.correctPairs]);

  const setCorrectRight = (leftIndex: number, rightIndex: number) => {
    setData((prev) => {
      const nextPairs = [...prev.correctPairs];
      const existingIdx = nextPairs.findIndex((p) => p.leftIndex === leftIndex);
      if (existingIdx >= 0) nextPairs[existingIdx] = { leftIndex, rightIndex };
      else nextPairs.push({ leftIndex, rightIndex });
      return { ...prev, correctPairs: nextPairs };
    });
  };

  const [draggingRightIndex, setDraggingRightIndex] = useState<number | null>(null);
  const [dragOverLeftIndex, setDragOverLeftIndex] = useState<number | null>(null);

  const [leftInputValue, setLeftInputValue] = useState("");
  const canAddLeftItem = data.leftItems.length < MAX_PAIRS;
  const addLeftItemOnEnter = () => {
    const trimmed = leftInputValue.trim();
    if (!trimmed || !canAddLeftItem) return;
    setData((prev) => ({
      ...prev,
      leftItems: [...prev.leftItems, trimmed],
    }));
    setLeftInputValue("");
  };

  const [rightInputValue, setRightInputValue] = useState("");
  const canAddRightOption = data.rightItems.length < MAX_PAIRS;

  const addRightOptionOnEnter = () => {
    const trimmed = rightInputValue.trim();
    if (!trimmed || !canAddRightOption) return;
    setData((prev) => ({
      ...prev,
      rightItems: [...prev.rightItems, trimmed],
    }));
    setRightInputValue("");
  };

  const handleDragStartRight = (rightIndex: number) => {
    setDraggingRightIndex(rightIndex);
  };
  const handleDragEnd = () => {
    setDraggingRightIndex(null);
    setDragOverLeftIndex(null);
  };
  const handleDropOnLeftRow = (leftIndex: number, e: React.DragEvent) => {
    e.preventDefault();
    const rightIndex = Number(e.dataTransfer.getData("text/plain"));
    if (!Number.isFinite(rightIndex)) return;
    setCorrectRight(leftIndex, rightIndex);
    handleDragEnd();
  };

  const handleSubmit = () => {
    if (!hasContent(data.prompt)) return;
    if (size === 0 || data.rightItems.length === 0) return;
    if (data.leftItems.slice(0, size).some((v) => !hasContent(v))) return;
    if (data.rightItems.slice(0, size).some((v) => !hasContent(v))) return;

    const pairs: MatchTheFollowingPair[] = [];
    for (let i = 0; i < size; i++) {
      const ri = correctRightByLeft.get(i);
      const clamped =
        typeof ri === "number" && ri >= 0 && ri < data.rightItems.length
          ? ri
          : Math.min(i, Math.max(data.rightItems.length - 1, 0));
      pairs.push({ leftIndex: i, rightIndex: clamped });
    }

    onSubmit({
      ...data,
      leftItems: data.leftItems.slice(0, size),
      rightItems: data.rightItems.slice(0, size),
      correctPairs: pairs,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col gap-0 p-0">
        <DialogHeader className="shrink-0 px-6 pt-6 pb-2">
          <DialogTitle>{initialData ? "Edit Match the Following" : "Insert Match the Following"}</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto min-h-0 px-6 grid gap-4 py-4">
          <div className="grid gap-2">
            <Label>Question (supports text and math)</Label>
            <McqFieldEditor value={data.prompt} onChange={(prompt) => setData((p) => ({ ...p, prompt }))} />
          </div>

          <div className="grid gap-2">
            <Label>Correct pairs: drag options from Column II and drop them into the matching row in Column I</Label>
            <div className="grid grid-cols-1 md:grid-cols-[1fr_280px] gap-5 rounded-md border border-input bg-muted/20 p-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-input pb-2">
                  <span className="w-6 h-6 rounded-full bg-amber-600 flex items-center justify-center text-white text-[10px] font-bold">I</span>
                  Column I
                </div>
                <input
                  type="text"
                  value={leftInputValue}
                  onChange={(e) => setLeftInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addLeftItemOnEnter();
                    }
                  }}
                  placeholder={
                    canAddLeftItem
                      ? `Type item and press Enter (${data.leftItems.length}/${MAX_PAIRS})`
                      : `Maximum ${MAX_PAIRS} items`
                  }
                  disabled={!canAddLeftItem}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground disabled:opacity-50 disabled:cursor-not-allowed"
                />
                {data.leftItems.length === 0 && (
                  <p className="text-xs text-muted-foreground italic py-2">
                    Items will appear here after you press Enter above.
                  </p>
                )}
                {Array.from({ length: data.leftItems.length }).map((_, i) => {
                  const assignedRight = correctRightByLeft.get(i);
                  const isOver = dragOverLeftIndex === i;
                  return (
                    <div key={i} className="flex flex-wrap items-center gap-2">
                      <span className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold shrink-0">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <div className="flex-1 min-w-[180px]">
                        <McqFieldEditor
                          value={data.leftItems[i] ?? ""}
                          onChange={(value) => {
                            setData((prev) => {
                              const next = [...prev.leftItems];
                              next[i] = value;
                              return { ...prev, leftItems: next };
                            });
                          }}
                        />
                      </div>
                      <span className="text-amber-600 font-semibold shrink-0">→</span>
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverLeftIndex(i);
                        }}
                        onDragLeave={() => setDragOverLeftIndex(null)}
                        onDrop={(e) => handleDropOnLeftRow(i, e)}
                        className={`
                          flex-1 min-w-[160px] min-h-[44px] rounded-lg border-2 border-dashed flex items-center px-3 py-2
                          transition-colors
                          ${isOver ? "border-amber-500 bg-amber-50" : "border-input bg-background"}
                          ${assignedRight !== undefined ? "border-solid bg-muted/50" : ""}
                        `}
                      >
                        {assignedRight !== undefined ? (
                          <span className="text-sm line-clamp-2">
                            {stripHtml(jsonContentToHtml(data.rightItems[assignedRight] ?? "")) || `Right ${assignedRight + 1}`}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">
                            {isOver ? "↓ Release to set match" : "Drop here"}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-input pb-2">
                  <span className="w-6 h-6 rounded-full bg-teal-600 flex items-center justify-center text-white text-[10px] font-bold">II</span>
                  Column II
                </div>
                <div className="space-y-2">
                  <input
                    type="text"
                    value={rightInputValue}
                    onChange={(e) => setRightInputValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addRightOptionOnEnter();
                      }
                    }}
                    placeholder={
                      canAddRightOption
                        ? `Type option and press Enter (${data.rightItems.length}/${MAX_PAIRS})`
                        : `Maximum ${MAX_PAIRS} options`
                    }
                    disabled={!canAddRightOption}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
                <div
                  className="rounded-lg border border-input bg-muted/30 p-3 min-h-[120px] space-y-2"
                  onDragOver={(e) => e.preventDefault()}
                >
                  {data.rightItems.map((_, j) => (
                    <div
                      key={j}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", String(j));
                        handleDragStartRight(j);
                      }}
                      onDragEnd={handleDragEnd}
                      className={`
                        flex items-center gap-2 rounded-lg border bg-background p-2 cursor-grab active:cursor-grabbing
                        transition-opacity
                        ${draggingRightIndex === j ? "opacity-50" : ""}
                      `}
                    >
                      <span className="w-6 h-6 rounded-full bg-amber-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                        {j + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <McqFieldEditor
                          value={data.rightItems[j] ?? ""}
                          onChange={(value) => {
                            setData((prev) => {
                              const next = [...prev.rightItems];
                              next[j] = value;
                              return { ...prev, rightItems: next };
                            });
                          }}
                        />
                      </div>
                    </div>
                  ))}
                  {data.rightItems.length === 0 && (
                    <p className="text-xs text-muted-foreground italic py-2">
                      Options will appear here after you press Enter above.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-2">
            <Label>Explanation (supports text and math)</Label>
            <McqFieldEditor
              value={data.explanation}
              onChange={(explanation) => setData((p) => ({ ...p, explanation }))}
            />
          </div>
        </div>
        <DialogFooter className="shrink-0 border-t bg-muted/30 px-6 py-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>Submit</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
