import { Router } from "express";
import { z } from "zod";
import {
  createEmployee,
  deleteEmployee,
  listEmployees,
  toggleEmployeeStatus,
  updateEmployee,
} from "../controllers/employees.controller.js";
import { requireAuth } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";

const router = Router();

const employeeBodySchema = z.object({
  loomNumber: z
    .string()
    .trim()
    .toUpperCase()
    .refine(
      (val) => val === "" || /^[A-Z0-9-]{1,6}$/.test(val),
      "Thari Number must be 1-6 characters (letters, numbers, hyphen)"
    )
    .optional()
    .default(""),
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(60, "Name must be 60 characters or fewer"),
  phone: z.string().trim().max(16, "Phone number is too long").nullable().optional(),
  address: z
    .string()
    .trim()
    .max(150, "Address must be 150 characters or fewer")
    .optional()
    .default(""),
});

const statusPatchSchema = z
  .object({
    isActive: z.boolean().optional(),
  })
  .optional()
  .default({});

router.use(requireAuth);

router.get("/", listEmployees);
router.post("/", validate(employeeBodySchema), createEmployee);
router.put("/:id", validate(employeeBodySchema), updateEmployee);
router.patch("/:id/status", validate(statusPatchSchema), toggleEmployeeStatus);
router.delete("/:id", deleteEmployee);

export default router;
