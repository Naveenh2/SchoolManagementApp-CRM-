"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import { EditorContent, JSONContent, useEditor, type Content } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableCell } from "@tiptap/extension-table-cell";
import { Image } from "@tiptap/extension-image";
import Youtube from "@tiptap/extension-youtube";
import { Mathematics } from "@tiptap/extension-mathematics";
import { ImageUploadNode } from "@/components/tiptap-node/image-upload-node";
import "katex/dist/katex.min.css";
import { MenuBar } from "@/components/rich-text-editor/menubar";
import {
  Mcq,
  FillBlank,
  MatchTheFollowingNode,
  TrueOrFalseNode,
  highlightExtension,
} from "@/lib/tiptap/extensions";
import UniqueID from "@tiptap/extension-unique-id";
import FileHandler from "@tiptap/extension-file-handler";
import { CustomHeading } from "@/lib/tiptap/extensions";
import { EquationEditDialog } from "@/components/rich-text-editor/EquationEditDialog";
import { logger } from "@/lib/logger";
import { Button } from "@/components/ui/button";

const SPELLCHECK_DEBOUNCE_MS = 400;

function wordCountFromPlainText(plainText: string): number {
  const t = plainText.trim();
  if (t.length === 0) return 0;
  return t.split(/\s+/).filter((w) => w.length > 0).length;
}

export type RichTextValidationState = {
  hasSpellErrors: boolean;
  hasWordLimitError: boolean;
  wordCount: number;
};

type RichTextEditorProps = {
  initialContent: Content;
  onchange: (content: JSONContent) => void;
  toolbarLeft?: React.ReactNode;
  toolbarRight?: React.ReactNode;
  pageId?: number | null;
  onValidationChange?: (state: RichTextValidationState) => void;
};

type MathEditType = "inline" | "block";

type EquationDialogStatePayload = {
  initialEquation: string;
  type: MathEditType;
  pos: number;
};

export default function RichTextEditor({
  initialContent,
  onchange,
  toolbarLeft,
  toolbarRight,
  pageId,
  onValidationChange,
}: RichTextEditorProps) {
  const editorRef = useRef<ReturnType<typeof useEditor>>(null);
  const onValidationChangeRef = useRef(onValidationChange);
  const validationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const validationRequestIdRef = useRef(0);
  const lastSpellErrorsRef = useRef(false);

  useEffect(() => {
    onValidationChangeRef.current = onValidationChange;
  }, [onValidationChange]);

  const queueSpellcheck = useCallback(() => {
    if (!onValidationChangeRef.current) return;
    if (validationTimerRef.current) clearTimeout(validationTimerRef.current);
    validationTimerRef.current = setTimeout(() => {
      validationTimerRef.current = null;
      const ed = editorRef.current;
      if (!ed || !onValidationChangeRef.current) return;
      const plainText = ed.getText();
      const wordCount = wordCountFromPlainText(plainText);
      const hasWordLimitError = wordCount > 700;
      // Emit immediately with local word count so the display isn't blocked on the API
      onValidationChangeRef.current?.({ hasSpellErrors: lastSpellErrorsRef.current, hasWordLimitError, wordCount });
      const requestId = ++validationRequestIdRef.current;
      fetch("/api/spellcheck", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texts: [{ text: plainText, pos: 0 }] }),
      })
        .then(async (res) => {
          if (!res.ok) return null;
          return res.json() as Promise<{
            hasSpellErrors?: boolean;
            hasWordLimitError?: boolean;
            wordCount?: number;
          }>;
        })
        .then((data) => {
          if (data == null || requestId !== validationRequestIdRef.current) return;
          const { hasSpellErrors, hasWordLimitError, wordCount } = data;
          if (
            typeof hasSpellErrors !== "boolean" ||
            typeof hasWordLimitError !== "boolean" ||
            typeof wordCount !== "number"
          ) {
            return;
          }
          lastSpellErrorsRef.current = hasSpellErrors;
          onValidationChangeRef.current?.({
            hasSpellErrors,
            hasWordLimitError,
            wordCount,
          });
        })
        .catch(() => {
          logger.error("Spellcheck request failed");
        });
    }, SPELLCHECK_DEBOUNCE_MS);
  }, []);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [equationDialogOpen, setEquationDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [equationDialogState, setEquationDialogState] = useState<EquationDialogStatePayload | null>(
    null,
  );

  const openEquationDialog = useCallback((latex: string, type: MathEditType, pos: number) => {
    setEquationDialogState({ initialEquation: latex, type, pos });
    setEquationDialogOpen(true);
  }, []);

  const handleEquationSubmit = useCallback(
    (equation: string) => {
      const currentEditor = editorRef.current;
      if (!currentEditor || !equationDialogState) return;
      const { type, pos } = equationDialogState;
      if (type === "inline") {
        currentEditor
          .chain()
          .setNodeSelection(pos)
          .updateInlineMath({ latex: equation, pos })
          .focus()
          .run();
      } else {
        currentEditor
          .chain()
          .setNodeSelection(pos)
          .updateBlockMath({ latex: equation, pos })
          .focus()
          .run();
      }
      setEquationDialogOpen(false);
      setEquationDialogState(null);
    },
    [equationDialogState],
  );

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setSelectedFile(file ?? null);
    setImportError(null);
    e.target.value = "";
  }, []);

  const handleProcessDocx = useCallback(async () => {
    if (!selectedFile || !editorRef.current) return;
    setIsProcessing(true);
    setImportError(null);
    try {
      const mammoth = await import("mammoth");
      const arrayBuffer = await selectedFile.arrayBuffer();
      const result = await mammoth.convertToHtml({ arrayBuffer });
      editorRef.current.commands.setContent(result.value, { emitUpdate: false });
      onchange(editorRef.current.getJSON());
      queueSpellcheck();
      setSelectedFile(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to import DOCX";
      setImportError(message);
      logger.error(`DOCX import failed: ${message}`);
    } finally {
      setIsProcessing(false);
    }
  }, [selectedFile, onchange, queueSpellcheck]);

  const editor = useEditor({
    shouldRerenderOnTransaction: false,
    extensions: [
      StarterKit.configure({
        // heading handled by CustomHeading below
        heading: false,
        paragraph: {
          HTMLAttributes: {
            class: "my-4 leading-7 first:mt-0 last:mb-0",
          },
        },
        bulletList: {
          HTMLAttributes: {
            class: "my-4 ml-6 list-disc space-y-1",
          },
        },
        orderedList: {
          HTMLAttributes: {
            class: "my-4 ml-6 list-decimal space-y-1",
          },
        },
        codeBlock: {
          enableTabIndentation: true,
          HTMLAttributes: {
            class: "font-mono text-sm overflow-x-auto",
          },
        },
      }),
      CustomHeading.configure({ levels: [1, 2, 3, 4, 5, 6] }),
      UniqueID.configure({
        types: ["heading", "paragraph"],
      }),
      FileHandler.configure({
        allowedMimeTypes: ["image/png", "image/jpeg", "image/jpg", "image/gif", "image/webp"],

        onDrop: async (currentEditor, files, pos) => {
          const { handleImageUpload } = await import("@/lib/tiptap-utils");

          for (const file of files) {
            try {
              const imageUrl = await handleImageUpload(file, pageId ?? undefined);

              currentEditor
                .chain()
                .insertContentAt(pos, {
                  type: "image",
                  attrs: { src: imageUrl },
                })
                .focus()
                .run();
            } catch (error) {
              logger.error(`Upload failed:${error}`);
            }
          }
        },

        onPaste: async (currentEditor, files, htmlContent) => {
          if (htmlContent) return false;

          const { handleImageUpload } = await import("@/lib/tiptap-utils");

          for (const file of files) {
            try {
              const imageUrl = await handleImageUpload(file, pageId ?? undefined);

              currentEditor
                .chain()
                .insertContentAt(currentEditor.state.selection.anchor, {
                  type: "image",
                  attrs: { src: imageUrl },
                })
                .focus()
                .run();
            } catch (error) {
              logger.error(`Upload failed:${error}`);
            }
          }
        },
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      highlightExtension,
      Mcq,
      MatchTheFollowingNode,
      TrueOrFalseNode,
      FillBlank,
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
      Youtube.configure({
        controls: false,
        nocookie: true,
      }),
      Mathematics.configure({
        katexOptions: {
          throwOnError: false,
          displayMode: false,
          output: "html",
        },
        inlineOptions: {
          onClick: (node, pos) => {
            if (!editorRef.current) return;
            openEquationDialog(node.attrs.latex, "inline", pos);
          },
        },
        blockOptions: {
          onClick: (node, pos) => {
            if (!editorRef.current) return;
            openEquationDialog(node.attrs.latex, "block", pos);
          },
        },
      }),
      Image.configure({
        resize: {
          enabled: true,
          alwaysPreserveAspectRatio: true,
          directions: ["top", "bottom", "left", "right"],
          minWidth: 50,
          minHeight: 50,
        },
      }),
      ImageUploadNode.configure({
        accept: "image/*",
        maxSize: 5 * 1024 * 1024, // 5MB
        limit: 3,
        upload: async (file: unknown, onProgress: unknown, abortSignal: unknown) => {
          // Import the upload handler from tiptap-utils
          const { handleImageUpload } = await import("@/lib/tiptap-utils");
          return handleImageUpload(file as File, pageId ?? undefined, onProgress as (event: { progress: number }) => void, abortSignal as AbortSignal);
        },
        onError: (error: unknown) => logger.error({ err: error }, 'Upload failed'),
        onSuccess: (url: unknown) => logger.info({ url }, 'Upload successful'),
      }),
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        class: [
          // typography
          "prose prose-base max-w-none",
          "prose-headings:font-semibold prose-headings:tracking-tight",
          "prose-p:leading-7",
          "prose-a:text-primary prose-a:underline-offset-4",
          "prose-code:rounded prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:text-sm prose-code:font-mono",
          "prose-pre:bg-muted prose-pre:border prose-pre:rounded-lg prose-pre:text-sm",
          "prose-blockquote:border-l-primary/40 prose-blockquote:text-muted-foreground",
          "prose-img:rounded-lg prose-img:shadow-sm",
          "prose-hr:border-border",
          "prose-table:text-sm",
          // dark mode
          "dark:prose-invert",
          // layout
          "min-h-[calc(100vh-18rem)] w-full rounded-md border border-input bg-background px-6 py-5 shadow-sm",
          // focus
          "focus:outline-none focus-visible:ring-0",
        ].join(" "),
      },
    },
    onUpdate: ({ editor }) => {
      onchange(editor.getJSON());
      queueSpellcheck();
    },
    immediatelyRender: false,
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  useEffect(() => {
    if (editor && onValidationChange) queueSpellcheck();
  }, [editor, onValidationChange, queueSpellcheck]);

  useEffect(() => {
    return () => {
      if (validationTimerRef.current) clearTimeout(validationTimerRef.current);
    };
  }, []);

  return (
    <div className="flex flex-col h-full">
      <div className="sticky top-0 z-20 bg-background border rounded-md shadow-sm mb-2 overflow-hidden">
        {(toolbarLeft != null || toolbarRight != null) && (
          <div className="flex items-center justify-between gap-2 bg-background border-b px-2 py-1.5">
            {toolbarLeft != null ? <div className="flex items-center gap-1 min-w-0">{toolbarLeft}</div> : null}
            {toolbarRight != null ? <div className="shrink-0 ml-auto flex items-center gap-2">{toolbarRight}</div> : null}
          </div>
        )}
        <MenuBar editor={editor} docxSlot={
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleFileChange}
            className="sr-only"
            aria-label="Choose DOCX file"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            Choose DOCX
          </Button>
          {selectedFile && (
            <span className="text-muted-foreground truncate max-w-32 text-sm" title={selectedFile.name}>{selectedFile.name}</span>
          )}
          <Button
            type="button"
            size="sm"
            onClick={handleProcessDocx}
            disabled={!selectedFile || isProcessing}
            variant={selectedFile && !isProcessing ? "default" : "secondary"}
          >
            {isProcessing ? "Processing…" : "Process"}
          </Button>
          {importError && <span className="text-destructive text-sm">{importError}</span>}
        </>
      } />
      </div>
      <EditorContent className="flex-1" editor={editor} />
      {equationDialogState && (
        <EquationEditDialog
          open={equationDialogOpen}
          onOpenChange={(open) => {
            setEquationDialogOpen(open);
            if (!open) setEquationDialogState(null);
          }}
          initialEquation={equationDialogState.initialEquation}
          onSubmit={handleEquationSubmit}
        />
      )}
    </div>
  );
}
