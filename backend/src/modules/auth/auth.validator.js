import { z } from "zod";

export const loginSchema = z.object({
  body: z
    .object({
      email: z.string().trim().email("Please provide a valid email address"),

      password: z
        .string()
        .min(1, "Password is required")
        .max(128, "Password is too long"),
    })
    .strict(),
});
