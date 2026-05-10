import { Node, mergeAttributes, type Command } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { FillBlankNodeView } from "@/components/rich-text-editor/FillBlankNodeView";

export const FillBlank = Node.create({
  name: "fillBlank",

  inline: true,
  group: "inline",
  atom: true,

  addAttributes() {
    return {
      question: {
        default: "",
        parseHTML: (el) => el.getAttribute("data-question") ?? "",
        renderHTML: (attrs) => ({ "data-question": attrs.question }),
      },
      answer: {
        default: "",
        parseHTML: (el) => el.getAttribute("data-answer") ?? "",
        renderHTML: (attrs) => ({ "data-answer": attrs.answer }),
      },
      explanation: {
        default: "",
        parseHTML: (el) => el.getAttribute("data-explanation") ?? "",
        renderHTML: (attrs) => ({ "data-explanation": attrs.explanation }),
      },
      userAnswer: {
        default: "",
        parseHTML: (el) => el.getAttribute("data-user-answer") ?? "",
        renderHTML: (attrs) => ({ "data-user-answer": attrs.userAnswer }),
      },
      status: {
        default: "unanswered",
        parseHTML: (el) => el.getAttribute("data-status") ?? "unanswered",
        renderHTML: (attrs) => ({ "data-status": attrs.status }),
      },
      textParts: {
        default: null,
        parseHTML: (el) => {
          const val = el.getAttribute("data-text-parts");
          return val ? JSON.parse(val) : null;
        },
        renderHTML: (attrs) => {
          if (!attrs.textParts) return {};
          return { "data-text-parts": JSON.stringify(attrs.textParts) };
        },
      },
      blanks: {
        default: null,
        parseHTML: (el) => {
          const val = el.getAttribute("data-blanks");
          return val ? JSON.parse(val) : null;
        },
        renderHTML: (attrs) => {
          if (!attrs.blanks) return {};
          return { "data-blanks": JSON.stringify(attrs.blanks) };
        },
      },
    };
  },

  parseHTML() {
    return [{ tag: "span[data-type='fill-blank']" }];
  },

  renderHTML({ HTMLAttributes: htmlAttributes }) {
    return ["span", mergeAttributes(htmlAttributes, { "data-type": "fill-blank" })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(FillBlankNodeView);
  },

  addCommands() {
    return {
      checkAllBlanks:
        (currentPos?: number, currentValue?: string): Command =>
          ({ tr, state, dispatch }) => {
            if (dispatch) {
              state.doc.descendants((node, pos) => {
                if (node.type.name === "fillBlank") {
                  const attrs = node.attrs;
                  let updatedAttrs = { ...attrs };
                  let changed = false;

                  if (attrs.blanks && Array.isArray(attrs.blanks)) {
                    const newBlanks = attrs.blanks.map((b: { userAnswer: string; status: string; answer: string }) => {
                      let userAnswer = b.userAnswer;
                      // Update current blank if we have pos/value
                      if (pos === currentPos && currentValue !== undefined) {
                         userAnswer = currentValue;
                      }

                      if (b.status === "unanswered" && (userAnswer || "").trim() !== "") {
                        const isCorrect = userAnswer.trim().toLowerCase() === b.answer.trim().toLowerCase();
                        changed = true;
                        return { ...b, userAnswer, status: isCorrect ? "correct" : "wrong" };
                      }
                      return b;
                    });

                    if (changed) {
                       const overallStatus = newBlanks.every((b: { status: string }) => b.status === "correct") ? "correct" : "wrong";
                       updatedAttrs = { ...attrs, blanks: newBlanks, status: overallStatus };
                    }
                  } else {
                    const userAnswer = pos === currentPos && currentValue !== undefined ? currentValue : attrs.userAnswer;
                    if (attrs.status === "unanswered" && (userAnswer || "").trim() !== "") {
                      const isCorrect = userAnswer.trim().toLowerCase() === (attrs.answer || "").toLowerCase();
                      updatedAttrs = {
                        ...attrs,
                        userAnswer: userAnswer.trim(),
                        status: isCorrect ? "correct" : "wrong",
                      };
                      changed = true;
                    }
                  }

                  if (changed) {
                    tr.setNodeMarkup(pos, undefined, updatedAttrs);
                  }
                }
              });
            }
            return true;
          },

      insertFillBlank:
        (options: { question: string; answer: string; explanation: string; textParts?: string[]; blanks?: unknown[] }): Command =>
          ({ commands }) => {
            return commands.insertContent({
              type: "fillBlank",
              attrs: {
                ...options,
                status: "unanswered",
                userAnswer: "",
              },
            });
          },
    };
  },
});
