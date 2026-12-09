import { Employee } from "../models/Employee.js";
import { Attendance } from "../models/Attendance.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { extractTenDigitPhone, formatPhoneDisplay, normalizePhoneForStorage } from "../utils/phone.js";

function mapEmployee(doc) {
  return {
    id: doc._id.toString(),
    loomNumber: doc.loomNumber || "",
    name: doc.name,
    phone: doc.phone || null,
    address: doc.address,
    isActive: doc.isActive,
    organizationId: doc.organizationId,
    createdAt: doc.createdAt,
  };
}

export const listEmployees = asyncHandler(async (req, res) => {
  const { search = "", isActive } = req.query;
  const filter = { organizationId: req.admin.organizationId };

  if (isActive === "true") filter.isActive = true;
  else if (isActive === "false") filter.isActive = false;

  if (search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    const phoneDigits = search.replace(/\D/g, "");
    const phonePattern = phoneDigits.length >= 3
      ? new RegExp(phoneDigits.split("").join("[\\s\\-()]*"), "i")
      : regex;
    filter.$or = [{ name: regex }, { phone: regex }, { phone: phonePattern }, { loomNumber: regex }];
  }

  const docs = await Employee.find(filter).sort({ createdAt: -1 });
  return sendSuccess(
    res,
    { employees: docs.map(mapEmployee) },
    "Employees fetched"
  );
});

export const createEmployee = asyncHandler(async (req, res) => {
  const { loomNumber = "", name, phone, address = "" } = req.body;
  const cleanLoom = loomNumber.trim().toUpperCase();
  const normalizedPhone = normalizePhoneForStorage(phone);

  if (cleanLoom) {
    const dupLoom = await Employee.findOne({
      organizationId: req.admin.organizationId,
      loomNumber: cleanLoom,
    });
    if (dupLoom) {
      throw new ApiError(
        409,
        `Thari ${cleanLoom} already belongs to ${dupLoom.name}`
      );
    }
  }

  if (normalizedPhone) {
    const digits = extractTenDigitPhone(normalizedPhone);
    const existing = await Employee.findOne({
      organizationId: req.admin.organizationId,
      phone: { $in: [normalizedPhone, formatPhoneDisplay(digits)] },
    });
    if (existing) {
      throw new ApiError(409, `This phone number already belongs to ${existing.name}`);
    }
  }

  const docData = {
    name: name.trim(),
    phone: normalizedPhone,
    address: address.trim(),
    isActive: true,
    organizationId: req.admin.organizationId,
  };
  if (cleanLoom) docData.loomNumber = cleanLoom;

  const employee = await Employee.create(docData);

  return sendSuccess(
    res,
    { employee: mapEmployee(employee) },
    "Employee created",
    201
  );
});

export const updateEmployee = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { loomNumber = "", name, phone, address = "" } = req.body;
  const cleanLoom = loomNumber.trim().toUpperCase();
  const normalizedPhone = phone === undefined ? undefined : normalizePhoneForStorage(phone);

  if (cleanLoom) {
    const dupLoom = await Employee.findOne({
      _id: { $ne: id },
      organizationId: req.admin.organizationId,
      loomNumber: cleanLoom,
    });
    if (dupLoom) {
      throw new ApiError(
        409,
        `Thari ${cleanLoom} already belongs to ${dupLoom.name}`
      );
    }
  }

  if (normalizedPhone) {
    const digits = extractTenDigitPhone(normalizedPhone);
    const duplicate = await Employee.findOne({
      _id: { $ne: id },
      organizationId: req.admin.organizationId,
      phone: { $in: [normalizedPhone, formatPhoneDisplay(digits)] },
    });
    if (duplicate) {
      throw new ApiError(409, `This phone number already belongs to ${duplicate.name}`);
    }
  }

  const setFields = { name: name.trim(), address: address.trim() };
  if (cleanLoom) setFields.loomNumber = cleanLoom;
  if (normalizedPhone !== undefined) setFields.phone = normalizedPhone;

  const updateOp = {
    $set: setFields,
    ...(!cleanLoom ? { $unset: { loomNumber: "" } } : {}),
  };

  const updated = await Employee.findOneAndUpdate(
    { _id: id, organizationId: req.admin.organizationId },
    updateOp,
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new ApiError(404, "Employee not found");
  }

  return sendSuccess(res, { employee: mapEmployee(updated) }, "Employee updated");
});

export const toggleEmployeeStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const employee = await Employee.findOne({
    _id: id,
    organizationId: req.admin.organizationId,
  });
  if (!employee) {
    throw new ApiError(404, "Employee not found");
  }

  employee.isActive =
    typeof req.body?.isActive === "boolean"
      ? req.body.isActive
      : !employee.isActive;
  await employee.save();

  return sendSuccess(
    res,
    { employee: mapEmployee(employee) },
    employee.isActive ? "Employee activated" : "Employee deactivated"
  );
});

export const deleteEmployee = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const deleted = await Employee.findOneAndDelete({
    _id: id,
    organizationId: req.admin.organizationId,
  });

  if (!deleted) {
    throw new ApiError(404, "Employee not found");
  }

  await Attendance.deleteMany({
    employeeId: deleted._id,
    organizationId: req.admin.organizationId,
  });

  return sendSuccess(res, null, "Employee and attendance history deleted");
});
