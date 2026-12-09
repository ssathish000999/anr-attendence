import { Attendance } from "../models/Attendance.js";
import { Employee } from "../models/Employee.js";
import { CompanyLeave } from "../models/CompanyLeave.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const getMonthlyReport = asyncHandler(async (req, res) => {
  const organizationId = req.admin.organizationId;
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}`;
  const month = req.query.month || defaultMonth;

  if (!/^\d{4}-\d{2}$/.test(month)) {
    throw new ApiError(400, "month query must be YYYY-MM");
  }

  const [yearStr, monthStr] = month.split("-");
  const year = Number(yearStr);
  const monthNum = Number(monthStr);
  const totalDays = new Date(year, monthNum, 0).getDate();

  const [employees, leaves] = await Promise.all([
    Employee.find({ organizationId }).sort({ name: 1 }),
    CompanyLeave.find({ organizationId, date: { $regex: `^${month}-` } }).lean(),
  ]);

  const leaveDates = new Set(leaves.map((leave) => leave.date));
  const workingDays = Math.max(0, totalDays - leaveDates.size);
  const agg = await Attendance.aggregate([
    {
      $match: {
        organizationId,
        date: { $regex: `^${month}`, $nin: [...leaveDates] },
      },
    },
    {
      $group: {
        _id: { employeeId: "$employeeId", status: "$status" },
        count: { $sum: 1 },
      },
    },
  ]);

  const countsByEmp = new Map();
  agg.forEach((row) => {
    const eid = row._id.employeeId.toString();
    if (!countsByEmp.has(eid)) {
      countsByEmp.set(eid, { present: 0, half: 0, absent: 0 });
    }
    const entry = countsByEmp.get(eid);
    if (row._id.status in entry) {
      entry[row._id.status] = row.count;
    }
  });

  const rows = employees.map((emp) => {
    const c = countsByEmp.get(emp._id.toString()) || {
      present: 0,
      half: 0,
      absent: 0,
    };
    const presentDays = c.present + c.half * 0.5;
    const absentDays = c.absent + c.half * 0.5;
    const markedDays = c.present + c.half + c.absent;
    const attendancePct =
      workingDays > 0 ? Math.round((presentDays / workingDays) * 100) : 0;

    return {
      employeeId: emp._id.toString(),
      loomNumber: emp.loomNumber || "",
      name: emp.name,
      phone: emp.phone || null,
      isActive: emp.isActive,
      present: presentDays,
      half: c.half,
      absent: absentDays,
      workingDays,
      markedDays,
      attendancePct,
    };
  });

  return sendSuccess(res, { month, workingDays, companyLeaveDays: leaveDates.size, rows }, "Monthly report fetched");
});
