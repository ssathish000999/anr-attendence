import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import {
  changePassword,
  getMe,
  getSetupStatus,
  login,
  setupAdmin,
  updateEmail,
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    data: null,
    message: "Too many login attempts. Please try again after 15 minutes.",
  },
});

const emailSchema = z.string().trim().email("Enter a valid email address");
const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(100);

const setupSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional().default(false),
});

const emailUpdateSchema = z.object({
  email: emailSchema,
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: passwordSchema,
});

router.get("/setup-status", getSetupStatus);
router.post("/setup", authLimiter, validate(setupSchema), setupAdmin);
router.post("/login", authLimiter, validate(loginSchema), login);
router.get("/me", requireAuth, getMe);
router.patch("/email", requireAuth, validate(emailUpdateSchema), updateEmail);
router.post(
  "/change-password",
  requireAuth,
  validate(changePasswordSchema),
  changePassword
);

export default router;
