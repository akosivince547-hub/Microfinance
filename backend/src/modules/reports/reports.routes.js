import { Router } from "express";
import { authenticate, authorize } from "../auth/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import {
  areaParamsSchema,
  dailySummarySchema,
  areaReportSchema,
  monthlyReportSchema,
  collectorFormSchema,
} from "./reports.validator.js";
import {
  getDailySummaryCtrl,
  getAreaReportCtrl,
  getMonthlyReportCtrl,
  getCollectorFormCtrl,
} from "./reports.controller.js";

const router = Router();

router.use(authenticate);

// GET /api/reports/daily-summary?date=...&area_id=... (Manager + Secretary)
router.get(
  "/daily-summary",
  validate(dailySummarySchema),
  getDailySummaryCtrl
);

// GET /api/reports/area-report/:area_id?date=... (Manager + Secretary)
router.get(
  "/area-report/:area_id",
  validate(areaReportSchema),
  getAreaReportCtrl
);

// GET /api/reports/monthly?year=...&month=...&area_id=... (Manager only)
router.get(
  "/monthly",
  authorize("manager"),
  validate(monthlyReportSchema),
  getMonthlyReportCtrl
);

// GET /api/reports/collector-form/:area_id?date=... (Secretary only - for printing)
router.get(
  "/collector-form/:area_id",
  authorize("secretary"),
  validate(collectorFormSchema),
  getCollectorFormCtrl
);

export default router;