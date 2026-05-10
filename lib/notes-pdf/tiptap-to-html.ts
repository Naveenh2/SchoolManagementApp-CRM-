import { generateHTML } from "@tiptap/html";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableCell } from "@tiptap/extension-table-cell";
import { Image } from "@tiptap/extension-image";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import { Node } from "@tiptap/core";
import "katex/dist/katex.min.css";

import katex from "katex";

import { highlightExtension } from "@/lib/tiptap/extensions/highlight";
import { logger } from "@/lib/logger";

/**
 * custom youtube node
 */
const StaticYoutube = Node.create({
  name: "youtube",
  group: "block",
  atom: true,
  addAttributes() {
    return {
      src: { default: null },
    };
  },
  renderHTML({ node }) {
    const { src } = node.attrs;

    if (!src) {
      return ["span", {}, ""]; // Fallback if no URL
    }

    return [
      "a",
      {
        href: src,
        target: "_blank",
        rel: "noopener noreferrer",
        style: "color:#2563eb;text-decoration:underline;word-break:break-all;",
      },
      src,
    ];
  },
});

/**
 * Handle explicitly created blockMath nodes from the database JSON
 */
const StaticBlockMath = Node.create({
  name: "blockMath",
  group: "block",
  atom: true,
  addAttributes() {
    return {
      latex: { default: "" },
    };
  },
  renderHTML({ node }) {
    const { latex } = node.attrs;
    try {
      const html = katex.renderToString(latex, { throwOnError: false, displayMode: true });
      // To properly inject raw HTML string into TipTap without escaping, we must wrap it in a pseudo-element
      // and use the unescaped content injection method.
      return ["div", { class: "katex-display", "data-latex": latex }, 
        ["span", { "data-raw-html": encodeHtmlAttr(html) }]
      ];
    } catch {
      return ["div", { class: "block-math-error" }, latex];
    }
  },
});

/**
 * Handle explicitly created inlineMath nodes from the database JSON
 */
const StaticInlineMath = Node.create({
  name: "inlineMath",
  group: "inline",
  inline: true,
  atom: true,
  addAttributes() {
    return {
      latex: { default: "" },
    };
  },
  renderHTML({ node }) {
    const { latex } = node.attrs;
    try {
      const html = katex.renderToString(latex, { throwOnError: false, displayMode: false });
      return ["span", { class: "katex", "data-latex": latex }, 
        ["span", { "data-raw-html": encodeHtmlAttr(html) }]
      ];
    } catch {
      return ["span", { class: "inline-math-error" }, latex];
    }
  },
});

function encodeHtmlAttr(html: string): string {
  return html
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/*
 * FINAL EXTENSIONS 
 */
const PDF_EXTENSIONS = [
  StarterKit,

  TextAlign.configure({
    types: ["heading", "paragraph"],
  }),

  highlightExtension,
  Subscript,
  Superscript,

  Image.configure({
    HTMLAttributes: {
      class: "max-w-full h-auto my-4",
    },
  }),

  // Tables (you said you have them)
  Table.configure({ resizable: false }),
  TableRow,
  TableHeader,
  TableCell,

  StaticBlockMath,
  StaticInlineMath,
  StaticYoutube,
];

/**
 * Converts a TipTap JSON document (from Prisma `Json` field) into an HTML string.
 * Falls back to an empty paragraph if the document is null/undefined/invalid.
 */
export function tiptapJsonToHtml(contentJson: unknown): string {
  if (
    !contentJson ||
    typeof contentJson !== "object" ||
    !("type" in contentJson)
  ) {
    return "<p><em>No notes available for this topic.</em></p>";
  }

  try {
    // generateHTML expects a valid TipTap document JSON
    const renderedHtml = generateHTML(
      contentJson as Parameters<typeof generateHTML>[0],
      PDF_EXTENSIONS,
    );
    // Inject the raw unescaped math HTML blocks that we passed via data attributes
    return renderedHtml.replace(/<span data-raw-html="([^"]+)"><\/span>/g, (_, encodedHtml) => 
      decodeHtmlAttr(encodedHtml)
    );
  } catch (error) {
    logger.error({ err: error }, "[tiptap-to-html] Error");
    return "<p><em>Could not render notes for this topic.</em></p>";
  }
}

function decodeHtmlAttr(html: string): string {
  return html
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}
