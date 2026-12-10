import { z } from "zod";

export const areaParamsSchema = z.object({
  params: z.object({
    area_id: z.string().uuid("Area id must be a valid UUID"),
  }),
});

export const borrowerParamsSchema = z.object({
  params: z.object({
    borrower_id: z.string().uuid("Borrower id must be a valid UUID"),
  }),
});

export const verificationParamsSchema = z.object({
  params: z.object({
    verification_id: z.string().uuid("Verification id must be a valid UUID"),
  }),
});

export const listPaymentsSchema = z.object({
  query: z
    .object({
      borrower_id: z.string().uuid("Borrower id must be a valid UUID").optional(),
      area_id: z.string().uuid("Area id must be a valid UUID").optional(),
      verification_id: z.string().uuid("Verification id must be a valid UUID").optional(),
      date_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD").optional(),
      date_to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD").optional(),
      limit: z.coerce.number().int().min(1).max(1000).default(100).optional(),
      offset: z.coerce.number().int().min(0).default(0).optional(),
    })
    .strict(),
});

export const listBorrowerPaymentsSchema = z.object({
  params: z.object({
    borrower_id: z.string().uuid("Borrower id must be a valid UUID"),
  }),
  query: z
    .object({
      date_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD").optional(),
      date_to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD").optional(),
      limit: z.coerce.number().int().min(1).max(1000).default(100).optional(),
      offset: z.coerce.number().int().min(0).default(0).optional(),
    })
    .strict(),
});

export const listAreaPaymentsSchema = z.object({
  params: z.object({
    area_id: z.string().uuid("Area id must be a valid UUID"),
  }),
  query: z
    .object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD").optional(),
      limit: z.coerce.number().int().min(1).max(1000).default(100).optional(),
      offset: z.coerce.number().int().min(0).default(0).optional(),
    })
    .strict(),
});

export const listVerificationPaymentsSchema = z.object({
  params: z.object({
    verification_id: z.string().uuid("Verification id must be a valid UUID"),
  }),
});