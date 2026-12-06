import { Attendance } from "../models/Attendance.js";
import { Employee } from "../models/Employee.js";
import { Settings } from "../models/Settings.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/apiResponse.js";

function toDateStr(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export const getDashboardSummary = asyncHandler(async (req, res) => {
  const organizationId = req.admin.organizationId;
  const date =
    req.query.date && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
      ? req.query.date
      : toDateStr(new Date());

  const [activeEmployees, agg] = await Promise.all([
    Employee.find({ organizationId, isActive: true }).select("_id name phone"),
    Attendance.aggregate([
      { $match: { organizationId, date } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);

  const counts = { present: 0, absent: 0, half: 0, leave: 0 };
  agg.forEach((row) => {
    if (row._id in counts) counts[row._id] = row.count;
  });

  const marked = counts.present + counts.absent + counts.half + counts.leave;
  const totalEmployees = activeEmployees.length;
  const unmarked = Math.max(0, totalEmployees - marked);

  return sendSuccess(
    res,
    {
      date,
      totalEmployees,
      marked,
      unmarked,
      ...counts,
    },
    "Dashboard summary fetched"
  );
});

export const getDashboardTrend = asyncHandler(async (req, res) => {
  const organizationId = req.admin.organizationId;
  const days = Number(req.query.days) === 30 ? 30 : 7;

  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - (days - 1));

  const startStr = toDateStr(start);
  const endStr = toDateStr(end);

  const agg = await Attendance.aggregate([
    {
      $match: {
        organizationId,
        date: { $gte: startStr, $lte: endStr },
      },
    },
    {
      $group: {
        _id: { date: "$date", status: "$status" },
        count: { $sum: 1 },
      },
    },
    { $sort: { "_id.date": 1 } },
  ]);

  const byDate = {};
  for (let i = 0; i < days; i += 1) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = toDateStr(d);
    byDate[key] = { date: key, present: 0, absent: 0, half: 0, leave: 0 };
  }

  agg.forEach((row) => {
    const { date, status } = row._id;
    if (byDate[date] && status in byDate[date]) {
      byDate[date][status] = row.count;
    }
  });

  return sendSuccess(
    res,
    { days, trend: Object.values(byDate) },
    "Dashboard trend fetched"
  );
});

export const getDashboardAlerts = asyncHandler(async (req, res) => {
  const organizationId = req.admin.organizationId;
  const settings = await Settings.findOne({ organizationId });
  const threshold = settings?.continuousLeaveThreshold || 3;

  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 29);
  const startStr = toDateStr(start);
  const endStr = toDateStr(end);

  const [activeEmployees, records] = await Promise.all([
    Employee.find({ organizationId, isActive: true }).select("loomNumber name phone"),
    Attendance.find({
      organizationId,
      date: { $gte: startStr, $lte: endStr },
    }).select("employeeId date status"),
  ]);

  const mapByEmp = new Map();
  records.forEach((rec) => {
    const eid = rec.employeeId.toString();
    if (!mapByEmp.has(eid)) mapByEmp.set(eid, new Map());
    mapByEmp.get(eid).set(rec.date, rec.status);
  });

  const alerts = [];
  for (const emp of activeEmployees) {
    const empMap = mapByEmp.get(emp._id.toString());
    if (!empMap) continue;

    let streak = 0;
    let startDateKey = null;
    let endDateKey = null;

    for (let offset = 0; offset < 30; offset += 1) {
      const d = new Date(end);
      d.setDate(end.getDate() - offset);
      const dk = toDateStr(d);
      const st = empMap.get(dk);

      if (offset === 0 && !st) continue;
      if (st === "absent" || st === "leave") {
        streak += 1;
        if (!endDateKey) endDateKey = dk;
        startDateKey = dk;
      } else {
        break;
      }
    }

    if (streak >= threshold && startDateKey && endDateKey) {
      alerts.push({
        employeeId: emp._id.toString(),
        loomNumber: emp.loomNumber || "",
        name: emp.name,
        phone: emp.phone,
        days: streak,
        startDate: startDateKey,
        endDate: endDateKey,
      });
    }
  }

  alerts.sort((a, b) => b.days - a.days);

  return sendSuccess(
    res,
    { threshold, alerts },
    "Continuous absence alerts fetched"
  );
});
