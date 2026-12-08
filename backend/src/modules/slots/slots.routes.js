import { Router } from "express";
import { authenticate } from "../auth/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { areaParamsSchema } from "./slots.validator.js";
import { listFreeSlots, listSlots, getNextSlot } from "./slots.controller.js";
const router = Router({ mergeParams: true });

router.use(authenticate);

router.get("/", validate(areaParamsSchema), listSlots);
router.get("/free", validate(areaParamsSchema), listFreeSlots);
router.get("/next", validate(areaParamsSchema), getNextSlot);

export default router;
