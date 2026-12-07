import { uuid, z } from "zod";

export const createAreaSchema = z.object({
  body: z
    .object({
      area_number: z
        .number()
        .int("Area number must be a whole number")
        .positive("Area number must be greater than zero")
        .max(99999, "Area number is too large")
        .optional(),

      collector_id: z
        .string()
        .uuid("Collector id must be a valid UUID")
        .nullable()
        .optional(),
    })
    .strict(),
});

export const assignCollectorSchema = z.object({
  params: z.object({
    area_id: z.string().uuid("Area id must be valid UUID"),
  }),
  body: z
    .object({
      collector_id: z
        .string()
        .uuid("Collector id must be a valid UUID")
        .nullable(),
    })
    .strict(),
});
