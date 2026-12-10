import { Router } from "express";
import { authenticate, authorize } from "../auth/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import {
  areaParamsSchema,
  getDraftsSchema,
  saveDraftSchema,
  verifyAreaSchema,
} from "./drafts.validator.js";
import {
  listDrafts,
  saveDraftCtrl,
  verifyAreaCtrl,
} from "./drafts.controller.js";

const router = Router({ mergeParams: true });

router.use(authenticate);

// GET /api/areas/:area_id/drafts?date=... — Manager & Secretary
router.get(
  "/drafts",
  validate(getDraftsSchema),
  listDrafts
);

// POST /api/areas/:area_id/drafts — Secretary only (upsert draft)
router.post(
  "/drafts",
  authorize("secretary"),
  validate(saveDraftSchema),
  saveDraftCtrl
);

// POST /api/areas/:area_id/verify — Secretary only (calls verify_area RPC)
router.post(
  "/verify",
  authorize("secretary"),
  validate(verifyAreaSchema),
  verifyAreaCtrl
);

export default router;