import { Router } from "express";
import { z } from "zod";
import {
  bulkUpsertAttendance,
  getAttendanceByDate,
  getEmployeeAttendance,
} from "../controllers/attendance.controller.js";
import { requireAuth } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";

const router = Router();

const bulkSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  records: z.array(
    z.object({
      employeeId: z.string().min(1, "employeeId is required"),
      status: z.enum(["present", "absent", "half", "leave"]).nullable(),
      halfDayType: z.enum(["first", "second"]).nullable().optional().default(null),
      note: z.string().trim().max(200).optional().default(""),
    })
  ),
});

router.use(requireAuth);

router.get("/", getAttendanceByDate);
router.post("/bulk", validate(bulkSchema), bulkUpsertAttendance);
router.get("/employee/:id", getEmployeeAttendance);

export default router;
