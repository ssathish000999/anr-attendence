import { Router } from "express";
import { getMonthlyReport } from "../controllers/reports.controller.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/monthly", getMonthlyReport);

export default router;
