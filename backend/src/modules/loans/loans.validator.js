import { z } from "zod";

export const borrowerParamsSchema = z.object({
  params: z.object({
    borrower_id: z.string().uuid("Borrower id must be a valid UUID"),
  }),
});

export const listLoansSchema = z.object({
  params: z.object({
    borrower_id: z.string().uuid("Borrower id must be a valid UUID"),
  }),
});

export const createLoanSchema = z.object({
  params: z.object({
    borrower_id: z.string().uuid("Borrower id must be a valid UUID"),
  }),
  body: z
    .object({
      principal: z.number().positive("Principal must be positive"),
      term_days: z.number().int().min(1, "Term must be at least 1 day"),
      loan_type: z.enum(["new", "imported"]).default("new"),
      start_date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Start date must be YYYY-MM-DD")
        .optional()
        .default(() => {
          const tomorrow = new Date();
          tomorrow.setDate(tomorrow.getDate() + 1);
          return tomorrow.toISOString().split("T")[0];
        }),
    })
    .strict(),
});

export const reloanSchema = z.object({
  params: z.object({
    borrower_id: z.string().uuid("Borrower id must be a valid UUID"),
  }),
  body: z
    .object({
      principal: z.number().positive("Principal must be positive"),
      term_days: z.number().int().min(1, "Term must be at least 1 day"),
      loan_type: z.enum(["reloan"]).default("reloan"),
      start_date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Start date must be YYYY-MM-DD")
        .optional()
        .default(() => {
          const tomorrow = new Date();
          tomorrow.setDate(tomorrow.getDate() + 1);
          return tomorrow.toISOString().split("T")[0];
        }),
    })
    .strict(),
});

export const reactivateSchema = z.object({
  params: z.object({
    borrower_id: z.string().uuid("Borrower id must be a valid UUID"),
  }),
  body: z
    .object({
      principal: z.number().positive("Principal must be positive"),
      term_days: z.number().int().min(1, "Term must be at least 1 day"),
      loan_type: z.enum(["reactivation"]).default("reactivation"),
      start_date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Start date must be YYYY-MM-DD")
        .optional(),
      slot_id: z
        .string()
        .uuid("Slot id must be a valid UUID")
        .nullable()
        .optional(),
    })
    .strict(),
});
