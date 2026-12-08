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

// GET /api/collectors - List all collectors (Manager & Secretary)
router.get("/", listCollectors);

// POST /api/collectors - Add new collector (Manager only)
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
export default router;
