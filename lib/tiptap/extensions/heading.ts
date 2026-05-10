import Heading from "@tiptap/extension-heading";
import { mergeAttributes } from "@tiptap/core";

export const HEADING_CLASSES: Record<number, string> = {
  1: "scroll-mt-20 mt-8 mb-3 text-3xl font-bold tracking-tight first:mt-0",
  2: "scroll-mt-20 mt-6 mb-2 text-2xl font-semibold tracking-tight first:mt-0",
  3: "scroll-mt-20 mt-5 mb-2 text-xl font-semibold first:mt-0",
  4: "scroll-mt-20 mt-4 mb-1 text-lg font-semibold first:mt-0",
  5: "scroll-mt-20 mt-3 mb-1 text-base font-medium first:mt-0",
  6: "scroll-mt-20 mt-3 mb-1 text-sm font-medium text-muted-foreground first:mt-0",
};

export const CustomHeading = Heading.extend({
  renderHTML({ node, HTMLAttributes }) {
    const level = node.attrs.level as number;
    return [
      `h${level}`,
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        class: HEADING_CLASSES[level] ?? "",
      }),
      0,
    ];
  },
});
