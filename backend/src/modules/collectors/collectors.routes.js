import { Router } from "express";
import { authenticate, authorize } from "../auth/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import {
  assignAreaSchema,
  createCollectorSchema,
  removeCollectorSchema,
} from "./collectors.validator.js";
import {
  listCollectors,
  addCollector,
  markCollectorRemoved,
  assignCollectorArea,
} from "./collectors.controller.js";

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get("/", listCollectors);

router.post(
  "/",
  authorize("manager", "secretary"),
  validate(createCollectorSchema),
  addCollector,
);

// PATCH RPC swapping
router.patch(
  "/:collector_id/area",
  authorize("manager"),
  validate(assignAreaSchema),
  assignCollectorArea,
);

router.patch(
  "/:collector_id/remove",
  authorize("manager"),
  validate(removeCollectorSchema),
  markCollectorRemoved,
);

export default router;
