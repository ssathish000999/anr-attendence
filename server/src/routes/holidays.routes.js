import { Router } from "express";
import { z } from "zod";
import {
  createHolidays,
  deleteHoliday,
  listHolidays,
  updateHoliday,
} from "../controllers/holidays.controller.js";
import { requireAuth } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";

const router = Router();
router.use(requireAuth);

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const createHolidaySchema = z.object({
  startDate: z.string().regex(dateRegex, "startDate must be YYYY-MM-DD"),
  endDate: z
    .string()
    .regex(dateRegex, "endDate must be YYYY-MM-DD")
    .optional()
    .nullable(),
  reason: z.string().trim().min(1, "Reason is required").max(120),
  confirmOverwrite: z.boolean().optional().default(false),
});

const updateHolidaySchema = z.object({
  date: z.string().regex(dateRegex, "date must be YYYY-MM-DD").optional(),
  reason: z.string().trim().min(1, "Reason is required").max(120).optional(),
});

router.get("/", listHolidays);
router.post("/", validate(createHolidaySchema), createHolidays);
router.patch("/:id", validate(updateHolidaySchema), updateHoliday);
router.delete("/:id", deleteHoliday);

export default router;
