import { z } from "zod";

export const loginSchema = z.object({
  schoolKeyword: z
    .string({ message: "School keyword is required" })
    .trim()
    .min(2, { message: "School keyword must be at least 2 characters" }),

  loginId: z
    .string()
    .trim()
    .min(1, { message: "Login ID is required" })
    .regex(/^[a-zA-Z0-9_-]+$/, {
      message: "Login ID contains invalid characters",
    }),
  password: z
    .string({ message: "Password is required" })
    .min(6, { message: "Password must be at least 6 characters" }),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
