import { z } from "zod";
import type { JSONContent } from "@tiptap/core";

const CONTENT_NODE_TYPES = new Set([
  "image",
  "inlineMath",
  "mathInline",
]);

function hasContent(node: JSONContent): boolean {
  if (!node) return false;

  if (node.type === "text") {
    return typeof node.text === "string" && node.text.trim().length > 0;
  }

  if (typeof node.type === "string" && CONTENT_NODE_TYPES.has(node.type)) return true;

  if (node.type === "codeBlock" && Array.isArray(node.content)) {
    const raw = node.content.map((n: JSONContent) => (n as { text?: string }).text ?? "").join("") ?? "";
    return raw.length > 0;
  }

  if (Array.isArray(node.content)) {
    return node.content.some((n) => hasContent(n as JSONContent));
  }

  return false;
}

export function isDocEmpty(doc: JSONContent): boolean {
  if (!doc) return true;
  return !hasContent(doc);
}

const nonEmptyRichDocSchema = z
  .record(z.string(), z.unknown())
  .refine((doc) => !isDocEmpty(doc as JSONContent), {
    message: "This field cannot be blank",
  });

const optionalRichDocSchema = z.record(z.string(), z.unknown()).nullable();

const builderOptionSchema = z.object({
  content: nonEmptyRichDocSchema,
  isCorrect: z.boolean(),
});

export const createQuestionSchema = z.object({
  topicId: z.number().positive("Topic ID must be a positive number"),
  type: z.enum(["MCQ", "MSQ", "TRUE_FALSE"]),
  content: nonEmptyRichDocSchema,
  explanation: optionalRichDocSchema,
  options: z.array(builderOptionSchema).min(2, "At least 2 options required"),
});

export const updateQuestionSchema = z.object({
  id: z.string().min(1, "Question ID is required"),
  content: nonEmptyRichDocSchema,
  explanation: optionalRichDocSchema,
  options: z.array(builderOptionSchema).min(2, "At least 2 options required"),
});

export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>;
