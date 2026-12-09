import { Attendance } from "../models/Attendance.js";
import { AuditLog } from "../models/AuditLog.js";
import { CompanyLeave } from "../models/CompanyLeave.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/apiResponse.js";

function mapAttendance(doc) {
  return {
    id: doc._id.toString(),
    employeeId: doc.employeeId.toString(),
    date: doc.date,
    status: doc.status,
    halfDayType: doc.halfDayType,
    note: doc.note || "",
    updatedAt: doc.updatedAt,
  };
}

export const getAttendanceByDate = asyncHandler(async (req, res) => {
  const { date } = req.query;
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new ApiError(400, "Valid date query (YYYY-MM-DD) is required");
  }

  const docs = await Attendance.find({
    organizationId: req.admin.organizationId,
    date,
  });

  return sendSuccess(
    res,
    { date, records: docs.map(mapAttendance) },
    "Attendance records fetched"
  );
});

export const bulkUpsertAttendance = asyncHandler(async (req, res) => {
  const { date, records } = req.body;
  const organizationId = req.admin.organizationId;
  const adminId = req.admin._id;

  if (records.length === 0) {
    return sendSuccess(res, { date, updatedCount: 0 }, "No records to save");
  }

  const companyLeave = await CompanyLeave.findOne({ organizationId, date }).select("_id").lean();
  if (companyLeave) throw new ApiError(409, "Attendance cannot be changed on a company leave day");

  const employeeIds = records.map((r) => r.employeeId);
  const existingDocs = await Attendance.find({
    organizationId,
    date,
    employeeId: { $in: employeeIds },
  });

  const existingByEmp = new Map(
    existingDocs.map((doc) => [doc.employeeId.toString(), doc])
  );

  const bulkOps = [];
  const auditEntries = [];

  for (const item of records) {
    const prev = existingByEmp.get(item.employeeId);
    const cleanNote = (item.note || "").trim();

    if (item.status === null) {
      if (prev) {
        bulkOps.push({
          deleteOne: {
            filter: { employeeId: prev.employeeId, date, organizationId },
          },
        });
        auditEntries.push({
          action: "ATTENDANCE_CLEARED",
          employeeId: prev.employeeId,
          date,
          before: {
            status: prev.status,
            halfDayType: prev.halfDayType,
            note: prev.note,
          },
          after: null,
          performedBy: adminId,
          organizationId,
        });
      }
      continue;
    }

    const halfDayType = item.status === "half" ? item.halfDayType : null;
    if (item.status === "half" && !["first", "second"].includes(halfDayType)) {
      throw new ApiError(
        400,
        "halfDayType ('first' or 'second') is required when status is 'half'"
      );
    }

    bulkOps.push({
      updateOne: {
        filter: { employeeId: item.employeeId, date },
        update: {
          $set: {
            status: item.status,
            halfDayType,
            note: cleanNote,
            markedBy: adminId,
            organizationId,
          },
        },
        upsert: true,
      },
    });

    if (
      prev &&
      (prev.status !== item.status ||
        prev.halfDayType !== halfDayType ||
        (prev.note || "") !== cleanNote)
    ) {
      auditEntries.push({
        action: "ATTENDANCE_UPDATED",
        employeeId: prev.employeeId,
        date,
        before: {
          status: prev.status,
          halfDayType: prev.halfDayType,
          note: prev.note,
        },
        after: {
          status: item.status,
          halfDayType,
          note: cleanNote,
        },
        performedBy: adminId,
        organizationId,
      });
    }
  }

  if (bulkOps.length > 0) {
    await Attendance.bulkWrite(bulkOps);
  }
  if (auditEntries.length > 0) {
    await AuditLog.insertMany(auditEntries);
  }

  return sendSuccess(
    res,
    { date, updatedCount: bulkOps.length, auditCount: auditEntries.length },
    "Attendance saved"
  );
});

export const getEmployeeAttendance = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { month } = req.query;

  const filter = {
    organizationId: req.admin.organizationId,
    employeeId: id,
  };

  if (month) {
    if (!/^\d{4}-\d{2}$/.test(month)) {
      throw new ApiError(400, "month query must be YYYY-MM");
    }
    filter.date = { $regex: `^${month}` };
  }

  const docs = await Attendance.find(filter).sort({ date: -1 });
  return sendSuccess(
    res,
    { records: docs.map(mapAttendance) },
    "Employee attendance history fetched"
  );
});
