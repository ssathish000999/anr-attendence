import { Router } from "express";
import { z } from "zod";
import { cancelLeave, declareLeave, getCompanyLeaves } from "../controllers/companyLeaves.controller.js";
import { requireAuth } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";

const router = Router();
router.use(requireAuth);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD");
router.get("/", getCompanyLeaves);
router.post("/", validate(z.object({
  fromDate: date,
  toDate: date.optional().nullable(),
  reason: z.string().trim().min(1, "Reason is required").max(150),
  confirmAttendance: z.boolean().optional().default(false),
})), declareLeave);
router.delete("/:id", cancelLeave);
export default router;
