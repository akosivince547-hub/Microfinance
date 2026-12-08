import { z } from "zod";

export const areaParamsSchema = z.object({
  params: z.object({
    area_id: z.string().uuid("Area id must be a valid UUID"),
  }),
});
