import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  XCircle,
} from "lucide-react";
import { apiClient } from "@/api/client";
import { StatCard } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { ListSkeleton } from "@/components/ListSkeleton";

export function ReportsPage() {
  const [monthKey] = useState(() => format(new Date(), "yyyy-MM"));

  const { data, isLoading } = useQuery({
    queryKey: ["reports", "monthly", monthKey],
    queryFn: async () => {
      const res = await apiClient.get("/reports/monthly", {
        params: { month: monthKey },
      });
      return res.data.data;
    },
    staleTime: 30_000,
  });

  const rows = useMemo(() => data?.rows || [], [data]);

  const workingDays = data?.workingDays ?? 0;

  const totals = useMemo(() => {
    let present = 0;
    let half = 0;
    let absent = 0;
    rows.forEach((r) => {
      present += r.present;
      half += r.half;
      absent += r.absent;
    });
    const rate =
      rows.length && workingDays
        ? Math.round((present / (rows.length * workingDays)) * 100)
        : 0;
    return { rate, half, absent, workingDays };
  }, [rows, workingDays]);

  return (
    <div className="space-y-4 lg:space-y-6">
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <StatCard
          icon={CalendarDays}
          number={rows.length}
          label="Total in Reports"
          tone="primary"
        />
        <StatCard
          icon={CheckCircle2}
          number={`${totals.rate}%`}
          label="Monthly Rate"
          tone="present"
        />
        <StatCard
          icon={Clock}
          number={totals.half}
          label="Half Days"
          tone="half"
        />
        <StatCard
          icon={XCircle}
          number={totals.absent}
          label="Absent"
          tone="absent"
        />
      </section>

      <section className="rounded-xl bg-card border border-border p-4 flex items-start gap-3">
        <div className="size-9 rounded-lg bg-muted text-muted-foreground flex items-center justify-center shrink-0">
          <FileSpreadsheet className="size-4" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-foreground">
            Monthly Reports ({monthKey})
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Live monthly summary from MongoDB. CL: {data?.companyLeaveDays ?? 0} company leave days. Inactive employees remain included in reports.
          </p>
        </div>
      </section>

      {isLoading ? (
        <ListSkeleton count={4} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No report data"
          description="Attendance report rows will appear here once employees are added."
        />
      ) : (
        <section className="space-y-2" aria-label="Employee monthly summary">
          <h2 className="text-sm font-semibold text-foreground">
            Employee Summary ({rows.length})
          </h2>
          <div className="rounded-xl bg-card border border-border divide-y divide-border overflow-hidden">
            {rows.map((row) => (
              <Link
                key={row.employeeId}
                to={`/employees/${row.employeeId}`}
                className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-muted/40 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-medium text-foreground truncate">
                      {row.loomNumber ? `${row.loomNumber} - ${row.name}` : row.name}
                    </p>
                    {row.isActive === false && (
                      <span className="rounded px-1.5 py-0.5 text-[10px] font-medium bg-muted text-muted-foreground">
                        Inactive
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {row.phone ? `${row.phone} • ` : ""}P:{row.present} H:{row.half} A:{row.absent} • {row.workingDays ?? workingDays}w
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-present-soft text-present-text px-2.5 py-1 text-xs font-medium tabular-nums">
                  {row.markedDays > 0 ? `${row.attendancePct}%` : "No records"}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
