import { Settings } from "../models/Settings.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const getSettings = asyncHandler(async (req, res) => {
  const organizationId = req.admin.organizationId;
  let settings = await Settings.findOne({ organizationId });
  if (!settings) {
    settings = await Settings.create({
      organizationId,
      continuousLeaveThreshold: 3,
    });
  }
  return sendSuccess(res, { settings }, "Settings fetched");
});

export const updateSettings = asyncHandler(async (req, res) => {
  const organizationId = req.admin.organizationId;
  const { continuousLeaveThreshold, sundayHolidayEnabled } = req.body;

  const update = {};
  if (continuousLeaveThreshold !== undefined) {
    update.continuousLeaveThreshold = continuousLeaveThreshold;
  }
  if (sundayHolidayEnabled !== undefined) {
    update.sundayHolidayEnabled = sundayHolidayEnabled;
  }

  const settings = await Settings.findOneAndUpdate(
    { organizationId },
    { $set: update },
    { new: true, upsert: true, runValidators: true }
  );

  return sendSuccess(res, { settings }, "Settings updated");
});
