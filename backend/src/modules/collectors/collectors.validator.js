import { z } from "zod";

export const createCollectorSchema = z.object({
  body: z
    .object({
      full_name: z
        .string()
        .min(1, "Full name is required")
        .max(100, "Full name is too long")
        .trim(),
    })
    .strict(),
});

export const removeCollectorSchema = z.object({
  params: z.object({
    collector_id: z.string().uuid("Collector id must be a valid UUID"),
  }),
});

export const assignAreaSchema = z.object({
  params: z.object({
    collector_id: z.string().uuid("Collector id must be a valid UUID"),
  }),
  body: z
    .object({
      // null = unassign the collector from their current area
      area_id: z
        .string()
        .uuid("Area id must be a valid UUID")
        .nullable(),
    })
    .strict(),
});
