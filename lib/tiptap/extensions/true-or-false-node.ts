"use client";

import { Node, mergeAttributes, type Command } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import type { JSONContent } from "@tiptap/react";
import { TrueOrFalseNodeView } from "@/components/rich-text-editor/TrueOrFalseNodeView";

export type TrueOrFalseAttrs = {
  statement: string | JSONContent;
  correct: "true" | "false";
  explanation: string | JSONContent;
};

declare module "@tiptap/core" {

  interface Commands<ReturnType> {
    trueOrFalse: {
      insertTrueOrFalse: (attrs: TrueOrFalseAttrs) => ReturnType;
    };
  }
}

export const TrueOrFalseNode = Node.create({
  name: "trueOrFalse",

  group: "block",
  atom: true,

  addAttributes() {
    return {
      statement: {
        default: "",
        parseHTML: (el: HTMLElement) => {
          const val = el.getAttribute("data-statement");
          if (!val) return "";
          try {
            return JSON.parse(val) as JSONContent | string;
          } catch {
            return val; // Legacy HTML string
          }
        },
        renderHTML: (attrs: TrueOrFalseAttrs) => ({
          "data-statement":
            typeof attrs.statement === "string"
              ? attrs.statement
              : JSON.stringify(attrs.statement),
        }),
      },
      correct: {
        default: "true" as "true" | "false",
        parseHTML: (el: HTMLElement) => (el.getAttribute("data-correct") === "false" ? "false" : "true"),
        renderHTML: (attrs: TrueOrFalseAttrs) => ({ "data-correct": attrs.correct }),
      },
      explanation: {
        default: "",
        parseHTML: (el: HTMLElement) => {
          const val = el.getAttribute("data-explanation");
          if (!val) return "";
          try {
            return JSON.parse(val) as JSONContent | string;
          } catch {
            return val; // Legacy HTML string
          }
        },
        renderHTML: (attrs: TrueOrFalseAttrs) => ({
          "data-explanation":
            typeof attrs.explanation === "string"
              ? attrs.explanation
              : JSON.stringify(attrs.explanation),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "true-or-false-block" }];
  },

  renderHTML(props) {
    const htmlAttributes = props.HTMLAttributes;
    return ["true-or-false-block", mergeAttributes(htmlAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(TrueOrFalseNodeView);
  },

  addCommands() {
    return {
      insertTrueOrFalse:
        (attrs: TrueOrFalseAttrs): Command =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs,
        }),
    };
  },
});
