import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableCell } from "@tiptap/extension-table-cell";
import { Image } from "@tiptap/extension-image";
import Youtube from "@tiptap/extension-youtube";
import { Mathematics } from "@tiptap/extension-mathematics";

import { commentMarkExtension } from "./comment-mark";
import { highlightExtension } from "./highlight";
import { Mcq } from "./mcq";
import { FillBlank } from "./fill-blank";
import { MatchTheFollowingNode } from "./match-the-following-node";
import { TrueOrFalseNode } from "./true-or-false-node";
import { CustomHeading } from "./heading";

/**
 * Read-only extensions: same node types as the editor (so saved JSON renders correctly)
 * but without editing features (no FileHandler, ImageUploadNode, UniqueID).
 */
export function getReadOnlyExtensions() {
  return [
    StarterKit.configure({
      // heading handled by CustomHeading below
      heading: false,
      paragraph: {
        HTMLAttributes: { class: "my-4 leading-7 first:mt-0 last:mb-0" },
      },
      bulletList: { HTMLAttributes: { class: "my-4 ml-6 list-disc space-y-1" } },
      orderedList: { HTMLAttributes: { class: "my-4 ml-6 list-decimal space-y-1" } },
      codeBlock: {
        HTMLAttributes: { class: "font-mono text-sm overflow-x-auto" },
      },
    }),
    CustomHeading.configure({ levels: [1, 2, 3, 4, 5, 6] }),
    TextAlign.configure({
      types: ["heading", "paragraph"],
      alignments: ["left", "center", "right", "justify"],
    }),
    highlightExtension,
    commentMarkExtension,
    Mcq,
    FillBlank,
    MatchTheFollowingNode,
    TrueOrFalseNode,
    Table.configure({ resizable: false }),
    TableRow,
    TableHeader,
    TableCell,
    Youtube.configure({ controls: true, nocookie: true }),
    Mathematics.configure({ katexOptions: { throwOnError: false } }),
    Image.configure({ inline: false }),
  ];
}
