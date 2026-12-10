import { Router } from "express";
import { authenticate, authorize } from "../auth/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import {
  listPaymentsSchema,
  listBorrowerPaymentsSchema,
  listAreaPaymentsSchema,
  listVerificationPaymentsSchema,
} from "./payments.validator.js";
import {
  listPayments,
  listBorrowerPayments,
  listAreaPayments,
  listVerificationPayments,
} from "./payments.controller.js";

const router = Router();

router.use(authenticate);

// GET /api/payments — flexible query (Manager + Secretary)
router.get(
  "/",
  validate(listPaymentsSchema),
  listPayments
);

// GET /api/borrowers/:borrower_id/payments — Manager + Secretary
router.get(
  "/borrowers/:borrower_id/payments",
  validate(listBorrowerPaymentsSchema),
  listBorrowerPayments
);

// GET /api/areas/:area_id/payments — Manager + Secretary
router.get(
  "/areas/:area_id/payments",
  validate(listAreaPaymentsSchema),
  listAreaPayments
);

// GET /api/verifications/:verification_id/payments — Manager + Secretary
router.get(
  "/verifications/:verification_id/payments",
  validate(listVerificationPaymentsSchema),
  listVerificationPayments
);

export default router;