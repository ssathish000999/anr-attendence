import { Router } from "express";
import { z } from "zod";
import { getSettings, updateSettings } from "../controllers/settings.controller.js";
import { requireAuth } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";

const router = Router();
router.use(requireAuth);

const settingsSchema = z.object({
  continuousLeaveThreshold: z.number().int().min(1).max(30).optional(),
  sundayHolidayEnabled: z.boolean().optional(),
});

router.get("/", getSettings);
router.put("/", validate(settingsSchema), updateSettings);

export default router;
