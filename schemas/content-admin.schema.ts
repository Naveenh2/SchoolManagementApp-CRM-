import { z } from "zod";

export const createContentAdminFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
});

export type CreateContentAdminFormValues = z.infer<typeof createContentAdminFormSchema>;
