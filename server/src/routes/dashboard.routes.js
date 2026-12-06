import { Router } from "express";
import {
  getDashboardAlerts,
  getDashboardSummary,
  getDashboardTrend,
} from "../controllers/dashboard.controller.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/summary", getDashboardSummary);
router.get("/trend", getDashboardTrend);
router.get("/alerts", getDashboardAlerts);

export default router;
