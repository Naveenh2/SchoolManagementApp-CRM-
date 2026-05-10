import { z } from "zod";

/** Fields submitted by the new-school form (FormData keys). */
export const createSchoolFormSchema = z.object({
  keyword: z.preprocess(
    (v) => (typeof v === "string" ? v : ""),
    z
      .string()
      .trim()
      .min(3, "Keyword must be at least 3 characters")
      .max(100, "Keyword is too long")
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Use lowercase letters, numbers, and single hyphens (e.g. blossom-high)",
      ),
  ),
  name: z.preprocess(
    (v) => (typeof v === "string" ? v : ""),
    z.string().min(1, "School name is required").trim().max(200),
  ),
  custom_domain: z.preprocess(
    (v) => (typeof v === "string" ? v.trim() || null : null),
    z.union([
      z.null(),
      z
        .string()
        .max(253)
        .regex(
          /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/,
          "Enter a valid hostname (e.g. blossom.prepdha.com)",
        ),
    ]),
  ),
  is_active: z
    .preprocess((v) => v === "true", z.boolean().optional())
    .transform((v) => v ?? false),
  image_upload_cleared: z
    .preprocess((v) => v === "true", z.boolean().optional())
    .transform((v) => v ?? false),
});

export type CreateSchoolFormValues = z.infer<typeof createSchoolFormSchema>;

export const updateSchoolFormSchema = z.object({
  name: z
    .preprocess((v) => (typeof v === "string" ? v : ""), z.string().min(1, "School name is required").trim()),
  keyword: z
    .preprocess((v) => (typeof v === "string" ? v : ""), z.string().min(1, "Keyword is required").trim()),
  custom_domain: z
    .preprocess(
      (v) => (typeof v === "string" ? v.trim() || null : null),
      z.string().nullable(),
    ),
  is_active: z
    .preprocess((v) => v === "true", z.boolean().optional())
    .transform((v) => v ?? false),
  image_upload_cleared: z
    .preprocess((v) => v === "true", z.boolean().optional())
    .transform((v) => v ?? false),
});

export type UpdateSchoolFormValues = z.infer<typeof updateSchoolFormSchema>;

export const deleteSchoolFormSchema = z.object({
  id: z.string().min(1, "ID is required").transform((v) => Number(v)),
});

export type DeleteSchoolFormValues = z.infer<typeof deleteSchoolFormSchema>;
