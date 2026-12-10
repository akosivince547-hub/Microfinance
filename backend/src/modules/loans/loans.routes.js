import { Router } from "express";
import { authenticate, authorize } from "../auth/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import {
  borrowerParamsSchema,
  reloanSchema,
  reactivateSchema,
  listLoansSchema,
  createLoanSchema,
} from "./loans.validator.js";
import {
  listLoans,
  reloan,
  reactivate,
  createLoanCtrl,
} from "./loans.controller.js";

const router = Router();

router.use(authenticate);

router.get(
  "/:borrower_id/loans",
  validate(listLoansSchema),
  listLoans
);

router.post(
  "/:borrower_id/reloan",
  authorize("manager", "secretary"),
  validate(reloanSchema),
  reloan
);

router.post(
  "/:borrower_id/reactivate",
  authorize("manager", "secretary"),
  validate(reactivateSchema),
  reactivate
);

router.post(
  "/:borrower_id/loans",
  authorize("manager", "secretary"),
  validate(createLoanSchema),
  createLoanCtrl
);

export default router;