"use client";

import { useEditor, EditorContent, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Mathematics, migrateMathStrings } from "@tiptap/extension-mathematics";
import { useRef, useEffect, useState, useCallback } from "react";
import { Sigma, Pi } from "lucide-react";
import { EquationEditDialog } from "./EquationEditDialog";
import { Button } from "@/components/ui/button";

interface McqFieldEditorProps {
  /** Accepts a Tiptap JSONContent object (new format) or a legacy HTML string. */
  value: string | JSONContent;
  onChange: (content: JSONContent) => void;
}

type MathInsertType = "inline" | "block";

/**
 * Rich text editor for MCQ fields (question, options, explanation).
 * Supports both normal text and LaTeX math via Sigma (inline) and Pi (block) buttons.
 * Converts $...$ syntax to math nodes on load via migrateMathStrings.
 *
 * Emits Tiptap JSONContent objects (not HTML strings) so the content
 * stored in node attributes stays clean and free of HTML markup.
 */
export function McqFieldEditor({ value, onChange }: McqFieldEditorProps) {
  const editorRef = useRef<ReturnType<typeof useEditor>>(null);
  const [insertDialogOpen, setInsertDialogOpen] = useState(false);
  const [insertDialogType, setInsertDialogType] = useState<MathInsertType>("inline");
  const [editDialogState, setEditDialogState] = useState<{
    latex: string;
    type: MathInsertType;
    pos: number;
  } | null>(null);

  const openInsertDialog = useCallback((type: MathInsertType) => {
    setInsertDialogType(type);
    setInsertDialogOpen(true);
  }, []);

  const openEditDialog = useCallback((latex: string, type: MathInsertType, pos: number) => {
    setInsertDialogOpen(false);
    setEditDialogState({ latex, type, pos });
  }, []);

  const handleInsertSubmit = useCallback(
    (latex: string) => {
      const currentEditor = editorRef.current;
      if (!currentEditor) return;
      if (insertDialogType === "inline") {
        currentEditor.chain().focus().insertInlineMath({ latex }).run();
      } else {
        currentEditor.chain().focus().insertBlockMath({ latex }).run();
      }
      setInsertDialogOpen(false);
    },
    [insertDialogType]
  );

  const handleEditSubmit = useCallback(
    (latex: string) => {
      const currentEditor = editorRef.current;
      if (!currentEditor || !editDialogState) return;
      const { type, pos } = editDialogState;
      if (type === "inline") {
        currentEditor.chain().setNodeSelection(pos).updateInlineMath({ latex, pos }).focus().run();
      } else {
        currentEditor.chain().setNodeSelection(pos).updateBlockMath({ latex, pos }).focus().run();
      }
      setEditDialogState(null);
    },
    [editDialogState]
  );

  const editor = useEditor({
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit,
      Mathematics.configure({
        katexOptions: {
          throwOnError: false,
          displayMode: false,
          output: "html",
        },
        inlineOptions: {
          onClick: (node, pos) => {
            openEditDialog(node.attrs.latex, "inline", pos);
          },
        },
        blockOptions: {
          onClick: (node, pos) => {
            openEditDialog(node.attrs.latex, "block", pos);
          },
        },
      }),
    ],
    // Accept either legacy HTML string or new JSONContent
    content: value,
    onUpdate: ({ editor: ed }) => {
      // Emit JSONContent — not HTML — so attrs stay clean
      onChange(ed.getJSON());
    },
    onCreate: ({ editor: ed }) => {
      migrateMathStrings(ed);
      // Emit JSONContent immediately after migration so state is synced
      onChange(ed.getJSON());
    },
    immediatelyRender: false,
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  // Sync external value changes (e.g. when dialog opens with different initialData)
  useEffect(() => {
    if (!editor) return;
    const currentJson = JSON.stringify(editor.getJSON());
    const nextJson = JSON.stringify(
      typeof value === "string" ? value : value
    );
    // Only reset if the incoming value is meaningfully different
    // Compare by serialising both to string; for HTML strings, setContent handles them natively
    const incomingStr = typeof value === "object" ? JSON.stringify(value) : null;
    if (incomingStr !== null && incomingStr !== currentJson) {
      editor.commands.setContent(value, { emitUpdate: false });
      migrateMathStrings(editor);
    } else if (typeof value === "string") {
      // Legacy HTML path — only set if the stringified JSON has changed
      const htmlAsJson = JSON.stringify(editor.getJSON());
      // We can't compare HTML to JSON directly, so only reset if the editor is empty
      if (editor.isEmpty && value) {
        editor.commands.setContent(value, { emitUpdate: false });
        migrateMathStrings(editor);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <>
      <div className="flex flex-col gap-1 w-full min-w-0">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-2"
            onClick={() => openInsertDialog("inline")}
            title="Insert inline math"
          >
            <Sigma className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-2"
            onClick={() => openInsertDialog("block")}
            title="Insert block math"
          >
            <Pi className="h-3.5 w-3.5" />
          </Button>
        </div>
        <div className="prose prose-sm max-w-none min-h-4 w-full min-w-0 p-2 rounded-md border border-input bg-background transition-[color,box-shadow] focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20 [&_.ProseMirror]:outline-none [&_.ProseMirror]:w-full [&_.ProseMirror]:min-h-4">
          <EditorContent editor={editor} />
        </div>
      </div>

      <EquationEditDialog
        open={insertDialogOpen}
        onOpenChange={(open) => {
          setInsertDialogOpen(open);
        }}
        initialEquation=""
        title={insertDialogType === "inline" ? "Insert Inline Equation" : "Insert Block Equation"}
        submitButtonText="Insert"
        onSubmit={handleInsertSubmit}
      />

      {editDialogState && (
        <EquationEditDialog
          open={!!editDialogState}
          onOpenChange={(open) => {
            if (!open) setEditDialogState(null);
          }}
          initialEquation={editDialogState.latex}
          title="Edit Equation"
          submitButtonText="Save"
          onSubmit={handleEditSubmit}
        />
      )}
    </>
  );
}
