import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Admin } from "../models/Admin.js";
import { Settings } from "../models/Settings.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/apiResponse.js";

function signToken(admin, rememberMe = false) {
  return jwt.sign(
    {
      sub: admin._id.toString(),
      email: admin.email,
      organizationId: admin.organizationId,
    },
    process.env.JWT_SECRET,
    { expiresIn: rememberMe ? "30d" : "1d" }
  );
}

function serializeAdmin(admin) {
  return {
    id: admin._id.toString(),
    email: admin.email,
    organizationId: admin.organizationId,
  };
}

export const getSetupStatus = asyncHandler(async (_req, res) => {
  const count = await Admin.countDocuments({
    email: { $exists: true, $ne: "" },
  });
  return sendSuccess(res, { needsSetup: count === 0 }, "Setup status fetched");
});

export const setupAdmin = asyncHandler(async (req, res) => {
  const existingCount = await Admin.countDocuments({
    email: { $exists: true, $ne: "" },
  });
  if (existingCount > 0) {
    throw new ApiError(403, "Admin account already exists");
  }

  // Remove any legacy admin docs without email
  await Admin.deleteMany({ $or: [{ email: { $exists: false } }, { email: "" }] });

  const { email, password } = req.body;
  const cleanEmail = email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await Admin.create({
    email: cleanEmail,
    passwordHash,
    organizationId: "default-org",
  });

  await Settings.findOneAndUpdate(
    { organizationId: "default-org" },
    { $setOnInsert: { continuousLeaveThreshold: 3, organizationId: "default-org" } },
    { upsert: true }
  );

  const token = signToken(admin, false);
  return sendSuccess(
    res,
    { token, admin: serializeAdmin(admin) },
    "Admin account created",
    201
  );
});

export const login = asyncHandler(async (req, res) => {
  const { email, password, rememberMe = false } = req.body;
  const cleanEmail = email.trim().toLowerCase();

  const admin = await Admin.findOne({ email: cleanEmail });
  if (!admin) {
    throw new ApiError(401, "Incorrect email or password");
  }

  const isMatch = await bcrypt.compare(password, admin.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, "Incorrect email or password");
  }

  const token = signToken(admin, Boolean(rememberMe));
  return sendSuccess(
    res,
    { token, admin: serializeAdmin(admin) },
    "Logged in successfully"
  );
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(
    res,
    { admin: serializeAdmin(req.admin) },
    "Admin profile fetched"
  );
});

export const updateEmail = asyncHandler(async (req, res) => {
  const cleanEmail = req.body.email.trim().toLowerCase();

  const duplicate = await Admin.findOne({
    _id: { $ne: req.admin._id },
    email: cleanEmail,
  });
  if (duplicate) {
    throw new ApiError(409, "Email is already in use");
  }

  const updated = await Admin.findByIdAndUpdate(
    req.admin._id,
    { email: cleanEmail },
    { new: true, runValidators: true }
  ).select("-passwordHash");

  if (!updated) {
    throw new ApiError(404, "Admin not found");
  }

  return sendSuccess(
    res,
    { admin: serializeAdmin(updated) },
    "Email updated"
  );
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const admin = await Admin.findById(req.admin._id);
  if (!admin) {
    throw new ApiError(404, "Admin not found");
  }

  const isMatch = await bcrypt.compare(currentPassword, admin.passwordHash);
  if (!isMatch) {
    throw new ApiError(400, "Current password is incorrect");
  }

  admin.passwordHash = await bcrypt.hash(newPassword, 12);
  await admin.save();

  return sendSuccess(res, null, "Password updated successfully");
});
