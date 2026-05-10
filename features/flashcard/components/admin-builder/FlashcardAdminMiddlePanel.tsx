"use client";

import type { FlashcardDraft, FlashcardEditingField } from "./types";
import { JSONContent } from "@tiptap/core";

interface FlashcardAdminMiddlePanelProps {
  draft: FlashcardDraft;
  editingField: FlashcardEditingField;
  isSaving: boolean;
  mode: "create" | "edit";
  hasUnsavedChanges: boolean;
  onSelectField: (field: FlashcardEditingField) => void;
  onSave: () => void;
  saveError: string | null;
}

function extractPlainText(json: JSONContent | null): string {
  if (!json || !json.content) return "";
  const texts: string[] = [];
  function walk(node: JSONContent) {
    if (node.type === "text") texts.push(node.text ?? "");
    if (node.content) node.content.forEach(walk);
  }
  walk(json);
  return texts.join("").trim().slice(0, 80) || "";
}

function BlockButton({
  label,
  preview,
  isActive,
  onClick,
}: {
  label: string;
  preview?: string;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-4 py-3 rounded-md border text-sm transition-colors
        ${
          isActive
            ? "border-blue-400 bg-blue-50 ring-1 ring-blue-300"
            : "border-gray-200 hover:border-gray-300 hover:bg-muted/30"
        }`}
    >
      <span className="font-medium text-xs uppercase tracking-wide text-gray-400 block mb-0.5">
        {label}
      </span>
      {preview ? (
        <span className="text-gray-700 truncate block">{preview}</span>
      ) : (
        <span className="text-gray-300 italic">Empty — click to edit</span>
      )}
    </button>
  );
}

export function FlashcardAdminMiddlePanel({
  draft,
  editingField,
  isSaving,
  mode,
  hasUnsavedChanges,
  onSelectField,
  onSave,
  saveError,
}: FlashcardAdminMiddlePanelProps) {
  return (
    <div className="flex flex-col gap-3 max-w-lg mx-auto">
      <h2 className="text-sm font-semibold text-gray-600 mb-1">
        Flashcard Editor
      </h2>

      {/* Question block */}
      <BlockButton
        label="Question / Front"
        preview={extractPlainText(draft.question)}
        isActive={editingField === "question"}
        onClick={() => onSelectField("question")}
      />

      {/* Answer block */}
      <BlockButton
        label="Answer / Back"
        preview={extractPlainText(draft.answer)}
        isActive={editingField === "answer"}
        onClick={() => onSelectField("answer")}
      />

      {/* Explanation block */}
      <BlockButton
        label="Explanation (optional)"
        preview={
          draft.explanation ? extractPlainText(draft.explanation) : undefined
        }
        isActive={editingField === "explanation"}
        onClick={() => onSelectField("explanation")}
      />

      {/* Error message */}
      {saveError && (
        <div className="rounded-md bg-red-50 border border-red-200 px-4 py-2 text-sm text-red-600">
          {saveError}
        </div>
      )}

      {/* Save */}
      <button
        onClick={onSave}
        disabled={isSaving || !hasUnsavedChanges}
        className="mt-2 w-full rounded-md bg-black text-white text-sm py-2.5 font-medium
          hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isSaving
          ? mode === "create"
            ? "Creating..."
            : "Editing..."
          : mode === "create"
            ? "Create Flashcard"
            : "Save Flashcard"}
      </button>
    </div>
  );
}
