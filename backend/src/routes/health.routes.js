import { Router } from "express";
import { checkHealth } from "../controller/health.Controller.js";
const router = Router();
// GET /api/health
router.get("/", checkHealth);

export default router;
