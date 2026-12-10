import { z } from "zod";

export const logParamsSchema = z.object({
  params: z.object({
    log_id: z.string().uuid("Log id must be a valid UUID"),
  }),
});

export const listLogsSchema = z.object({
  query: z
    .object({
      action: z
        .enum([
          "borrower_added",
          "borrower_replaced",
          "loan_reloaned",
          "borrower_reactivated",
          "status_updated",
          "collector_assigned",
          "collector_reassigned",
          "collector_removed",
        ])
        .optional(),
      date_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD").optional(),
      date_to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD").optional(),
      area_id: z.string().uuid("Area id must be a valid UUID").optional(),
      borrower_id: z.string().uuid("Borrower id must be a valid UUID").optional(),
      collector_id: z.string().uuid("Collector id must be a valid UUID").optional(),
      performed_by: z.string().uuid("Performed by must be a valid UUID").optional(),
      limit: z.coerce.number().int().min(1).max(1000).default(100).optional(),
      offset: z.coerce.number().int().min(0).default(0).optional(),
    })
    .strict(),
});