import { Node, mergeAttributes, type Command } from "@tiptap/core";
import { ReactNodeViewRenderer, type JSONContent } from "@tiptap/react";
import { McqNodeView } from "@/components/rich-text-editor/McqNodeView";

export const Mcq = Node.create({
  name: "mcq",

  group: "block",
  atom: true,

  addAttributes() {
    return {
      question: {
        default: "",
        parseHTML: (el) => {
          const val = el.getAttribute("data-question");
          if (!val) return "";
          try {
            return JSON.parse(val) as JSONContent | string;
          } catch {
            // Legacy: raw HTML string stored before the fix
            return val;
          }
        },
        renderHTML: (attrs) => ({
          "data-question": typeof attrs.question === "string"
            ? attrs.question
            : JSON.stringify(attrs.question),
        }),
      },
      options: {
        default: ["", "", "", ""],
        parseHTML: (el) => {
          const val = el.getAttribute("data-options");
          if (!val) return ["", "", "", ""];
          try {
            const parsed = JSON.parse(val) as (string | JSONContent)[];
            return Array.isArray(parsed) ? parsed : ["", "", "", ""];
          } catch {
            return ["", "", "", ""];
          }
        },
        renderHTML: (attrs) => ({ "data-options": JSON.stringify(attrs.options) }),
      },
      correctAnswer: {
        default: 0,
        parseHTML: (el) => parseInt(el.getAttribute("data-correct-answer") ?? "0", 10) || 0,
        renderHTML: (attrs) => ({ "data-correct-answer": String(attrs.correctAnswer) }),
      },
      explanation: {
        default: "",
        parseHTML: (el) => {
          const val = el.getAttribute("data-explanation");
          if (!val) return "";
          try {
            return JSON.parse(val) as JSONContent | string;
          } catch {
            // Legacy: raw HTML string stored before the fix
            return val;
          }
        },
        renderHTML: (attrs) => ({
          "data-explanation": typeof attrs.explanation === "string"
            ? attrs.explanation
            : JSON.stringify(attrs.explanation),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "mcq-block" }];
  },

  renderHTML({ HTMLAttributes: htmlAttributes }) {
    return ["mcq-block", mergeAttributes(htmlAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(McqNodeView);
  },

  addCommands() {
    return {
      insertMcq:
        (options: {
          question: string | JSONContent;
          options: (string | JSONContent)[];
          correctAnswer: number;
          explanation: string | JSONContent;
        }): Command =>
          ({ commands }) => {
            return commands.insertContent({
              type: "mcq",
              attrs: options,
            });
          },
    };
  },
});
