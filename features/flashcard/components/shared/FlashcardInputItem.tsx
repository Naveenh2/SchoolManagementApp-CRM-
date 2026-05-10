"use client";

import { Trash2, WalletCards } from "lucide-react";
import { TipTapEditor } from "@/components/TipTapEditor";
import { type JSONContent } from "@tiptap/react";

interface FlashcardInputItemProps {
    index: number;
    id: number;
    question: JSONContent;
    answer: JSONContent;
    explanation?: JSONContent;
    onUpdate: (id: number, field: string, value: JSONContent) => void;
    onRemove: (id: number) => void;
    isRemovable: boolean;
    labels?: {
        question?: string;
        answer?: string;
        explanation?: string;
    };
}

export function FlashcardInputItem({
    index,
    id,
    question,
    answer,
    explanation,
    onUpdate,
    onRemove,
    isRemovable,
    labels = {
        question: "Question",
        answer: "Answer",
        explanation: "Explanation / Note (Optional)"
    }
}: FlashcardInputItemProps) {
    return (
        <div className="bg-card rounded-xl border shadow-sm p-3 sm:p-4 transition-all hover:shadow-md border-stone-200">
            {/* Card Header */}
            <div className="flex items-center justify-between mb-4 sm:mb-6">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-violet-50 rounded-lg text-violet-600">
                      <WalletCards className="w-4 h-4" />
                    </div>
                    <h2 className="text-sm sm:text-base font-bold text-stone-800 tracking-tight">
                        Card {index + 1}
                    </h2>
                </div>

                {/* Delete Icon */}
                <button
                    onClick={() => onRemove(id)}
                    className="p-1.5 sm:p-2 hover:bg-rose-50 rounded-lg transition-colors group"
                    title="Delete card"
                    disabled={!isRemovable}
                >
                    <Trash2
                        className={`w-4 h-4 sm:w-5 sm:h-5 transition-colors ${!isRemovable
                            ? "text-stone-300 cursor-not-allowed"
                            : "text-stone-400 group-hover:text-rose-600"
                            }`}
                    />
                </button>
            </div>

            <div className="space-y-5">
                {/* Question Field */}
                <div className="space-y-2">
                    <label className="text-xs font-bold text-stone-500 uppercase tracking-widest px-1">
                        {labels.question}
                    </label>
                    <TipTapEditor
                        content={question}
                        onChange={(val: JSONContent) => onUpdate(id, "question", val)}
                        placeholder="What is the concept or question?"
                        type="front"
                        hideToolbar={true}
                    />
                </div>

                {/* Answer Field */}
                <div className="space-y-2">
                    <label className="text-xs font-bold text-stone-500 uppercase tracking-widest px-1">
                        {labels.answer}
                    </label>
                    <TipTapEditor
                        content={answer}
                        onChange={(val: JSONContent) => onUpdate(id, "answer", val)}
                        placeholder="Provide the concise answer..."
                        type="back"
                        hideToolbar={true}
                    />
                </div>

                {/* Explanation Field */}
                <div className="space-y-2">
                    <label className="text-xs font-bold text-stone-500 uppercase tracking-widest px-1">
                        {labels.explanation}
                    </label>
                    <TipTapEditor
                        content={explanation || { type: 'doc', content: [] }}
                        onChange={(val: JSONContent) => onUpdate(id, "explanation", val)}
                        placeholder="Add extra context, examples, or deeper detail (optional)..."
                        type="explanation"
                        hideToolbar={true}
                    />
                </div>
            </div>
        </div>
    );
}
