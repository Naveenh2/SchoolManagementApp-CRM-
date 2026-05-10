import { Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { MindMapCanvas } from "./MindMapCanvas";

export const MindMapNode = Node.create({
  name: "mindmap",

  group: "block",

  atom: true,

  addAttributes() {
    return {
      nodes: {
        default: [
          {
            id: "root",
            type: "student",
            data: { label: "Main Topic", isRoot: true },
            position: { x: 250, y: 180 },
          },
        ],
      },
      edges: {
        default: [],
      },
      width: {
        default: "100%",
      },
      height: {
        default: "450px",
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="mindmap"]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-type": "mindmap" })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MindMapCanvas);
  },
});

