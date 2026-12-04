import { Router } from "express";
import { validate } from "../../middleware/validate.middleware.js";
import { loginSchema } from "./auth.validator.js";
import { login } from "./auth.controller.js";

const router = Router();

router.post("/login", validate(loginSchema), login);

// router.post("/login", validate(loginSchema), (req, res) => {
//   return res.status(200).json({
//     success: true,
//     message: "Login request validation successful",
//   });
// });

export default router;
