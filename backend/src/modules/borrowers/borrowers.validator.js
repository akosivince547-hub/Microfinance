import { uuid, z } from "zod";

export const areaParamsSchema = z.object({
  params: z.object({
    area_id: z.string().uuid("Area id must be a valid UUID"),
  }),
});

export const createBorrowerSchema = z.object({
  params: z.object({
    area_id: z.string().uuid("Area id must be a valid UUID"),
  }),
  body: z
    .object({
      full_name: z
        .string()
        .min(1, "Full name is required")
        .max(50, "Full name is too long")
        .trim(),
      slot_id: z
        .string()
        .uuid("Slot id must be a valid UUID")
        .nullable()
        .optional(),
    })
    .strict(),
});

export const setInactiveSchema = z.object({
  params: z.object({
    borrower_id: z.string().uuid("Borrower id must be a valid UUID"),
  }),
});

export const editNameSchema = z.object({
  params: z.object({
    borrower_id: z.string().uuid("Borrower id must be a valid UUID"),
  }),
  body: z
    .object({
      full_name: z
        .string()
        .min(1, "Full name is required")
        .max(50, "Full name is too long")
        .trim(),
    })
    .strict(),
});
