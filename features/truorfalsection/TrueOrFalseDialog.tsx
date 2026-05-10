"use client";

import { useEffect, useMemo, useState } from "react";
import type { JSONContent } from "@tiptap/react";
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
import { hasContent } from "@/lib/rich-text/html-content";

export type TrueOrFalseValue = "true" | "false";

export interface TrueOrFalseItem {
  statement: string | JSONContent;
  correct: TrueOrFalseValue;
}

export interface TrueOrFalseData {
  prompt: string | JSONContent;
  items: TrueOrFalseItem[];
  explanation: string | JSONContent;
}

interface TrueOrFalseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: TrueOrFalseData) => void;
  initialData?: TrueOrFalseData;
}

function normalizeTrueOrFalseData(raw?: TrueOrFalseData): TrueOrFalseData {
  const MAX_ITEMS = 1;
  const fallbackItems: TrueOrFalseItem[] = Array.from({ length: 4 }, () => ({
    statement: "",
    correct: "true" as TrueOrFalseValue,
  }));

  const base: TrueOrFalseData =
    raw && Array.isArray(raw.items)
      ? {
          prompt: raw.prompt ?? "",
          items: raw.items,
          explanation: raw.explanation ?? "",
        }
      : {
          prompt: "",
          items: fallbackItems,
          explanation: "",
        };

  const trimmedItems: TrueOrFalseItem[] = base.items.slice(0, MAX_ITEMS).map((item) => ({
    statement: item?.statement ?? "",
    correct: item?.correct === "false" ? "false" : "true",
  }));

  const items = trimmedItems.length > 0 ? trimmedItems : fallbackItems;

  return {
    prompt: base.prompt ?? "",
    items,
    explanation: base.explanation ?? "",
  };
}

export function TrueOrFalseDialog({
  open,
  onOpenChange,
  onSubmit,
  initialData,
}: TrueOrFalseDialogProps) {
  const MAX_ITEMS = 1;
  const [data, setData] = useState<TrueOrFalseData>(() => normalizeTrueOrFalseData(initialData));

  useEffect(() => {
    if (!open) return;
    const nextData = normalizeTrueOrFalseData(initialData);
    const timeoutId = window.setTimeout(() => setData(nextData), 0);
    return () => window.clearTimeout(timeoutId);
  }, [open, initialData]);

  const size = useMemo(
    () => Math.min(data.items.length, MAX_ITEMS),
    [data.items.length]
  );

  const canAddItem = useMemo(() => data.items.length < MAX_ITEMS, [data.items.length]);

  const handleAddItem = () => {
    if (!canAddItem) return;
    setData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          statement: "",
          correct: "true" as TrueOrFalseValue,
        },
      ],
    }));
  };

  const handleToggleCorrect = (index: number, value: TrueOrFalseValue) => {
    setData((prev) => {
      const next = [...prev.items];
      const current = next[index];
      if (!current) return prev;
      next[index] = {
        ...current,
        correct: value,
      };
      return { ...prev, items: next };
    });
  };

  const handleSubmit = () => {
    const effectiveItems = data.items.slice(0, size);
    if (effectiveItems.length === 0) return;
    if (effectiveItems.some((item) => !hasContent(item.statement))) return;

    onSubmit({
      ...data,
      items: effectiveItems,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col gap-0 p-0">
        <DialogHeader className="shrink-0 px-6 pt-6 pb-2">
          <DialogTitle>
            {initialData ? "Edit True or False" : "Insert True or False"}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto min-h-0 px-6 grid gap-4 py-4 p-5">
          <div className="grid gap-2">
            <Label>
              Statements and correct answers (True / False)
            </Label>
        
              {data.items.slice(0, size).map((item, index) => (
                <div
                  key={index}
                  className="flex flex-col gap-3 items-start md:items-center"
                >
                 
                  <div className="flex-1 w-full min-w-0">
                    <McqFieldEditor
                      value={item.statement}
                      onChange={(statement) => {
                        setData((prev) => {
                          const next = [...prev.items];
                          const current = next[index] ?? {
                            statement: "",
                            correct: "true" as TrueOrFalseValue,
                          };
                          next[index] = {
                            ...current,
                            statement,
                          };
                          return { ...prev, items: next };
                        });
                      }}
                    />
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleCorrect(index, "true")}
                      className={[
                        "px-3 py-1.5 rounded-full border text-xs font-medium transition-colors",
                        item.correct === "true"
                          ? "bg-emerald-600 text-white border-emerald-700"
                          : "bg-background text-emerald-700 border-emerald-500/60 hover:bg-emerald-50",
                      ].join(" ")}
                    >
                      True
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleCorrect(index, "false")}
                      className={[
                        "px-3 py-1.5 rounded-full border text-xs font-medium transition-colors",
                        item.correct === "false"
                          ? "bg-red-600 text-white border-red-700"
                          : "bg-background text-red-700 border-red-500/60 hover:bg-red-50",
                      ].join(" ")}
                    >
                      False
                    </button>
                  </div>
                </div>
              ))}

              {canAddItem && (
                <div className="pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddItem}
                  >
                    Add statement ({data.items.length}/{MAX_ITEMS})
                  </Button>
                </div>
              )}
              
            </div>
          </div>

          <div className="grid gap-2 p-5">
            <Label>Explanation (supports text and math)</Label>
            <McqFieldEditor
              value={data.explanation}
              onChange={(explanation) => setData((p) => ({ ...p, explanation }))}
            />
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
