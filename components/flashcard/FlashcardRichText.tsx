"use client";

import { useEffect } from "react";
import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { cn } from "@/lib/utils";
import MathExtension from "@aarkue/tiptap-math-extension";

interface FlashcardRichTextProps {
  content: string | JSONContent;
  className?: string;
  isAnswer?: boolean;
}

export function FlashcardRichText({ content, className, isAnswer }: FlashcardRichTextProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
          HTMLAttributes: {
            class: "font-bold tracking-tight text-foreground mb-4",
          },
        },
        bulletList: {
          HTMLAttributes: {
            class: "list-disc ml-6 space-y-2 text-left mb-4",
          },
        },
        orderedList: {
          HTMLAttributes: {
            class: "list-decimal ml-6 space-y-2 text-left mb-4",
          },
        },
        paragraph: {
          HTMLAttributes: {
            class: "mb-4 last:mb-0",
          },
        },
        code: false,
        codeBlock: false,
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
        defaultAlignment: "center",
      }),
      // Mathematics.configure({ katexOptions: { throwOnError: false } }),
      MathExtension.configure({
        evaluation: false,
        katexOptions: { throwOnError: false, output: "mathml" },
      })
    ],
    content,
    editable: false,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: cn(
          "prose prose-foreground max-w-none focus:outline-none dark:prose-invert",
          "text-foreground leading-relaxed",
          isAnswer ? "text-xl sm:text-2xl font-bold" : "text-lg sm:text-xl font-medium",
          "text-center"
        ),
      },
    },
  });

  useEffect(() => {
    if (editor && content && !editor.isDestroyed) {
      // Small optimization: only update if different to avoid unnecessary commands
      // However, for TipTap JSON, simple comparison is tricky, but setContent is generally fast.
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  if (!editor) return null;

  return (
    <div className={cn("w-full py-2", className)}>
      <EditorContent editor={editor} />
    </div>
  );
}
