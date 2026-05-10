import Highlight from "@tiptap/extension-highlight";

/** Shared Highlight extension. Single source of truth for highlight styling across editors. */
export const highlightExtension = Highlight.configure({
  multicolor: true,
  HTMLAttributes: { class: "bg-warning/70 text-foreground" },
});
