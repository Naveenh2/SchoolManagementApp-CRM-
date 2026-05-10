"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  useEditor,
  EditorContent,
  type Editor,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import { Mathematics } from "@tiptap/extension-mathematics";
import Youtube from "@tiptap/extension-youtube";
import BubbleMenuExtension from "@tiptap/extension-bubble-menu";
import { EquationEditDialog } from "@/components/rich-text-editor/EquationEditDialog";
import { ResizableImageNode } from "./ResizableImageNode";
import { MindMapNode } from "./MindMapNode";
import { MindMapEditorDialog } from "./MindMapEditorDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LearningToolsDrawerCloseButton } from "@/components/student/learn/learning/panels/learning-tools-panel-layout-context";
import { useNotesPrefill } from "@/components/student/learn/learning/panels/notes-prefill-context";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBold,
  faItalic,
  faHeading,
  faHighlighter,
  faLink,
  faQuoteRight,
  faSquareRootVariable,
  faImage,
  faTable,
  faStar,
  faPlus,
  faListUl,
  faListOl,
  faArrowDown,
  faTimes,
  faCheck,
  faUpload,
  faBrain,
  faAlignCenter,
  faAlignLeft,
  faAlignRight,
  faTrash,
  faVideo,
} from "@fortawesome/free-solid-svg-icons";
import "katex/dist/katex.min.css";

interface RevisionNoteEditorProps {
  topicId: number;
}

export function RevisionNoteEditor({ topicId }: RevisionNoteEditorProps) {
  const [syncStatus, setSyncStatus] = useState<
    "idle" | "saved_locally" | "saving" | "synced"
  >("idle");
  const [important, setImportant] = useState(false);

  const [showLinkPopover, setShowLinkPopover] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [showImagePopover, setShowImagePopover] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [showMathPopover, setShowMathPopover] = useState(false);
  const [showYoutubeDialog, setShowYoutubeDialog] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState("");

  const [mathEditDialogOpen, setMathEditDialogOpen] = useState(false);
  const [editingMathData, setEditingMathData] = useState<{
    latex: string;
    pos: number;
  } | null>(null);

  const [mindMapEditorOpen, setMindMapEditorOpen] = useState(false);
  const [mindMapData, setMindMapData] = useState<{ nodes: any[]; edges: any[] }>(
    { nodes: [], edges: [] },
  );
  const [mindMapOnSubmit, setMindMapOnSubmit] = useState<((data: any) => void) | null>(
    null,
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const consumedNoteRef = useRef<string | null>(null);

  const notesPrefill = useNotesPrefill();

  const handleUpdate = useCallback((currentEditor: Editor) => {
    setSyncStatus((prev) => (prev !== "saving" ? "saving" : prev));

    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

    saveTimeoutRef.current = setTimeout(async () => {
      const json = currentEditor.getJSON();
      const text = currentEditor.getText();

      localStorage.setItem(`note-${topicId}`, JSON.stringify(json));

      try {
        await fetch("/api/revision-note", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            topic_id: topicId,
            content_json: json,
            content_text: text,
          }),
        });
        setSyncStatus("synced");
      } catch (error) {
        console.error("Failed to save note:", error);
        setSyncStatus("saved_locally");
      }
    }, 1000);
  }, [topicId]);

  const editor = useEditor({
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "min-h-[400px] h-full outline-none w-full cursor-text pb-16",
      },
    },
    extensions: [
      StarterKit,
      Highlight.configure({ multicolor: true }),
      BubbleMenuExtension.configure({
        element: null,
      }),
      Link.configure({
        openOnClick: true,
        HTMLAttributes: {
          class:
            "text-blue-600 underline font-bold cursor-pointer hover:text-blue-800",
        },
      }),
      Image.extend({
        addAttributes() {
          return {
            ...this.parent?.(),
            width: {
              default: "100%",
              renderHTML: (attributes) => ({
                style: `width: ${attributes.width};`,
              }),
            },
            align: {
              default: "center",
              renderHTML: (attributes) => ({
                "data-align": attributes.align,
              }),
            },
          };
        },
        addNodeView() {
          return ReactNodeViewRenderer(ResizableImageNode);
        },
      }).configure({ allowBase64: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Mathematics.configure({
        inlineOptions: {
          onClick: (node, pos) => {
            setEditingMathData({ latex: node.attrs.latex, pos });
            setMathEditDialogOpen(true);
          },
        },
      }),
      MindMapNode,
      Youtube.configure({
        width: 800,
        height: 450,
        HTMLAttributes: {
          class: "rounded-xl overflow-hidden w-full max-w-full",
          style: "width:100%;aspect-ratio:16/9;height:auto;",
        },
      }),
    ],
    content: "",
    onUpdate: ({ editor: current }) => {
      handleUpdate(current);
    },
  });

  // Append highlighted text to the end of the note as a blockquote.
  // consumedNoteRef prevents React Strict Mode double-fire from appending twice.
  useEffect(() => {
    const text = notesPrefill?.pendingText;
    if (!text || !editor || consumedNoteRef.current === text) return;
    consumedNoteRef.current = text;
    editor
      .chain()
      .focus()
      .insertContentAt(editor.state.doc.content.size, {
        type: "blockquote",
        content: [{ type: "paragraph", content: [{ type: "text", text }] }],
      })
      .run();
    notesPrefill.clearPendingText();
  }, [notesPrefill?.pendingText, editor]);

  useEffect(() => {
    const handleOpenEditor = (e: any) => {
      setMindMapData({ nodes: e.detail.nodes, edges: e.detail.edges });
      setMindMapOnSubmit(() => e.detail.callback);
      setMindMapEditorOpen(true);
    };

    window.addEventListener("open-mindmap-editor", handleOpenEditor);
    return () => window.removeEventListener("open-mindmap-editor", handleOpenEditor);
  }, []);

  useEffect(() => {
    const loadNote = async () => {
      const cached = localStorage.getItem(`note-${topicId}`);
      if (cached && editor) {
        editor.commands.setContent(JSON.parse(cached));
      }

      try {
        const res = await fetch(`/api/revision-note?topic_id=${topicId}`);
        if (res.ok) {
          const data = await res.json();
          if (data && data.content_json && editor) {
            editor.commands.setContent(data.content_json);
            setImportant(false);
          }
        }
      } catch (error) {
        console.error("Failed to load note:", error);
        setSyncStatus("saved_locally");
      }
    };

    if (editor) {
      loadNote();
    }
  }, [topicId, editor]);

  if (!editor) return null;

  const handleImageUploadClick = () => {
    fileInputRef.current?.click();
  };

  const addImage = () => {
    setShowImagePopover(!showImagePopover);
    if (showLinkPopover) setShowLinkPopover(false);
    if (showMathPopover) setShowMathPopover(false);
  };

  const confirmImage = () => {
    const url = imageUrl.trim();
    if (url) {
      editor.chain().focus().setImage({ src: url }).run();
    }
    setShowImagePopover(false);
    setImageUrl("");
  };

  const addYoutube = () => {
    setShowYoutubeDialog(true);
    if (showLinkPopover) setShowLinkPopover(false);
    if (showImagePopover) setShowImagePopover(false);
    if (showMathPopover) setShowMathPopover(false);
  };

  const confirmYoutube = () => {
    const url = youtubeUrl.trim();
    if (url) {
      editor.commands.setYoutubeVideo({ src: url });
    }
    setShowYoutubeDialog(false);
    setYoutubeUrl("");
  };

  const handleInsertMindMap = () => {
    const defaultMap = {
      nodes: [
        {
          id: "root",
          type: "student",
          data: { label: "Main Topic", isRoot: true },
          position: { x: 250, y: 150 },
        },
      ],
      edges: [],
    };

    setMindMapData(defaultMap);
    setMindMapOnSubmit(() => (data: any) => {
      editor
        .chain()
        .focus()
        .insertContent({
          type: "mindmap",
          attrs: data,
        })
        .run();
      setMindMapEditorOpen(false);
    });
    setMindMapEditorOpen(true);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result;
        if (typeof result === "string") {
          editor.chain().focus().setImage({ src: result }).run();
        }
      };
      reader.readAsDataURL(file);
    }
    event.target.value = "";
  };

  const deleteImage = () => {
    editor.chain().focus().deleteSelection().run();
  };

  const resizeImage = (width: string) => {
    editor.chain().focus().updateAttributes("image", { width }).run();
  };

  const alignImage = (align: string) => {
    editor.chain().focus().updateAttributes("image", { align }).run();
  };

  const addLinkWithUI = () => {
    if (showLinkPopover) {
      setShowLinkPopover(false);
      return;
    }
    setShowMathPopover(false);
    const previousUrl = editor.getAttributes("link").href;
    setLinkUrl(previousUrl || "");
    setShowLinkPopover(true);
  };

  const confirmLink = () => {
    let url = linkUrl.trim();
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      if (!/^(https?:\/\/|mailto:|tel:)/i.test(url)) {
        url = "https://" + url;
      }

      const { from, to } = editor.state.selection;
      if (from === to) {
        editor
          .chain()
          .focus()
          .insertContent(`<a href="${url}">${url}</a> `)
          .run();
      } else {
        editor
          .chain()
          .focus()
          .extendMarkRange("link")
          .setLink({ href: url })
          .run();
      }
    }
    setShowLinkPopover(false);
    setLinkUrl("");
  };

  const insertMath = (symbol: string) => {
    const { from, to } = editor.state.selection;
    const selectedText = editor.state.doc.textBetween(from, to).trim();

    const complexSymbols = ["x^n", "x_{n}", "\\frac{a}{b}", "\\sqrt{x}"];

    if (complexSymbols.includes(symbol)) {
      let initialLatex = symbol;
      if (symbol === "x^n") initialLatex = selectedText ? `${selectedText}^{}` : "x^{}";
      else if (symbol === "x_{n}")
        initialLatex = selectedText ? `${selectedText}_{}` : "x_{}";
      else if (symbol === "\\frac{a}{b}")
        initialLatex = selectedText ? `\\frac{${selectedText}}{}` : "\\frac{}{}";
      else if (symbol === "\\sqrt{x}")
        initialLatex = selectedText ? `\\sqrt{${selectedText}}` : "\\sqrt{}";

      setEditingMathData({ latex: initialLatex, pos: -1 });
      setMathEditDialogOpen(true);
      setShowMathPopover(false);
      return;
    }

    try {
      editor.chain().focus().insertInlineMath({ latex: symbol }).run();
    } catch {
      editor.chain().focus().insertContent(`$${symbol}$ `).run();
    }
    setShowMathPopover(false);
  };

  const handleMathEditSubmit = (newLatex: string) => {
    if (editingMathData && editor) {
      if (editingMathData.pos === -1) {
        try {
          editor.chain().focus().insertInlineMath({ latex: newLatex }).run();
        } catch {
          editor.chain().focus().insertContent(`$${newLatex}$ `).run();
        }
      } else {
        editor
          .chain()
          .focus()
          .setNodeSelection(editingMathData.pos)
          .updateInlineMath({ latex: newLatex, pos: editingMathData.pos })
          .focus()
          .run();
      }
    }
    setMathEditDialogOpen(false);
    setEditingMathData(null);
  };

  return (
    <div className="flex flex-col w-full h-full bg-white overflow-hidden rounded-2xl min-h-0 min-w-0">
      <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-white flex-shrink-0">
        <h2 className="font-bold text-gray-800 text-lg">Notes</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setImportant(!important)}
            className={`px-3 py-1.5 rounded-full flex items-center gap-1.5 text-xs font-semibold transition-all ${
              important
                ? "text-yellow-600 bg-yellow-50 border border-yellow-200 shadow-sm"
                : "text-gray-500 hover:bg-gray-50 border border-transparent"
            }`}
            title="Tag Important Note"
          >
            <FontAwesomeIcon
              icon={faStar}
              className={important ? "text-yellow-500" : ""}
            />{" "}
            {important ? "Important ⭐" : "⚠ Exam Point"}
          </button>
          <LearningToolsDrawerCloseButton />
        </div>
      </div>

      <div className="relative flex items-center gap-1 p-2 border-b border-gray-100 bg-gray-50/30 overflow-x-auto no-scrollbar">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="h-9 px-3 flex items-center gap-2 rounded-lg text-slate-600 hover:bg-white hover:shadow-sm border border-transparent hover:border-gray-200 transition-all font-bold text-sm min-w-[100px] justify-between">
              <div className="flex items-center gap-2">
                <FontAwesomeIcon icon={faHeading} className="w-3.5 h-3.5" />
                <span>
                  {editor.isActive("heading", { level: 1 })
                    ? "Heading 1"
                    : editor.isActive("heading", { level: 2 })
                      ? "Heading 2"
                      : editor.isActive("heading", { level: 3 })
                        ? "Heading 3"
                        : "Normal"}
                </span>
              </div>
              <FontAwesomeIcon icon={faArrowDown} className="w-2.5 h-2.5 opacity-50" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-48">
            <DropdownMenuItem
              onClick={() => editor.chain().focus().setParagraph().run()}
              className="font-medium"
            >
              Normal Text{" "}
              <span className="ml-auto text-xs text-gray-400">Ctrl+Alt+0</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
              className="font-bold text-lg"
            >
              Heading 1{" "}
              <span className="ml-auto text-xs text-gray-400">Ctrl+Alt+1</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              className="font-bold text-base"
            >
              Heading 2{" "}
              <span className="ml-auto text-xs text-gray-400">Ctrl+Alt+2</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
              className="font-bold text-sm"
            >
              Heading 3{" "}
              <span className="ml-auto text-xs text-gray-400">Ctrl+Alt+3</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="w-px h-5 bg-gray-200 mx-1" />

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBold().run()}
          active={editor.isActive("bold")}
          icon={faBold}
          tooltip="Bold (Ctrl+B)"
        />
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleItalic().run()}
          active={editor.isActive("italic")}
          icon={faItalic}
          tooltip="Italic (Ctrl+I)"
        />
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleHighlight().run()}
          active={editor.isActive("highlight")}
          icon={faHighlighter}
          tooltip="Highlight"
        />

        <div className="w-px h-5 bg-gray-200 mx-1" />

        <div className="relative">
          <ToolbarButton
            onClick={addLinkWithUI}
            active={editor.isActive("link") || showLinkPopover}
            icon={faLink}
            tooltip="Insert Link"
          />
          {showLinkPopover && (
            <div className="absolute top-10 left-0 bg-white border border-gray-200 shadow-xl rounded-xl p-2 z-50 flex items-center gap-2 w-64">
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://example.com"
                className="flex-1 border border-gray-200 rounded-lg px-3 py-1.5 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-ring"
                autoFocus
                onKeyDown={(e) => e.key === "Enter" && confirmLink()}
              />
              <button
                onClick={confirmLink}
                className="w-8 h-8 flex items-center justify-center bg-primary hover:bg-primary/90 text-white rounded-lg transition-colors"
              >
                <FontAwesomeIcon icon={faCheck} className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setShowLinkPopover(false)}
                className="w-8 h-8 flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-500 rounded-lg transition-colors"
              >
                <FontAwesomeIcon icon={faTimes} className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <ToolbarButton
            onClick={addImage}
            active={showImagePopover}
            icon={faImage}
            tooltip="Insert Image via URL"
          />
          {showImagePopover && (
            <div className="absolute top-10 left-0 bg-white border border-gray-200 shadow-xl rounded-xl p-2 z-50 flex items-center gap-2 w-72">
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Paste image URL here..."
                className="flex-1 border border-gray-200 rounded-lg px-3 py-1.5 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-ring"
                autoFocus
                onKeyDown={(e) => e.key === "Enter" && confirmImage()}
              />
              <button
                onClick={confirmImage}
                className="px-3 h-8 flex items-center justify-center bg-primary hover:bg-primary/90 text-white rounded-lg transition-colors text-xs font-bold"
              >
                INSERT
              </button>
              <button
                onClick={() => setShowImagePopover(false)}
                className="w-8 h-8 flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-500 rounded-lg transition-colors"
              >
                <FontAwesomeIcon icon={faTimes} className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="w-px h-5 bg-gray-200 mx-1" />

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          active={editor.isActive("bulletList")}
          icon={faListUl}
        />
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          active={editor.isActive("orderedList")}
          icon={faListOl}
        />

        <div className="w-px h-5 bg-gray-200 mx-1" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="h-9 px-3 flex items-center gap-2 rounded-lg bg-white border border-gray-200 text-primary hover:bg-gray-50 transition-all font-bold text-sm shadow-sm">
              <FontAwesomeIcon icon={faPlus} className="w-3.5 h-3.5" />
              <span>Insert</span>
              <FontAwesomeIcon icon={faArrowDown} className="w-2.5 h-2.5 opacity-50" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56">
            <DropdownMenuItem onClick={handleImageUploadClick}>
              <FontAwesomeIcon icon={faUpload} className="mr-2 text-gray-400" /> Image
              (Upload)
            </DropdownMenuItem>
            <DropdownMenuItem onClick={addImage}>
              <FontAwesomeIcon icon={faImage} className="mr-2 text-gray-400" /> Image
              (URL)
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() =>
                editor
                  .chain()
                  .focus()
                  .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                  .run()
              }
            >
              <FontAwesomeIcon icon={faTable} className="mr-2 text-gray-400" /> Table
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleInsertMindMap}>
              <FontAwesomeIcon icon={faBrain} className="mr-2 text-purple-400" /> Mind
              Map
            </DropdownMenuItem>
            <DropdownMenuItem onClick={addYoutube}>
              <FontAwesomeIcon icon={faVideo} className="mr-2 text-red-500" /> YouTube
              Video
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setShowMathPopover(true)}>
              <FontAwesomeIcon icon={faSquareRootVariable} className="mr-2 text-gray-400" />{" "}
              Math Equation
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
            >
              <FontAwesomeIcon icon={faQuoteRight} className="mr-2 text-gray-400" />{" "}
              Quote
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {showMathPopover && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm"
            onClick={() => setShowMathPopover(false)}
          >
            <div
              className="bg-white border border-gray-200 shadow-2xl rounded-2xl p-4 w-[340px]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="text-xs font-black text-gray-400 uppercase tracking-widest">
                  Math Symbols
                </div>
                <button
                  onClick={() => setShowMathPopover(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <FontAwesomeIcon icon={faTimes} />
                </button>
              </div>
              <div className="grid grid-cols-5 gap-2">
                <MathButton
                  onClick={() => insertMath("\\frac{a}{b}")}
                  label="a/b"
                  tooltip="Fraction"
                />
                <MathButton
                  onClick={() => insertMath("x^n")}
                  label="xⁿ"
                  tooltip="Power"
                />
                <MathButton
                  onClick={() => insertMath("x_{n}")}
                  label="xₙ"
                  tooltip="Subscript"
                />
                <MathButton
                  onClick={() => insertMath("\\sqrt{x}")}
                  label="√x"
                  tooltip="Root"
                />
                <MathButton
                  onClick={() => insertMath("\\pm")}
                  label="±"
                  tooltip="Plus-Minus"
                />

                <MathButton
                  onClick={() => insertMath("\\angle")}
                  label="∠"
                  tooltip="Angle"
                />
                <MathButton
                  onClick={() => insertMath("^\\circ")}
                  label="°"
                  tooltip="Degree"
                />
                <MathButton
                  onClick={() => insertMath("\\approx")}
                  label="≈"
                  tooltip="Approx"
                />
                <MathButton
                  onClick={() => insertMath("\\neq")}
                  label="≠"
                  tooltip="Not Equal"
                />
                <MathButton
                  onClick={() => insertMath("\\leq")}
                  label="≤"
                  tooltip="Less/Equal"
                />

                <MathButton
                  onClick={() => insertMath("\\geq")}
                  label="≥"
                  tooltip="Greater/Equal"
                />
                <MathButton
                  onClick={() => insertMath("\\Delta")}
                  label="Δ"
                  tooltip="Delta"
                />
                <MathButton
                  onClick={() => insertMath("\\mu")}
                  label="μ"
                  tooltip="Mu"
                />
                <MathButton
                  onClick={() => insertMath("\\Theta")}
                  label="Θ"
                  tooltip="Theta"
                />
                <MathButton
                  onClick={() => insertMath("\\lambda")}
                  label="λ"
                  tooltip="Lambda"
                />

                <MathButton
                  onClick={() => insertMath("\\sigma")}
                  label="σ"
                  tooltip="Sigma"
                />
                <MathButton
                  onClick={() => insertMath("\\pi")}
                  label="π"
                  tooltip="Pi"
                />
                <MathButton
                  onClick={() => insertMath("\\infty")}
                  label="∞"
                  tooltip="Infinity"
                />
                <MathButton
                  onClick={() => insertMath("\\times")}
                  label="×"
                  tooltip="Multiply"
                />
                <MathButton
                  onClick={() => insertMath("\\div")}
                  label="÷"
                  tooltip="Divide"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar p-6 lg:p-8 bg-white relative group">
        {editor && (
          <>
            <BubbleMenu
              editor={editor}
              shouldShow={({ editor: ed }: { editor: Editor }) =>
                !ed.state.selection.empty &&
                !ed.isActive("image") &&
                !ed.isActive("table")
              }
              className="flex items-center gap-1 p-1 bg-white border border-gray-200 rounded-full shadow-xl z-50"
            >
              <BubbleButton
                onClick={() => editor.chain().focus().toggleBold().run()}
                active={editor.isActive("bold")}
                icon={faBold}
                tooltip="Bold"
              />
              <BubbleButton
                onClick={() => editor.chain().focus().toggleItalic().run()}
                active={editor.isActive("italic")}
                icon={faItalic}
                tooltip="Italic"
              />
              <BubbleButton
                onClick={() => editor.chain().focus().toggleHighlight().run()}
                active={editor.isActive("highlight")}
                icon={faHighlighter}
                tooltip="Highlight"
              />
              <div className="w-px h-4 bg-gray-200 mx-1" />
              <BubbleButton
                onClick={addLinkWithUI}
                active={editor.isActive("link")}
                icon={faLink}
                tooltip="Link"
              />
            </BubbleMenu>

            <BubbleMenu
              editor={editor}
              shouldShow={({ editor: ed }: { editor: Editor }) => ed.isActive("image")}
              className="flex items-center gap-1.5 p-2 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50"
            >
              <ActionButton
                onClick={() => resizeImage("25%")}
                icon={faPlus}
                tooltip="Small"
                dark
                text="S"
              />
              <ActionButton
                onClick={() => resizeImage("50%")}
                icon={faPlus}
                tooltip="Medium"
                dark
                text="M"
              />
              <ActionButton
                onClick={() => resizeImage("75%")}
                icon={faPlus}
                tooltip="Large"
                dark
                text="L"
              />
              <ActionButton
                onClick={() => resizeImage("100%")}
                icon={faPlus}
                tooltip="Full Width"
                dark
                text="F"
              />

              <div className="w-px h-6 bg-slate-700 mx-1" />

              <ActionButton
                onClick={() => alignImage("left")}
                icon={faAlignLeft}
                tooltip="Align Left"
                dark
              />
              <ActionButton
                onClick={() => alignImage("center")}
                icon={faAlignCenter}
                tooltip="Align Center"
                dark
              />
              <ActionButton
                onClick={() => alignImage("right")}
                icon={faAlignRight}
                tooltip="Align Right"
                dark
              />

              <div className="w-px h-6 bg-slate-700 mx-1" />
              <ActionButton
                onClick={deleteImage}
                icon={faTrash}
                tooltip="Delete Image"
                danger
                dark
              />
            </BubbleMenu>
          </>
        )}

        <div
          className="flex-1 cursor-text flex flex-col min-h-[400px]"
          onClick={() => editor.chain().focus().run()}
        >
          <EditorContent
            editor={editor}
            className="prose prose-slate max-w-none w-full h-full flex-1 outline-none prose-headings:font-black prose-p:leading-relaxed prose-a:text-primary prose-a:underline prose-a:font-bold prose-img:rounded-2xl prose-img:shadow-lg prose-img:max-w-full prose-img:mx-auto prose-blockquote:border-l-primary prose-blockquote:bg-purple-50/50 prose-blockquote:py-1 prose-blockquote:px-4 prose-blockquote:rounded-r-lg"
          />
        </div>
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept="image/*"
        className="hidden"
      />

      <div className="p-3 border-t border-gray-100 bg-gray-50 flex justify-end">
        <div className="text-sm font-medium flex items-center gap-2">
          {syncStatus === "saving" && (
            <span className="text-blue-500 flex items-center gap-1.5 animate-pulse">
              Saving...
            </span>
          )}
          {syncStatus === "saved_locally" && (
            <span className="text-emerald-600 flex items-center gap-1.5">
              Saved locally ✓
            </span>
          )}
          {syncStatus === "synced" && (
            <span className="text-emerald-600 flex items-center gap-1.5">
              Synced
            </span>
          )}
        </div>
      </div>

      {editingMathData && (
        <EquationEditDialog
          open={mathEditDialogOpen}
          onOpenChange={setMathEditDialogOpen}
          initialEquation={editingMathData?.latex || ""}
          onSubmit={handleMathEditSubmit}
          title={editingMathData?.pos === -1 ? "Insert Equation" : "Edit Equation"}
          submitButtonText={editingMathData?.pos === -1 ? "Insert" : "Update"}
        />
      )}

      <MindMapEditorDialog
        key={mindMapEditorOpen ? "mm-open" : "mm-closed"}
        open={mindMapEditorOpen}
        onOpenChange={setMindMapEditorOpen}
        initialData={mindMapData}
        onSubmit={(data) => {
          if (mindMapOnSubmit) mindMapOnSubmit(data);
          setMindMapEditorOpen(false);
        }}
      />

      <YoutubeInsertDialog
        open={showYoutubeDialog}
        url={youtubeUrl}
        onUrlChange={setYoutubeUrl}
        onConfirm={confirmYoutube}
        onClose={() => { setShowYoutubeDialog(false); setYoutubeUrl(""); }}
      />
    </div>
  );
}

function ToolbarButton({
  onClick,
  active,
  icon,
  text,
  tooltip,
}: {
  onClick: () => void;
  active?: boolean;
  icon?: any;
  text?: string;
  tooltip?: string;
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      title={tooltip}
      className={`h-9 shrink-0 ${
        text ? "px-3" : "w-9"
      } flex items-center justify-center gap-2 rounded-lg transition-all text-sm font-bold ${
        active
          ? "bg-primary text-white shadow-md shadow-purple-200"
          : "text-slate-500 hover:bg-white hover:text-primary hover:shadow-sm border border-transparent hover:border-gray-200"
      }`}
    >
      {icon ? (
        <FontAwesomeIcon icon={icon} className={text ? "w-4 h-4" : "w-3.5 h-3.5"} />
      ) : null}
      {text && <span>{text}</span>}
    </button>
  );
}

function ActionButton({
  onClick,
  icon,
  tooltip,
  danger,
  dark,
  text,
}: {
  onClick: () => void;
  icon: any;
  tooltip?: string;
  danger?: boolean;
  dark?: boolean;
  text?: string;
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      title={tooltip}
      className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all font-bold text-xs ${
        danger
          ? dark
            ? "text-red-400 hover:bg-red-500/20 hover:text-red-300"
            : "text-red-500 hover:bg-red-50 hover:text-red-600"
          : dark
            ? "text-slate-300 hover:bg-white/10 hover:text-white"
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      }`}
    >
      {text ? (
        <span>{text}</span>
      ) : (
        <FontAwesomeIcon icon={icon} className="w-3.5 h-3.5" />
      )}
    </button>
  );
}

function MathButton({
  onClick,
  label,
  tooltip,
}: {
  onClick: () => void;
  label: string;
  tooltip: string;
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      title={tooltip}
      className="flex items-center justify-center p-2 rounded-lg hover:bg-primary hover:text-white bg-gray-50 text-gray-700 font-bold text-sm transition-colors border border-gray-100 hover:border-primary"
    >
      {label}
    </button>
  );
}

function BubbleButton({
  onClick,
  active,
  icon,
  tooltip,
}: {
  onClick: () => void;
  active?: boolean;
  icon: any;
  tooltip?: string;
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      title={tooltip}
      className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${
        active
          ? "bg-primary text-white"
          : "text-slate-600 hover:bg-slate-100 hover:text-primary"
      }`}
    >
      <FontAwesomeIcon icon={icon} className="w-3 h-3" />
    </button>
  );
}

// ── helpers ──────────────────────────────────────────────────────────────────

function extractYoutubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/,
    /youtube\.com\/shorts\/([A-Za-z0-9_-]{11})/,
  ];
  for (const re of patterns) {
    const m = url.match(re);
    if (m) return m[1];
  }
  return null;
}

// ── YoutubeInsertDialog ───────────────────────────────────────────────────────

function YoutubeInsertDialog({
  open,
  url,
  onUrlChange,
  onConfirm,
  onClose,
}: {
  open: boolean;
  url: string;
  onUrlChange: (v: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}) {
  if (!open) return null;

  const videoId = extractYoutubeId(url.trim());
  const isValid = !!videoId;
  const thumbnailUrl = videoId
    ? `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-[400px] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-red-500 flex items-center justify-center shrink-0">
              <FontAwesomeIcon icon={faVideo} className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="font-black text-gray-800 text-sm leading-tight">
                Embed a YouTube Video
              </p>
              <p className="text-[11px] text-gray-400 leading-tight mt-0.5">
                Paste any YouTube link below
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-400 transition-colors"
          >
            <FontAwesomeIcon icon={faTimes} className="w-3 h-3" />
          </button>
        </div>

        {/* URL input */}
        <div className="px-5 pt-4 pb-3">
          <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest block mb-1.5">
            Video URL
          </label>
          <div className="relative">
            <input
              type="url"
              value={url}
              onChange={(e) => onUrlChange(e.target.value)}
              placeholder="https://youtube.com/watch?v=..."
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && isValid && onConfirm()}
              className={`w-full border rounded-xl px-4 py-2.5 text-sm outline-none transition-all pr-10 ${
                url && !isValid
                  ? "border-red-300 bg-red-50 focus:border-red-400 focus:ring-1 focus:ring-red-300"
                  : isValid
                    ? "border-green-300 bg-green-50 focus:border-green-400 focus:ring-1 focus:ring-green-300"
                    : "border-gray-200 focus:border-primary focus:ring-1 focus:ring-ring"
              }`}
            />
            {url && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {isValid ? (
                  <FontAwesomeIcon icon={faCheck} className="w-3.5 h-3.5 text-green-500" />
                ) : (
                  <FontAwesomeIcon icon={faTimes} className="w-3.5 h-3.5 text-red-400" />
                )}
              </div>
            )}
          </div>
          {url && !isValid && (
            <p className="text-[11px] text-red-400 mt-1.5 leading-snug">
              That doesn&apos;t look like a valid YouTube link. Try copying it directly from the browser address bar.
            </p>
          )}
        </div>

        {/* Thumbnail preview */}
        <div className="px-5 pb-4">
          {thumbnailUrl ? (
            <div className="relative rounded-xl overflow-hidden border border-gray-100 bg-black aspect-video w-full">
              { }
              <img
                src={thumbnailUrl}
                alt="Video preview"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-12 h-12 rounded-full bg-red-600/90 flex items-center justify-center shadow-lg">
                  <div className="w-0 h-0 border-t-[8px] border-t-transparent border-b-[8px] border-b-transparent border-l-[14px] border-l-white ml-1" />
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 aspect-video w-full flex flex-col items-center justify-center gap-2">
              <FontAwesomeIcon icon={faVideo} className="w-7 h-7 text-gray-300" />
              <p className="text-xs text-gray-400 font-medium">
                Preview will appear here
              </p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 px-5 py-4 border-t border-gray-100 bg-gray-50">
          <button
            onClick={onClose}
            className="flex-1 h-10 rounded-xl border border-gray-200 text-gray-600 font-bold text-sm hover:bg-gray-100 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!isValid}
            className={`flex-1 h-10 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
              isValid
                ? "bg-red-500 hover:bg-red-600 text-white shadow-sm"
                : "bg-gray-200 text-gray-400 cursor-not-allowed"
            }`}
          >
            <FontAwesomeIcon icon={faVideo} className="w-3.5 h-3.5" />
            Embed Video
          </button>
        </div>
      </div>
    </div>
  );
}
