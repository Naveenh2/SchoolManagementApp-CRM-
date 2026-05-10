"use client";

import { Node, mergeAttributes, type Command } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import type { MatchTheFollowingData } from "@/features/match-the-following";
import { MatchTheFollowingNodeView } from "@/components/rich-text-editor/MatchTheFollowingNodeView";

declare module "@tiptap/core" {

  interface Commands<ReturnType> {
    matchTheFollowing: {
      insertMatchTheFollowing: (data: MatchTheFollowingData) => ReturnType;
    };
  }
}

type MatchAttrs = {
  data: MatchTheFollowingData | null;
};

export const MatchTheFollowingNode = Node.create({
  name: "matchTheFollowing",

  group: "block",
  atom: true,

  addAttributes() {
    return {
      data: {
        default: null as MatchTheFollowingData | null,
        parseHTML: (el: HTMLElement) => {
          const raw = el.getAttribute("data-json");
          if (!raw) return null;
          try {
            return JSON.parse(raw) as MatchTheFollowingData;
          } catch {
            return null;
          }
        },
        renderHTML: (attrs: MatchAttrs) => ({
          "data-json": attrs.data ? JSON.stringify(attrs.data) : "",
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "match-the-following-block" }];
  },

  renderHTML(props) {
    const htmlAttributes = props.HTMLAttributes;
    return ["match-the-following-block", mergeAttributes(htmlAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MatchTheFollowingNodeView);
  },

  addCommands() {
    return {
      insertMatchTheFollowing:
        (data: MatchTheFollowingData): Command =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: { data },
          }),
    };
  },
});
