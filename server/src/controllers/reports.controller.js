import { Attendance } from "../models/Attendance.js";
import { Employee } from "../models/Employee.js";
import { Holiday } from "../models/Holiday.js";
import { Settings } from "../models/Settings.js";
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

  const [employees, agg, holidays, settings] = await Promise.all([
    Employee.find({ organizationId }).sort({ name: 1 }),
    Attendance.aggregate([
      {
        $match: {
          organizationId,
          date: { $regex: `^${month}` },
        },
      },
      {
        $group: {
          _id: { employeeId: "$employeeId", status: "$status" },
          count: { $sum: 1 },
        },
      },
    ]),
    Holiday.find({ organizationId, date: { $regex: `^${month}-` } }).lean(),
    Settings.findOne({ organizationId }).lean(),
  ]);

  const sundayHolidayEnabled = settings?.sundayHolidayEnabled ?? true;
  let sundaysCount = 0;
  if (sundayHolidayEnabled) {
    for (let d = 1; d <= totalDays; d++) {
      if (new Date(year, monthNum - 1, d).getDay() === 0) {
        sundaysCount++;
      }
    }
  }
  const holidayDates = new Set(
    holidays
      .filter((h) => {
        if (!sundayHolidayEnabled) return true;
        const [hy, hm, hd] = h.date.split("-").map(Number);
        return new Date(hy, hm - 1, hd).getDay() !== 0;
      })
      .map((h) => h.date)
  );
  const workingDays = Math.max(0, totalDays - sundaysCount - holidayDates.size);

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
      phone: emp.phone,
      isActive: emp.isActive,
      present: presentDays,
      half: c.half,
      absent: absentDays,
      workingDays,
      markedDays,
      attendancePct,
    };
  });

  return sendSuccess(res, { month, workingDays, rows }, "Monthly report fetched");
});
