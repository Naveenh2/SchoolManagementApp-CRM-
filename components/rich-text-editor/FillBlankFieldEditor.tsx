"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useState, useCallback } from "react";
import { PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FillBlank } from "@/lib/tiptap/extensions";
import { FillBlankDialog, type FillBlankData } from "./FillBlankDialog";

/**
 * Rich text editor for Fill‑Blank fields.
 * Allows inserting a fill‑blank node and editing its answer/explanation via the node view.
 */
export function FillBlankFieldEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (content: string) => void;
}) {
  const [insertDialogOpen, setInsertDialogOpen] = useState(false);
  const editor = useEditor({
    extensions: [StarterKit, FillBlank],
    content: value,
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
    immediatelyRender: false,
  });

  // Insert a new blank with provided data
  const addBlank = useCallback((data: FillBlankData) => {
    if (!editor) return;

    const splitParts = data.question.split("____");
    const textParts = [...splitParts];

    // If there are multiple blanks, split the answers by comma
    // If not, it will just result in one answer
    const answers = data.answer.split(",").map(a => a.trim());

    const blanks = Array.from({ length: Math.max(0, splitParts.length - 1) }).map((_, i) => ({
      index: i,
      answer: answers[i] || "",
      userAnswer: "",
      status: "unanswered" as const
    }));

    // Pass new structure to the insert command
    editor
      .chain()
      .focus()
      .insertFillBlank({
        question: data.question,
        answer: data.answer,
        explanation: data.explanation,
        textParts,
        blanks
      })
      .run();
    setInsertDialogOpen(false);
  }, [editor]);

  // Keep editor in sync with external value changes
  useEffect(() => {
    if (!editor) return;
    const currentHtml = editor.getHTML();
    if (value !== currentHtml) {
      editor.commands.setContent(value ?? "", { emitUpdate: false });
    }
  }, [value, editor]);

  if (!editor) return null;

  return (
    <>
      <div className="flex flex-col gap-1 w-full min-w-0">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-2"
            onClick={() => setInsertDialogOpen(true)}
            title="Insert Fill‑Blank"
          >
            <PlusCircle className="h-3.5 w-3.5" />
          </Button>
        </div>
        <div className="prose prose-sm max-w-none min-h-13 w-full min-w-0 p-2 rounded-md border border-input bg-transparent transition-[color,box-shadow] focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20 [&_.ProseMirror]:outline-none [&_.ProseMirror]:w-full [&_.ProseMirror]:min-h-9">
          <EditorContent editor={editor} />
        </div>
      </div>


      <FillBlankDialog
        open={insertDialogOpen}
        onOpenChange={setInsertDialogOpen}
        onSubmit={addBlank}
      />
    </>
  );
}
