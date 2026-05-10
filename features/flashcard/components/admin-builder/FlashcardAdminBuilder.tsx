"use client";

import { useState, useCallback, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { JSONContent } from "@tiptap/react";
import { Flashcard } from "@prisma/client";
import { FlashcardAdminSidebar } from "./FlashcardAdminSidebar";
import { FlashcardAdminMiddlePanel } from "./FlashcardAdminMiddlePanel";
import { Editor } from "@/features/question-cards/components/editor/Editor";
import {
  FlashcardDraft,
  FlashcardEditingField,
  EMPTY_DOC,
  buildDefaultFlashcardDraft,
  flashcardToDraft,
  searchFlashcards,
  normalizeExplanation,
  isEmptyDoc,
} from "./types";
import {
  createAdminFlashcard,
  updateAdminFlashcard,
  deleteAdminFlashcard,
} from "../../action/admin.action";
import { SearchNavbar } from "@/features/question-cards/components/question-builder/SearchNavbar";
import { UnsavedModal } from "@/features/question-cards/components/question-builder/modals/UnsavedModal";
import { DeleteModal } from "@/features/question-cards/components/question-builder/modals/DeleteModal";

type PendingAction = () => void;

interface FlashcardAdminBuilderProps {
  topicId: number;
  initialFlashcards: Flashcard[];
}

export function FlashcardAdminBuilder({
  topicId,
  initialFlashcards,
}: FlashcardAdminBuilderProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [saveError, setSaveError] = useState<string | null>(null);

  const [flashcards, setFlashcards] = useState<Flashcard[]>(initialFlashcards);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editingField, setEditingField] = useState<FlashcardEditingField>(null);
  const [draft, setDraft] = useState<FlashcardDraft>({
    question: EMPTY_DOC,
    answer: EMPTY_DOC,
    explanation: null,
  });
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [unsavedPending, setUnsavedPending] = useState<PendingAction | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredFlashcards = searchQuery
    ? searchFlashcards(flashcards, searchQuery)
    : flashcards;

  const editorValue: JSONContent = (() => {
    if (!editingField) return EMPTY_DOC;
    if (editingField === "question") return draft.question;
    if (editingField === "answer") return draft.answer;
    if (editingField === "explanation") return draft.explanation ?? EMPTY_DOC;
    return EMPTY_DOC;
  })();

  const editorLabel = (() => {
    if (editingField === "question") return "Editing Question / Front";
    if (editingField === "answer") return "Editing Answer / Back";
    if (editingField === "explanation") return "Editing Explanation";
    return "Select a field to edit";
  })();

  const guardedAction = useCallback(
    (action: PendingAction) => {
      if (hasUnsavedChanges) {
        setUnsavedPending(() => action);
      } else {
        action();
      }
    },
    [hasUnsavedChanges],
  );

  const handleStartCreate = useCallback(() => {
    guardedAction(() => {
      setMode("create");
      setSelectedId(null);
      setDraft(buildDefaultFlashcardDraft());
      setEditingField("question");
      setHasUnsavedChanges(false);
    });
  }, [guardedAction]);

  const handleSelectForEdit = useCallback(
    (flashcard: Flashcard) => {
      guardedAction(() => {
        setMode("edit");
        setSelectedId(flashcard.id);
        setDraft(flashcardToDraft(flashcard));
        setEditingField("question");
        setHasUnsavedChanges(false);
      });
    },
    [guardedAction],
  );

  const handleEditorChange = useCallback(
    (value: JSONContent) => {
      if (!editingField) return;
      setHasUnsavedChanges(true);
      setSaveError(null);
      setDraft((prev) => ({ ...prev, [editingField]: value }));
    },
    [editingField],
  );

  const handleSave = useCallback(() => {
    // Validate: question and answer must have real content
    if (isEmptyDoc(draft.question)) {
      setSaveError("Question (Front) cannot be empty.");
      setEditingField("question");
      return;
    }
    if (isEmptyDoc(draft.answer)) {
      setSaveError("Answer (Back) cannot be empty.");
      setEditingField("answer");
      return;
    }

    startTransition(() => {
      void (async () => {
        try {
          if (mode === "create") {
            const res = await createAdminFlashcard(topicId, {
              question: JSON.stringify(draft.question),
              answer: JSON.stringify({
                correct: draft.answer,
                // Normalize: empty doc → null, never persist empty TipTap doc
                explanation: normalizeExplanation(draft.explanation) ?? undefined,
              }),
            });

            if (!res.success) throw new Error(res.error);

            setFlashcards((prev) => [res.data as Flashcard, ...prev]);
            setMode("edit");
            setSelectedId(res.data!.id);
            setHasUnsavedChanges(false);
          } else if (mode === "edit" && selectedId) {
            const res = await updateAdminFlashcard(selectedId, {
              question: JSON.stringify(draft.question),
              answer: JSON.stringify({
                correct: draft.answer,
                // Normalize: empty doc → null, never persist empty TipTap doc
                explanation: normalizeExplanation(draft.explanation) ?? undefined,
              }),
            });

            if (!res.success) throw new Error(res.error);

            setFlashcards((prev) =>
              prev.map((f) => (f.id === selectedId ? (res.data as Flashcard) : f)),
            );
            setHasUnsavedChanges(false);
          }
          setSaveError(null);
          router.refresh();
        } catch (err) {
          const message = err instanceof Error ? err.message : "Save failed";
          setSaveError(message);
        }
      })();
    });
  }, [mode, selectedId, draft, topicId, router]);

  const handleDeleteConfirm = useCallback(() => {
    if (!deleteTargetId) return;
    startTransition(() => {
      void (async () => {
        const res = await deleteAdminFlashcard(deleteTargetId);
        if (res.success) {
          setFlashcards((prev) => prev.filter((f) => f.id !== deleteTargetId));
          if (selectedId === deleteTargetId) {
            setSelectedId(null);
            setDraft(buildDefaultFlashcardDraft());
            setEditingField(null);
            setHasUnsavedChanges(false);
          }
        }
        setDeleteTargetId(null);
        router.refresh();
      })();
    });
  }, [deleteTargetId, selectedId, router]);

  const handleUnsavedSave = useCallback(() => {
    void handleSave();
    setUnsavedPending(null);
  }, [handleSave]);

  const handleUnsavedDiscard = useCallback(() => {
    setHasUnsavedChanges(false);
    const action = unsavedPending;
    setUnsavedPending(null);
    action?.();
  }, [unsavedPending]);

  const handleUnsavedCancel = useCallback(() => {
    setUnsavedPending(null);
  }, []);

  return (
    <div className="flex flex-col h-full bg-background">
      <SearchNavbar
        topicId={topicId}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onClear={() => setSearchQuery("")}
      />

      <div className="flex flex-1 overflow-hidden border-t">
        {/* LEFT: Sidebar */}
        <div className="w-64 border-r overflow-y-auto shrink-0">
          <FlashcardAdminSidebar
            flashcards={filteredFlashcards}
            selectedId={selectedId}
            onStartCreate={handleStartCreate}
            onEditFlashcard={handleSelectForEdit}
            onDeleteFlashcard={(id) => setDeleteTargetId(id)}
          />
        </div>

        {/* MIDDLE: Form */}
        <div className="flex-1 border-r overflow-y-auto p-4 bg-gray-50/50">
          <FlashcardAdminMiddlePanel
            draft={draft}
            editingField={editingField}
            isSaving={isPending}
            mode={mode}
            hasUnsavedChanges={hasUnsavedChanges}
            onSelectField={setEditingField}
            onSave={handleSave}
            saveError={saveError}
          />
        </div>

        {/* RIGHT: Tiptap Editor */}
        <div className="w-[40%] shrink-0 flex flex-col overflow-hidden p-4">
          {editingField ? (
            <>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
                {editorLabel}
              </p>
              <div className="flex-1 overflow-y-auto p-1">
                <Editor
                  key={`${selectedId ?? "new"}-${editingField}`}
                  value={editorValue}
                  onChange={handleEditorChange}
                  placeholder={
                    editingField === "question"
                      ? "Write the front of the flashcard..."
                      : editingField === "answer"
                        ? "Write the back of the flashcard..."
                        : "Explain the answer in detail (optional)..."
                  }
                />
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-full text-sm text-gray-400">
              Click a block to start editing
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {unsavedPending && (
        <UnsavedModal
          onSave={handleUnsavedSave}
          onDiscard={handleUnsavedDiscard}
          onCancel={handleUnsavedCancel}
        />
      )}

      {deleteTargetId && (
        <DeleteModal
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteTargetId(null)}
        />
      )}
    </div>
  );
}
