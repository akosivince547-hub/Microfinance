import { Router } from "express";
import { authenticate, authorize } from "../auth/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { createAreaSchema, assignCollectorSchema } from "./areas.validator.js";
import { listAreas, createArea, assignCollector } from "./areas.controller.js";

const router = Router();

router.get("/", authenticate, listAreas);
router.post(
  "/",
  authenticate,
  authorize("manager"),
  validate(createAreaSchema),
  createArea,
);

router.patch(
  "/:area_id/collector",
  authenticate,
  authorize("manager"),
  validate(assignCollectorSchema),
  assignCollector,
);

export default router;
