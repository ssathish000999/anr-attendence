import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import {
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  ArrowRight,
  ChevronRight,
} from "lucide-react";
import { apiClient } from "@/api/client";
import { StatCard } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { useEmployees } from "@/context/EmployeesContext";
import { toDateKey } from "@/data/mock";

export function DashboardPage() {
  const { activeEmployees } = useEmployees();
  const [todayDate] = useState(() => new Date());
  const todayKey = toDateKey(todayDate);

  const { data: summaryData } = useQuery({
    queryKey: ["dashboard", "summary", todayKey],
    queryFn: async () => {
      const res = await apiClient.get("/dashboard/summary", {
        params: { date: todayKey },
      });
      return res.data.data;
    },
    staleTime: 30_000,
  });

  const { data: alertsData } = useQuery({
    queryKey: ["dashboard", "alerts"],
    queryFn: async () => {
      const res = await apiClient.get("/dashboard/alerts");
      return res.data.data;
    },
    staleTime: 30_000,
  });

  const { data: todayRecords = {} } = useQuery({
    queryKey: ["attendance", todayKey],
    queryFn: async () => {
      const res = await apiClient.get("/attendance", {
        params: { date: todayKey },
      });
      const map = {};
      (res.data.data.records || []).forEach((rec) => {
        map[rec.employeeId] = rec;
      });
      return map;
    },
    staleTime: 30_000,
  });

  const pendingEmployees = useMemo(
    () => activeEmployees.filter((emp) => !todayRecords[emp.id]?.status),
    [activeEmployees, todayRecords]
  );

  const totalEmployees = summaryData?.totalEmployees ?? activeEmployees.length;
  const presentCount = summaryData?.present ?? 0;
  const absentCount = summaryData?.absent ?? 0;
  const halfCount = summaryData?.half ?? 0;
  const markedCount = summaryData?.marked ?? 0;
  const longAbsentAlerts = alertsData?.alerts ?? [];
  const threshold = alertsData?.threshold ?? 3;

  return (
    <div className="space-y-4 lg:space-y-6">
      <section className="rounded-xl bg-card border border-border p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">
            Today&apos;s Marking Progress
          </p>
          <p className="text-lg font-semibold text-foreground mt-0.5">
            {markedCount} / {totalEmployees} marked
          </p>
        </div>
        <Link
          to="/attendance"
          className="bg-primary hover:bg-primary-dark text-primary-foreground h-10 px-4 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors shrink-0"
        >
          <span>Mark Attendance</span>
          <ArrowRight className="size-3.5" />
        </Link>
      </section>

      <section
        aria-label="Attendance summary"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4"
      >
        <StatCard
          icon={Users}
          number={totalEmployees}
          label="Active Employees"
          tone="primary"
          className="col-span-2 lg:col-span-4"
        />
        <StatCard
          icon={CheckCircle2}
          number={presentCount}
          label="Present"
          tone="present"
        />
        <StatCard
          icon={XCircle}
          number={absentCount}
          label="Absent"
          tone="absent"
        />
        <StatCard
          icon={Clock}
          number={halfCount}
          label="Half Day"
          tone="half"
        />
        <StatCard
          icon={AlertTriangle}
          number={longAbsentAlerts.length}
          label={`Long Absent (${threshold}+ days)`}
          tone="absent"
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">
              Long Absent Alerts ({longAbsentAlerts.length})
            </h2>
            <span className="text-xs text-muted-foreground">
              {threshold}+ consecutive days
            </span>
          </div>

          {longAbsentAlerts.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No long absences"
              description={`No employee has been absent for ${threshold} or more consecutive days.`}
            />
          ) : (
            <div className="rounded-xl bg-card border border-border divide-y divide-border overflow-hidden">
              {longAbsentAlerts.map((alert) => (
                <Link
                  key={alert.employeeId}
                  to={`/employees/${alert.employeeId}`}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-muted/40 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {alert.loomNumber ? `${alert.loomNumber} - ${alert.name}` : alert.name}
                    </p>
                    {alert.phone && <p className="text-xs text-muted-foreground truncate">{alert.phone}</p>}
                    <p className="text-xs text-muted-foreground truncate">
                      {alert.days} days continuous absent (
                      {format(parseISO(alert.startDate), "d MMM")} –{" "}
                      {format(parseISO(alert.endDate), "d MMM")})
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="rounded-lg bg-absent-soft text-absent-text px-2 py-0.5 text-[11px] font-medium">
                      {alert.days}d
                    </span>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">
              Pending Attendance ({pendingEmployees.length})
            </h2>
            <Link
              to="/attendance"
              className="text-xs font-medium text-primary hover:underline"
            >
              Open Sheet
            </Link>
          </div>

          {pendingEmployees.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="All employees marked"
              description="Every active employee has an attendance record for today."
            />
          ) : (
            <div className="rounded-xl bg-card border border-border divide-y divide-border overflow-hidden">
              {pendingEmployees.slice(0, 6).map((emp) => (
                <div
                  key={emp.id}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {emp.loomNumber ? `${emp.loomNumber} - ${emp.name}` : emp.name}
                    </p>
                    {emp.phone && <p className="text-xs text-muted-foreground truncate">{emp.phone}</p>}
                  </div>
                  <span className="shrink-0 rounded-lg bg-half-soft text-half-text px-2 py-0.5 text-[11px] font-medium">
                    Pending
                  </span>
                </div>
              ))}
              {pendingEmployees.length > 6 && (
                <Link
                  to="/attendance"
                  className="block text-center py-2.5 text-xs font-medium text-primary hover:bg-muted/50 transition-colors"
                >
                  View all {pendingEmployees.length} unmarked employees
                </Link>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
