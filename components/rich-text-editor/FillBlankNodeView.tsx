"use client";

import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { useState, useCallback, useMemo } from "react";
import { Pencil } from "lucide-react";
import { FillBlankDialog } from "./FillBlankDialog";

type BlankPart = {
  index: number;
  answer: string;
  userAnswer: string;
  status: "unanswered" | "correct" | "wrong";
};

type FillBlankAttrs = {
  question?: string;
  answer?: string;
  explanation?: string;
  userAnswer?: string;
  status?: "unanswered" | "correct" | "wrong";
  textParts?: string[];
  blanks?: BlankPart[];
};

export const FillBlankNodeView = ({ node, updateAttributes, editor }: ReactNodeViewProps) => {
  const attrs = node.attrs as FillBlankAttrs;


  const question = attrs.question ?? "";
  const answer = attrs.answer ?? "";

  const textParts = attrs.textParts ?? question.split("____");

  // If no blanks were stored, generate them from  fallback
  const fallbackAnswers = useMemo(() => answer.split(",").map(a => a.trim()), [answer]);
  const fallbackBlanks = useMemo(() => Array.from({ length: Math.max(0, textParts.length - 1) }).map((_, i) => ({
    index: i,
    answer: fallbackAnswers[i] || "",
    userAnswer: attrs.userAnswer ?? "",
    status: (attrs.status as BlankPart["status"]) ?? "unanswered",
  })), [textParts.length, fallbackAnswers, attrs.userAnswer, attrs.status]);

  // if attrs.blanks is present but has no answers due to prior buggy save, fall back to fallbackBlanks 
  // only if all answers are empty string mapping, otherwise use attrs.blanks.
  const activeBlanks = useMemo(() => {
    let result = attrs.blanks;
    if (result && result.length > 0 && result.every(b => !b.answer)) {
      result = undefined;
    }
    return result;
  }, [attrs.blanks]);

  const blanks = activeBlanks ?? fallbackBlanks;
  const explanation = attrs.explanation ?? "";

  const isEditable = editor.isEditable;

  // Teacher edit dialog
  const [isEditOpen, setIsEditOpen] = useState(false);

  const isSubmitted = useMemo(() => 
    attrs.status === "correct" || attrs.status === "wrong" || (blanks.length > 0 && blanks.every(b => b.status !== "unanswered")), 
    [blanks, attrs.status]
  );
  
  const isFullyCorrect = useMemo(() => 
    blanks.length > 0 && blanks.every(b => b.status === "correct"), 
    [blanks]
  );

  const hasAnyAnswer = useMemo(() =>
    blanks.some(b => b.userAnswer.trim() !== ""),
    [blanks]
  );

  const handleBlankChange = useCallback((index: number, val: string) => {
    // 1) Grab a fresh clone
    const newBlanks = [...blanks];
    // 2) Update the single blank element
    newBlanks[index] = { ...newBlanks[index], userAnswer: val };

    // 3) Only update our internal node attributes immediately
    updateAttributes({ blanks: newBlanks });
  }, [blanks, updateAttributes]);

  const handleSubmit = useCallback((activeIndex?: number, activeValue?: string) => {
    // 1) We use the blanks from props which represents the current render cycle
    const currentBlanks = [...blanks];

    // 2) Update the specific blank if we pressed Enter on it
    if (activeIndex !== undefined && activeValue !== undefined) {
      currentBlanks[activeIndex] = { ...currentBlanks[activeIndex], userAnswer: activeValue };
    }

    // 3) Calculate new state for all blanks
    const newBlanks = currentBlanks.map((b) => {
      const val = (b.userAnswer || "").trim();
      if (!val) return { ...b, status: "unanswered" as const };

      const isCorrect = val.toLowerCase() === b.answer.trim().toLowerCase();
      return {
        ...b,
        userAnswer: val,
        status: isCorrect ? "correct" : "wrong" as const
      };
    });

    // Check if we should mark as submitted
    // We submit if it's the last blank being filled or if we specifically want to submit
    const allFilled = newBlanks.every(b => b.userAnswer.trim() !== "");
    
    // The over-arching component status
    const overallStatus = allFilled
      ? (newBlanks.every(b => b.status === "correct") ? "correct" : "wrong")
      : "unanswered";

    updateAttributes({
      blanks: newBlanks,
      status: overallStatus
    });

  }, [blanks, updateAttributes]);

  const handleReset = useCallback(() => {
    const newBlanks = blanks.map(b => ({ ...b, userAnswer: "", status: "unanswered" as const }));
    updateAttributes({ blanks: newBlanks, status: "unanswered", userAnswer: "" });
  }, [blanks, updateAttributes]);

  return (
    // Block wrapper so the inline result panel can sit below
    <NodeViewWrapper
      as="span"
      className={`inline-flex flex-col gap-0 mx-0.5 align-top transition-all duration-300 rounded-xl ${isSubmitted ? 'bg-slate-50/50 border border-slate-200 shadow-sm p-3 -m-1' : ''
        }`}
    >

      {/* ── Teacher edit dialog ── */}
      <FillBlankDialog
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        initialData={{
          question: attrs.question || textParts.join("____"),
          answer: attrs.answer || blanks.map(b => b.answer).join(", "),
          explanation
        }}
        onSubmit={(data) => {
          const splitParts = data.question.split("____");

          const answers = data.answer.split(",").map(a => a.trim());

          const newBlanks = Array.from({ length: Math.max(0, splitParts.length - 1) }).map((_, i) => ({
            index: i,
            answer: answers[i] || "",
            userAnswer: "",
            status: "unanswered" as const
          }));

          updateAttributes({
            textParts: splitParts,
            blanks: newBlanks,
            question: data.question,
            answer: data.answer,
            explanation: data.explanation,
            userAnswer: "",
            status: "unanswered",
          });
        }}
      />

      {/* ── Question + Input on the same row ── */}
      <span className="inline-flex items-center gap-1.5 flex-wrap">
        {textParts.map((part, index) => {
          const isLast = index === textParts.length - 1;
          const blank = blanks[index];

          return (
            <span key={index} className="inline-flex items-center gap-1.5 flex-wrap">
              {part && <span className="text-sm font-medium text-slate-700">{part}</span>}
              {!isLast && blank && (
                !isSubmitted ? (
                  <span className="inline-grid items-center min-w-[64px]">
                    <span className="invisible whitespace-pre px-1 row-start-1 col-start-1 pointer-events-none text-sm h-0 overflow-hidden">
                      {blank.userAnswer || " "}
                    </span>
                    <input
                      type="text"
                      value={blank.userAnswer ?? ""}
                      onChange={(e) => handleBlankChange(index, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          e.stopPropagation();
                          handleSubmit(index, e.currentTarget.value);
                        }
                      }}
                      onClick={(e) => e.stopPropagation()}
                      placeholder=""
                      className="row-start-1 col-start-1 w-full border-b-2 border-slate-300 bg-transparent text-sm focus:outline-none focus:border-blue-500 text-center px-1 transition-colors"
                    />
                  </span>
                ) : (
                  <div className="rounded-md">
                    <span
                      className={`rounded-md px-2 py-0.5 text-sm font-semibold border ${
                        blank.status === "correct"
                          ? "bg-green-50 border-green-200 text-green-600"
                          : blank.status === "wrong"
                          ? "bg-red-50 border-red-200 text-red-600"
                          : "bg-slate-50 border-slate-200 text-slate-400"
                      }`}
                    >
                      {blank.userAnswer || "\u00A0"}
                    </span>
                  </div>
                )
              )}
            </span>
          );
        })}

        {isEditable && !isSubmitted && (
          <button
            onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
            onClick={(e) => { e.stopPropagation(); setIsEditOpen(true); }}
            className="text-slate-300 hover:text-blue-500 transition-colors ml-1"
            title="Edit blanks"
          >
            <Pencil className="h-3 w-3" />
          </button>
        )}

        {/* Global Submit button if not all blanks are filled but we want to check */}
        {!isSubmitted && hasAnyAnswer && (
          <button
            onClick={() => handleSubmit()}
            className="ml-2 px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded border border-blue-200 transition-colors"
          >
            Check
          </button>
        )}
      </span>

      {/* ── Inline result panel (shown after submission, below the input) ── */}
      {isSubmitted && (
        <span
          className="inline-flex flex-col gap-2 mt-2 text-sm"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >


          {/* Correct / Wrong label */}
          {isFullyCorrect ? (
            <span className="font-semibold text-green-400">Correct!</span>
          ) : (
            <span className="font-semibold text-red-400">Incorrect!</span>
          )}
          {/* Correct answer row */}
          <span className="flex items-center gap-1.5 flex-wrap">
            <span className="font-semibold text-gray-700">Correct Answer:</span>
            {blanks.map((b, i) => (
              <span key={i} className="rounded border border-gray-300 bg-white px-1.5 py-0.5 font-medium text-gray-800">
                {b.answer}
              </span>
            ))}
          </span>

          {/* Explanation */}
          {explanation && (
            <span className="text-gray-700">
              <span className="font-semibold">Explanation:</span>{" "}
              {explanation}
            </span>
          )}

          {/* Reset button */}
          <button
            onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
            onClick={(e) => { e.stopPropagation(); handleReset(); }}
            className="mt-1 self-start rounded border border-gray-300 bg-white px-3 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors"
          >
            Reset
          </button>
        </span>
      )}
    </NodeViewWrapper>
  );
};