import { Attendance } from "../models/Attendance.js";
import { CompanyLeave } from "../models/CompanyLeave.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/apiResponse.js";

function expandDateRange(fromDate, toDate = fromDate) {
  const start = new Date(`${fromDate}T00:00:00Z`);
  const end = new Date(`${toDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start.toISOString().slice(0, 10) !== fromDate || end.toISOString().slice(0, 10) !== toDate) {
    throw new ApiError(400, "Invalid date");
  }
  if (end < start) throw new ApiError(400, "To date must be on or after from date");
  const dates = [];
  for (const cursor = new Date(start); cursor <= end; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
    dates.push(cursor.toISOString().slice(0, 10));
  }
  if (dates.length > 60) throw new ApiError(400, "Date range cannot exceed 60 days");
  return dates;
}

const mapLeave = (leave) => ({
  id: leave._id.toString(), date: leave.date, reason: leave.reason,
  createdBy: leave.createdBy?.toString(), createdAt: leave.createdAt,
});

export const getCompanyLeaves = asyncHandler(async (req, res) => {
  const { month } = req.query;
  const filter = { organizationId: req.admin.organizationId };
  if (month && /^\d{4}-\d{2}$/.test(month)) filter.date = { $regex: `^${month}-` };
  const leaves = await CompanyLeave.find(filter).sort({ date: 1 }).lean();
  return sendSuccess(res, { leaves: leaves.map(mapLeave) }, "Company leaves fetched");
});

export const declareLeave = asyncHandler(async (req, res) => {
  const { fromDate, toDate, reason, confirmAttendance = false } = req.body;
  const organizationId = req.admin.organizationId;
  const dates = expandDateRange(fromDate, toDate || fromDate);
  const existing = await CompanyLeave.find({ organizationId, date: { $in: dates } }).select("date").lean();
  const existingDates = new Set(existing.map((item) => item.date));
  const newDates = dates.filter((date) => !existingDates.has(date));

  if (newDates.length && !confirmAttendance) {
    const datesWithAttendance = await Attendance.distinct("date", { organizationId, date: { $in: newDates } });
    if (datesWithAttendance.length) {
      return res.status(409).json({ success: false, data: { hasAttendance: true, datesWithAttendance: datesWithAttendance.sort() }, message: "Attendance already exists on selected dates" });
    }
  }

  if (newDates.length) {
    await CompanyLeave.bulkWrite(newDates.map((date) => ({
      updateOne: {
        filter: { organizationId, date },
        update: { $setOnInsert: { organizationId, date, reason: reason.trim(), createdBy: req.admin._id } },
        upsert: true,
      },
    })), { ordered: false });
  }
  const leaves = await CompanyLeave.find({ organizationId, date: { $in: dates } }).sort({ date: 1 }).lean();
  return sendSuccess(res, { leaves: leaves.map(mapLeave), createdCount: newDates.length }, "Company leave declared", 201);
});

export const cancelLeave = asyncHandler(async (req, res) => {
  const deleted = await CompanyLeave.findOneAndDelete({ _id: req.params.id, organizationId: req.admin.organizationId }).lean();
  if (!deleted) throw new ApiError(404, "Company leave not found");
  return sendSuccess(res, { id: req.params.id }, "Company leave cancelled");
});
