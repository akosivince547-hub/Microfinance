import { Router } from "express";
import { authenticate, authorize } from "../auth/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import {
  areaParamsSchema,
  createBorrowerSchema,
  editNameSchema,
  setInactiveSchema,
} from "./borrowers.validator.js";
import {
  listBorrowers,
  addBorrowerCtrl,
  setBorrowerInactiveCtrl,
  updateBorrowerNameCtrl,
} from "./borrowers.controller.js";

const router = Router({ mergeParams: true });

router.use(authenticate);

router.get("/", validate(areaParamsSchema), listBorrowers);

router.post(
  "/",
  authorize("manager", "secretary"),
  validate(createBorrowerSchema),
  addBorrowerCtrl,
);

router.patch(
  "/:borrower_id/inactive",
  authorize("manager", "secretary"),
  validate(setInactiveSchema),
  setBorrowerInactiveCtrl,
);

router.patch(
  "/:borrower_id/name",
  authorize("manager", "secretary"),
  validate(editNameSchema),
  updateBorrowerNameCtrl,
);

export default router;
