import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  Strikethrough,
  MessageCircleQuestionIcon,
  ImageIcon,
  Youtube,
  Table as TableIcon,
  Sigma,
  Upload,
  Code,
  Pi,
  PlusCircle,
  Columns2,
  CheckSquare,
} from "lucide-react";
import { Toggle } from "../ui/toggle";
import { menuBarStateSelector } from "./menuBarState";
import { McqDialog } from "./McqDialog";
import { ImageDialog } from "./image-dialog";
import { EquationEditDialog } from "./EquationEditDialog";
import React, { useState } from "react";
import { FillBlankDialog } from "./FillBlankDialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/tiptap-ui-primitive/tooltip";
import { MatchTheFollowingDialog } from "@/features/match-the-following";
import { TrueOrFalseDialog } from "@/features/truorfalsection/TrueOrFalseDialog";

type MathInsertType = "inline" | "block";

const Sep = () => <div className="mx-0.5 h-6 w-px bg-border shrink-0" />;

export const MenuBar = ({ editor, docxSlot }: { editor: Editor | null; docxSlot?: React.ReactNode }) => {
  const [isMcqModalOpen, setIsMcqModalOpen] = useState(false);
  const [isImageDialogOpen, setIsImageDialogOpen] = useState(false);
  const [equationInsertDialogOpen, setEquationInsertDialogOpen] = useState(false);
  const [equationInsertType, setEquationInsertType] = useState<MathInsertType>("inline");
  const [isFillBlankDialogOpen, setIsFillBlankDialogOpen] = useState(false);
  const [isMatchTheFollowingModalOpen, setIsMatchTheFollowingModalOpen] = useState(false);
  const [isTrueOrFalseModalOpen, setIsTrueOrFalseModalOpen] = useState(false);
  const editorState = useEditorState({
    editor,
    selector: menuBarStateSelector,
  });

  if (!editor) {
    return null;
  }
  const OptionGroups = [
    {
      name: "Headings",
      items: [
        {
          icon: <Heading1 className="size-4" />,
          onClick: () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
          pressed: editorState?.isHeading1 ?? false,
          title: "Heading 1",
        },
        {
          icon: <Heading2 className="size-4" />,
          onClick: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
          pressed: editorState?.isHeading2 ?? false,
          title: "Heading 2",
        },
        {
          icon: <Heading3 className="size-4" />,
          onClick: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
          pressed: editorState?.isHeading3 ?? false,
          title: "Heading 3",
        },
      ],
    },
    {
      name: "Formatting",
      items: [
        {
          icon: <Bold className="size-4" />,
          onClick: () => editor.chain().focus().toggleBold().run(),
          pressed: editorState?.isBold ?? false,
          title: "Bold",
        },
        {
          icon: <Italic className="size-4" />,
          onClick: () => editor.chain().focus().toggleItalic().run(),
          pressed: editorState?.isItalic ?? false,
          title: "Italic",
        },
        {
          icon: <Strikethrough className="size-4" />,
          onClick: () => editor.chain().focus().toggleStrike().run(),
          pressed: editorState?.isStrike ?? false,
          title: "Strike",
        },
      ],
    },
    {
      name: "Alignment",
      items: [
        {
          icon: <AlignLeft className="size-4" />,
          onClick: () => editor.chain().focus().setTextAlign("left").run(),
          pressed: editor.isActive({ textAlign: "left" }),
          title: "Align Left",
        },
        {
          icon: <AlignCenter className="size-4" />,
          onClick: () => editor.chain().focus().setTextAlign("center").run(),
          pressed: editor.isActive({ textAlign: "center" }),
          title: "Align Center",
        },
        {
          icon: <AlignRight className="size-4" />,
          onClick: () => editor.chain().focus().setTextAlign("right").run(),
          pressed: editor.isActive({ textAlign: "right" }),
          title: "Align Right",
        },
      ],
    },
    {
      name: "Lists",
      items: [
        {
          icon: <List className="size-4" />,
          onClick: () => editor.chain().focus().toggleBulletList().run(),
          pressed: editorState?.isBulletList ?? false,
          title: "Bullet List",
        },
        {
          icon: <ListOrdered className="size-4" />,
          onClick: () => editor.chain().focus().toggleOrderedList().run(),
          pressed: editorState?.isOrderedList ?? false,
          title: "Ordered List",
        },
        {
          icon: <Highlighter className="size-4" />,
          onClick: () => editor.chain().focus().toggleHighlight().run(),
          pressed: editor.isActive("highlight"),
          title: "Highlight",
        },
      ],
    },
    {
      name: "Insert",
      items: [
        {
          icon: <MessageCircleQuestionIcon className="size-4" />,
          onClick: () => setIsMcqModalOpen(true),
          pressed: editor.isActive("mcq"),
          title: "Insert MCQ",
        },
        {
          icon: <ImageIcon className="size-4" />,
          onClick: () => {
            setIsImageDialogOpen(true);
          },
          pressed: editorState?.isImage,
          title: "Insert Image URL",
        },
        {
          icon: <PlusCircle className="size-4" />,
          onClick: () => setIsFillBlankDialogOpen(true),
          pressed: editor.isActive("fillBlank"),
          title: "Insert Fill-in-the-Blank",
        },
        {
          icon: <Upload className="size-4" />,
          onClick: () => {
            editor.chain().focus().setImageUploadNode().run();
          },
          pressed: editorState?.isImageUpload,
          title: "Upload Image",
        },
        {
          icon: <Youtube className="size-4" />,
          onClick: () => {
            const url = window.prompt("Enter YouTube URL");
            if (url) {
              editor.commands.setYoutubeVideo({
                src: url,
                width: 640,
                height: 480,
              });
            }
          },
          pressed: editorState?.isYoutube,
          title: "Insert YouTube Video",
        },
        {
          icon: <TableIcon className="size-4" />,
          onClick: () => {
            editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
          },
          pressed: editorState?.isTable,
          title: "Insert Table",
        },
      ],
    },
    {
      name: "Equations",
      items: [
        {
          icon: <Sigma className="size-4" />,
          onClick: () => {
            setEquationInsertType("inline");
            setEquationInsertDialogOpen(true);
          },
          pressed: editorState?.isInlineMath,
          title: "Insert Inline Equation",
        },
        {
          icon: <Pi className="size-4" />,
          onClick: () => {
            setEquationInsertType("block");
            setEquationInsertDialogOpen(true);
          },
          pressed: editorState?.isBlockMath,
          title: "Insert Block Equation",
        },
        {
          icon: <Code className="size-4" />,
          onClick: () => editor.chain().focus().toggleCodeBlock().run(),
          pressed: editorState?.isCodeBlock ?? false,
          title: "Code Block",
        },
      ],
    },
    {
      name: "Interactive",
      items: [
        {
          icon: <Columns2 className="size-4" aria-label="Match the Following" />,
          onClick: () => setIsMatchTheFollowingModalOpen(true),
          pressed: false,
          title: "Match the Following",
        },
        {
          icon: (
            <CheckSquare
              className="size-4"
              aria-label="True or False"
            />
          ),
          onClick: () => setIsTrueOrFalseModalOpen(true),
          pressed: false,
          title: "True or False",
        },
      ],
    },
  ];

  const renderGroup = (items: typeof OptionGroups[0]['items']) =>
    items.map((opt) => (
      <Tooltip key={opt.title} delay={200}>
        <TooltipTrigger asChild>
          <Toggle pressed={opt.pressed} onPressedChange={opt.onClick}>{opt.icon}</Toggle>
        </TooltipTrigger>
        <TooltipContent><p>{opt.title}</p></TooltipContent>
      </Tooltip>
    ));

  return (
    <>
      <McqDialog
        open={isMcqModalOpen}
        onOpenChange={setIsMcqModalOpen}
        onSubmit={(data) => {
          editor.chain().focus().insertMcq(data).run();
        }}
      />
      <ImageDialog
        open={isImageDialogOpen}
        onOpenChange={setIsImageDialogOpen}
        onSubmit={(url) => {
          editor.chain().focus().setImage({ src: url }).run();
        }}
      />
      <EquationEditDialog
        open={equationInsertDialogOpen}
        onOpenChange={setEquationInsertDialogOpen}
        initialEquation=""
        title={equationInsertType === "inline" ? "Insert Inline Equation" : "Insert Block Equation"}
        submitButtonText="Insert"
        onSubmit={(latex) => {
          if (equationInsertType === "inline") {
            editor.chain().focus().insertInlineMath({ latex }).run();
          } else {
            editor.chain().focus().insertBlockMath({ latex }).run();
          }
          setEquationInsertDialogOpen(false);
        }}
      />
      <div className="bg-background p-1.5 flex flex-wrap items-center gap-0.5">
        {OptionGroups.map((group, groupIndex) => (
          <React.Fragment key={group.name}>
            {renderGroup(group.items)}
            {groupIndex < OptionGroups.length - 1 && <Sep />}
          </React.Fragment>
        ))}
        {docxSlot != null && (
          <>
            <Sep />
            <div className="flex shrink-0 items-center gap-2">{docxSlot}</div>
          </>
        )}
      </div>

      <FillBlankDialog
        open={isFillBlankDialogOpen}
        onOpenChange={setIsFillBlankDialogOpen}
        onSubmit={(data) => {
          editor
            .chain()
            .focus()
            .insertFillBlank({
              question: data.question,
              answer: data.answer,
              explanation: data.explanation,
            })
            .run();
        }}
      />
      <MatchTheFollowingDialog
        open={isMatchTheFollowingModalOpen}
        onOpenChange={setIsMatchTheFollowingModalOpen}
        onSubmit={(data) => {
          editor
            .chain()
            .focus()
            .insertMatchTheFollowing(data)
            .run();
        }}
      />
      <TrueOrFalseDialog
        open={isTrueOrFalseModalOpen}
        onOpenChange={setIsTrueOrFalseModalOpen}
        onSubmit={(data) => {
          const first = data.items[0];
          editor
            .chain()
            .focus()
            .insertTrueOrFalse({
              statement: first?.statement ?? "",
              correct: first?.correct === "false" ? "false" : "true",
              explanation: data.explanation ?? "",
            })
            .run();
        }}
      />
    </>
  );
};
