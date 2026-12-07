import { Attendance } from "../models/Attendance.js";
import { Holiday } from "../models/Holiday.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/apiResponse.js";

function expandDateRange(startDate, endDate) {
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate || startDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new ApiError(400, "Invalid date format");
  }
  if (end < start) {
    throw new ApiError(400, "End date must be on or after start date");
  }
  const dates = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  if (dates.length > 60) {
    throw new ApiError(400, "Date range cannot exceed 60 days");
  }
  return dates;
}

export const listHolidays = asyncHandler(async (req, res) => {
  const organizationId = req.admin.organizationId;
  const { month } = req.query;
  const filter = { organizationId };
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    filter.date = { $regex: `^${month}-` };
  }
  const holidays = await Holiday.find(filter).sort({ date: 1 }).lean();
  return sendSuccess(
    res,
    {
      holidays: holidays.map((h) => ({
        id: h._id.toString(),
        date: h.date,
        reason: h.reason,
      })),
    },
    "Holidays fetched"
  );
});

export const createHolidays = asyncHandler(async (req, res) => {
  const organizationId = req.admin.organizationId;
  const { startDate, endDate, reason, confirmOverwrite = false } = req.body;
  const dates = expandDateRange(startDate, endDate);

  if (!confirmOverwrite) {
    const existingAttendance = await Attendance.find({
      organizationId,
      date: { $in: dates },
    })
      .distinct("date");
    if (existingAttendance.length > 0) {
      return res.status(409).json({
        success: false,
        data: { hasAttendance: true, datesWithAttendance: existingAttendance.sort() },
        message: `Attendance records already exist for: ${existingAttendance.sort().join(", ")}`,
      });
    }
  }

  const ops = dates.map((date) => ({
    updateOne: {
      filter: { organizationId, date },
      update: { $set: { reason: reason.trim(), organizationId, date } },
      upsert: true,
    },
  }));
  await Holiday.bulkWrite(ops);

  const saved = await Holiday.find({ organizationId, date: { $in: dates } })
    .sort({ date: 1 })
    .lean();

  return sendSuccess(
    res,
    {
      holidays: saved.map((h) => ({
        id: h._id.toString(),
        date: h.date,
        reason: h.reason,
      })),
    },
    dates.length > 1 ? "Holidays saved" : "Holiday saved",
    201
  );
});

export const updateHoliday = asyncHandler(async (req, res) => {
  const organizationId = req.admin.organizationId;
  const { id } = req.params;
  const { date, reason } = req.body;

  const update = {};
  if (date !== undefined) update.date = date;
  if (reason !== undefined) update.reason = reason.trim();

  const updated = await Holiday.findOneAndUpdate(
    { _id: id, organizationId },
    { $set: update },
    { new: true, runValidators: true }
  ).lean();

  if (!updated) {
    throw new ApiError(404, "Holiday not found");
  }

  return sendSuccess(
    res,
    {
      holiday: {
        id: updated._id.toString(),
        date: updated.date,
        reason: updated.reason,
      },
    },
    "Holiday updated"
  );
});

export const deleteHoliday = asyncHandler(async (req, res) => {
  const organizationId = req.admin.organizationId;
  const { id } = req.params;

  const deleted = await Holiday.findOneAndDelete({ _id: id, organizationId }).lean();
  if (!deleted) {
    throw new ApiError(404, "Holiday not found");
  }

  return sendSuccess(res, { id }, "Holiday deleted");
});
