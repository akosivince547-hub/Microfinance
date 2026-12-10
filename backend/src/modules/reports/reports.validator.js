import { z } from "zod";

export const areaParamsSchema = z.object({
  params: z.object({
    area_id: z.string().uuid("Area id must be a valid UUID"),
  }),
});

export const dateRangeSchema = z.object({
  query: z.object({
    date_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD").optional(),
    date_to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD").optional(),
  }).strict(),
});

export const dailySummarySchema = z.object({
  params: z.object({
    area_id: z.string().uuid("Area id must be a valid UUID").optional(),
  }),
  query: z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD").optional(),
  }).strict(),
});

export const areaReportSchema = z.object({
  params: z.object({
    area_id: z.string().uuid("Area id must be a valid UUID"),
  }),
  query: z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD").optional(),
  }).strict(),
});

export const monthlyReportSchema = z.object({
  params: z.object({
    area_id: z.string().uuid("Area id must be a valid UUID").optional(),
  }),
  query: z.object({
    year: z.coerce.number().int().min(2020).max(2030).optional(),
    month: z.coerce.number().int().min(1).max(12).optional(),
  }).strict(),
});

export const collectorFormSchema = z.object({
  params: z.object({
    area_id: z.string().uuid("Area id must be a valid UUID"),
  }),
  query: z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD").optional(),
  }).strict(),
});