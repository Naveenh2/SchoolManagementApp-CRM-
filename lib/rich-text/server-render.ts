/**
 * Server-side TipTap JSON → HTML rendering.
 * Uses generateHTML from @tiptap/html (works in Node.js).
 * Extensions output full HTML (no React NodeViews).
 */

import { generateHTML } from "@tiptap/html";
import { Node } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableCell } from "@tiptap/extension-table-cell";
import { Image } from "@tiptap/extension-image";
import Youtube from "@tiptap/extension-youtube";
import katex from "katex";

import { commentMarkExtension } from "@/lib/tiptap/extensions/comment-mark";
import { highlightExtension } from "@/lib/tiptap/extensions/highlight";
import { logger } from "@/lib/logger";
import { jsonContentToHtml } from "@/lib/rich-text/json-content-to-html";

function encodeHtmlAttr(html: string): string {
  return html
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function decodeHtmlAttr(html: string): string {
  return html
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/**
 * Renders $...$ and $$...$$ in HTML to KaTeX output.
 * Mirrors MathContentRenderer logic for server-side.
 */
function renderMathInHtml(html: string): string {
  if (!html || !html.includes("$")) return html;

  let result = html;
  const placeholders: { placeholder: string; rendered: string }[] = [];
  let counter = 0;

  result = result.replace(/\$\$([^$]+)\$\$/g, (_, latex) => {
    const trimmed = latex.trim();
    const placeholder = `__MATH_BLOCK_${counter++}__`;
    try {
      const rendered = katex.renderToString(trimmed, { throwOnError: false, displayMode: true });
      placeholders.push({ placeholder, rendered });
    } catch {
      placeholders.push({ placeholder, rendered: trimmed });
    }
    return placeholder;
  });

  result = result.replace(/(?<!\$)\$(?!\$)([^$]+)\$(?!\$)/g, (_, latex) => {
    const trimmed = latex.trim();
    const placeholder = `__MATH_INLINE_${counter++}__`;
    try {
      const rendered = katex.renderToString(trimmed, { throwOnError: false, displayMode: false });
      placeholders.push({ placeholder, rendered });
    } catch {
      placeholders.push({ placeholder, rendered: trimmed });
    }
    return placeholder;
  });

  for (const { placeholder, rendered } of placeholders) {
    result = result.replace(placeholder, rendered);
  }
  return result;
}

const StaticBlockMath = Node.create({
  name: "blockMath",
  group: "block",
  atom: true,
  addAttributes() {
    return { latex: { default: "" } };
  },
  renderHTML({ node }) {
    const { latex } = node.attrs;
    try {
      const html = katex.renderToString(latex, { throwOnError: false, displayMode: true });
      return ["div", { class: "katex-display", "data-latex": latex }, ["span", { "data-raw-html": encodeHtmlAttr(html) }]];
    } catch {
      return ["div", { class: "block-math-error" }, latex];
    }
  },
});

const StaticInlineMath = Node.create({
  name: "inlineMath",
  group: "inline",
  inline: true,
  atom: true,
  addAttributes() {
    return { latex: { default: "" } };
  },
  renderHTML({ node }) {
    const { latex } = node.attrs;
    try {
      const html = katex.renderToString(latex, { throwOnError: false, displayMode: false });
      return ["span", { class: "katex", "data-latex": latex }, ["span", { "data-raw-html": encodeHtmlAttr(html) }]];
    } catch {
      return ["span", { class: "inline-math-error" }, latex];
    }
  },
});

const StaticMcq = Node.create({
  name: "mcq",
  group: "block",
  atom: true,
  addAttributes() {
    return {
      question: { default: "" },
      options: { default: ["", "", "", ""] },
      correctAnswer: { default: 0 },
      explanation: { default: "" },
    };
  },
  renderHTML({ node }) {
    const attrs = node.attrs;
    const question = jsonContentToHtml(attrs.question ?? "");
    const optionsRaw = Array.isArray(attrs.options) ? attrs.options : ["", "", "", ""];
    const options = optionsRaw.map(jsonContentToHtml);
    const correctAnswer = Number(attrs.correctAnswer) || 0;
    const explanation = jsonContentToHtml(attrs.explanation ?? "");

    const questionHtml = renderMathInHtml(question);
    const optionsHtml = options.map((opt) => renderMathInHtml(String(opt)));
    const explanationHtml = renderMathInHtml(explanation);

    const correctOpt = optionsHtml[correctAnswer] ?? "";

    return [
      "div",
      { class: "my-4 rounded-lg border border-dashed border-border bg-card p-4" },
      ["div", { class: "mb-3 font-semibold text-lg" }, ["span", { "data-raw-html": encodeHtmlAttr(questionHtml) }]],
      [
        "ul",
        { class: "list-none space-y-2 pl-0" },
        ...optionsHtml.map((opt) => [
          "li",
          { class: "flex items-center gap-2" },
          ["span", { class: "size-4 shrink-0 rounded-full border-2 border-primary" }],
          ["span", { class: "text-sm font-medium", "data-raw-html": encodeHtmlAttr(opt) }],
        ]),
      ],
      [
        "div",
        { class: "mt-3 rounded-md bg-muted p-3 text-sm" },
        ["div", { class: "font-semibold" }, "Correct Answer:"],
        ["div", { class: "mt-1 rounded border border-input bg-background px-2 py-1 font-normal", "data-raw-html": encodeHtmlAttr(correctOpt) }],
        explanation
          ? [
              "div",
              { class: "mt-2 text-muted-foreground" },
              ["span", { class: "font-semibold text-foreground" }, "Explanation: "],
              ["span", { "data-raw-html": encodeHtmlAttr(explanationHtml) }],
            ]
          : [],
      ].flat(),
    ];
  },
});

const StaticMatchTheFollowing = Node.create({
  name: "matchTheFollowing",
  group: "block",
  atom: true,
  addAttributes() {
    return { data: { default: null } };
  },
  renderHTML({ node }) {
    const data = node.attrs.data;
    if (!data) return ["div", { class: "p-4 border border-dashed text-red-600" }, "Invalid Match data"];

    const prompt = renderMathInHtml(jsonContentToHtml(data.prompt));
    const leftItems = (data.leftItems ?? []).map((v: any) => renderMathInHtml(jsonContentToHtml(v)));
    const rightItems = (data.rightItems ?? []).map((v: any) => renderMathInHtml(jsonContentToHtml(v)));
    const size = Math.min(leftItems.length, rightItems.length);

    return [
      "div",
      { class: "my-4 rounded-lg border border-dashed border-border bg-card p-4" },
      ["div", { class: "font-semibold mb-3", "data-raw-html": encodeHtmlAttr(prompt) }],
      [
        "ul",
        { class: "list-none space-y-2 pl-0" },
        ...Array.from({ length: size }).map((_, i) => [
          "li",
          { class: "flex gap-2 text-sm" },
          ["span", { "data-raw-html": encodeHtmlAttr(leftItems[i] ?? "") }],
          ["span", { class: "text-muted-foreground" }, "→"],
          ["span", { "data-raw-html": encodeHtmlAttr(rightItems[i] ?? "") }],
        ]),
      ],
    ];
  },
});

const StaticTrueOrFalse = Node.create({
  name: "trueOrFalse",
  group: "block",
  atom: true,
  addAttributes() {
    return {
      statement: { default: "" },
      correct: { default: "true" },
      explanation: { default: "" },
    };
  },
  renderHTML({ node }) {
    const { statement, correct, explanation } = node.attrs;
    const stmtHtml = renderMathInHtml(jsonContentToHtml(statement ?? ""));
    const explHtml = renderMathInHtml(jsonContentToHtml(explanation ?? ""));
    const children: unknown[] = [
      ["div", { class: "font-semibold mb-2", "data-raw-html": encodeHtmlAttr(stmtHtml) }],
      ["div", { class: "text-sm text-muted-foreground" }, `Answer: ${String(correct)}`],
    ];
    if (explanation) {
      const isContent = typeof explanation === "string" ? explanation : !!(explanation as any)?.content;
      if (isContent) {
        children.push(["div", { class: "mt-2 text-sm", "data-raw-html": encodeHtmlAttr(explHtml) }]);
      }
    }
    return ["div", { class: "my-4 rounded-lg border border-dashed border-border bg-card p-4" }, ...children];
  },
});

const StaticFillBlank = Node.create({
  name: "fillBlank",
  group: "inline",
  inline: true,
  atom: true,
  addAttributes() {
    return {
      question: { default: "" },
      answer: { default: "" },
      explanation: { default: "" },
      textParts: { default: null },
      blanks: { default: null },
    };
  },
  renderHTML({ node }) {
    const attrs = node.attrs;
    const question = String(attrs.question ?? "");
    const textParts = Array.isArray(attrs.textParts) ? attrs.textParts : question.split("____");
    const answer = String(attrs.answer ?? "");

    const fallbackParts = question.split("____");
    const parts = textParts.length > 0 ? textParts : fallbackParts;
    const answers = answer ? answer.split(",").map((a: string) => a.trim()) : [];

    const segments: (string | unknown[])[] = [];
    for (let i = 0; i < parts.length; i++) {
      if (parts[i]) {
        segments.push(["span", { class: "text-sm font-medium text-slate-700" }, parts[i]]);
      }
      if (i < parts.length - 1) {
        const ans = answers[i] ?? "";
        segments.push([
          "span",
          { class: "rounded-md border-b-2 border-slate-300 bg-transparent px-1 py-0.5 text-sm" },
          ans || "\u00A0",
        ]);
      }
    }

    return ["span", { class: "inline-flex items-center gap-1.5", "data-type": "fill-blank" }, ...segments];
  },
});

const SERVER_EXTENSIONS = [
  StarterKit.configure({
    bulletList: { HTMLAttributes: { class: "list-disc ml-3" } },
    orderedList: { HTMLAttributes: { class: "list-decimal ml-3" } },
    codeBlock: {
      HTMLAttributes: {
        class: "rounded-md bg-stone-100 p-2 font-mono font-medium text-stone-950",
      },
    },
  }),
  TextAlign.configure({ types: ["heading", "paragraph"] }),
  highlightExtension,
  commentMarkExtension,
  StaticMcq,
  StaticFillBlank,
  StaticMatchTheFollowing,
  StaticTrueOrFalse,
  Table.configure({ resizable: false }),
  TableRow,
  TableHeader,
  TableCell,
  Youtube.configure({ controls: true, nocookie: true }),
  StaticBlockMath,
  StaticInlineMath,
  Image.configure({ inline: false }),
];

const RAW_HTML_REGEX = /<span data-raw-html="([^"]+)"><\/span>/g;

/**
 * Converts TipTap JSON to HTML on the server.
 * Use in Server Components for read-only content display.
 */
export function richTextJsonToHtml(content: unknown): string {
  if (!content || typeof content !== "object" || !("type" in content)) {
    return "<p></p>";
  }

  try {
    const html = generateHTML(content as Parameters<typeof generateHTML>[0], SERVER_EXTENSIONS);
    return html.replace(RAW_HTML_REGEX, (_, encoded) => decodeHtmlAttr(encoded));
  } catch (error) {
    logger.error({ err: error }, "[rich-text server-render] Error");
    return "<p></p>";
  }
}
