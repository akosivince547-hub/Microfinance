import { Router } from "express";
import { validate } from "../../middleware/validate.middleware.js";
import { loginSchema } from "./auth.validator.js";
import { login, getCurrentUser } from "./auth.controller.js";
import { authenticate } from "./auth.middleware.js";

const router = Router();

router.post("/login", validate(loginSchema), login);

router.get("/me", authenticate, getCurrentUser);
export default router;
