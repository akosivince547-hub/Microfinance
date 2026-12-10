import { z } from "zod";

export const areaParamsSchema = z.object({
  params: z.object({
    area_id: z.string().uuid("Area id must be a valid UUID"),
  }),
});

export const getDraftsSchema = z.object({
  params: z.object({
    area_id: z.string().uuid("Area id must be a valid UUID"),
  }),
  query: z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  }),
});

export const saveDraftSchema = z.object({
  params: z.object({
    area_id: z.string().uuid("Area id must be a valid UUID"),
  }),
  body: z
    .object({
      borrower_id: z.string().uuid("Borrower id must be a valid UUID"),
      amount: z.number().positive("Amount must be positive"),
      collection_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
    })
    .strict(),
});

export const verifyAreaSchema = z.object({
  params: z.object({
    area_id: z.string().uuid("Area id must be a valid UUID"),
  }),
  body: z
    .object({
      collection_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
      counted_cash: z.number().nonnegative("Counted cash must be non-negative"),
    })
    .strict(),
});