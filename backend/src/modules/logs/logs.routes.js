import { Router } from "express";
import { authenticate, authorize } from "../auth/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { listLogsSchema, logParamsSchema } from "./logs.validator.js";
import { listLogs, getLog } from "./logs.controller.js";

const router = Router();

router.use(authenticate);
router.use(authorize("manager"));

router.get("/", validate(listLogsSchema), listLogs);
router.get("/:log_id", validate(logParamsSchema), getLog);

export default router;