import { Mark } from "@tiptap/core";

/**
 * Comment mark: renders commented text with background + underline.
 * Used for text ranges that have user comments attached.
 */
export const commentMarkExtension = Mark.create({
  name: "comment",

  addOptions() {
    return {
      HTMLAttributes: {
        class: "comment-mark",
      },
    };
  },

  parseHTML() {
    return [{ tag: 'mark[data-comment="true"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["mark", { "data-comment": "true", ...HTMLAttributes }, 0];
  },
});
