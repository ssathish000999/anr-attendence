import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { apiClient } from "@/api/client";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  Pencil,
  Phone,
  Trash2,
  UserCheck,
  UserMinus,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { formatTelHref } from "@/lib/phone";
import { formatPhoneDisplay, useEmployees } from "@/context/EmployeesContext";
import { StatCard } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { EmployeeFormModal } from "@/components/employees/EmployeeFormModal";
import { DeleteEmployeeDialog } from "@/components/employees/DeleteEmployeeDialog";
import { cn } from "@/lib/utils";

const STATUS_BADGE_MAP = {
  present: {
    label: "Present",
    classes: "bg-present-soft text-present-text",
  },
  absent: {
    label: "Absent",
    classes: "bg-absent-soft text-absent-text",
  },
  half: {
    label: "Half Day",
    classes: "bg-half-soft text-half-text",
  },
  leave: {
    label: "Leave",
    classes: "bg-leave-soft text-leave-text",
  },
};

function getInitials(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

export function EmployeeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { employees, toggleEmployeeActive, deleteEmployee } = useEmployees();

  const employee = useMemo(
    () => employees.find((emp) => emp.id === id) || null,
    [employees, id]
  );

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data: history = [] } = useQuery({
    queryKey: ["attendance", "employee", id],
    enabled: Boolean(id),
    queryFn: async () => {
      const res = await apiClient.get(`/attendance/employee/${id}`);
      return res.data.data.records || [];
    },
  });

  const summary = useMemo(() => {
    let present = 0;
    let absent = 0;
    let half = 0;

    history.forEach((rec) => {
      if (rec.status === "present") present += 1;
      else if (rec.status === "absent") absent += 1;
      else if (rec.status === "half") half += 1;
    });

    const presentDays = present + half * 0.5;
    const absentDays = absent + half * 0.5;
    const totalMarked = present + absent + half;
    const rate = totalMarked
      ? Math.round((presentDays / totalMarked) * 100)
      : 0;

    return { present: presentDays, absent: absentDays, half, rate };
  }, [history]);

  if (!employee) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate("/employees")}
          className="h-9 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-medium text-foreground inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to Employees</span>
        </button>
        <EmptyState
          title="Employee not found"
          description="This employee may have been deleted."
        />
      </div>
    );
  }

  const isActive = employee.isActive !== false;

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => navigate("/employees")}
        className="h-9 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-medium text-foreground inline-flex items-center gap-1.5"
      >
        <ArrowLeft className="size-3.5" />
        <span>Back to Employees</span>
      </button>

      {/* Profile Header Card */}
      <section className="rounded-xl bg-card border border-border p-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="size-11 rounded-lg bg-muted text-foreground font-semibold text-sm flex items-center justify-center shrink-0">
            {getInitials(employee.name)}
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-semibold text-foreground">
                {employee.name}
              </h2>
              {employee.loomNumber && (
                <span className="rounded-lg bg-muted px-2 py-0.5 text-xs font-bold text-foreground">
                  Thari {employee.loomNumber}
                </span>
              )}
              <span
                className={cn(
                  "rounded-lg px-2 py-0.5 text-xs font-medium",
                  isActive
                    ? "bg-present-soft text-present-text"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {isActive ? "Active" : "Inactive"}
              </span>
            </div>
            {employee.phone && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <a href={formatTelHref(employee.phone)} aria-label={`Call ${employee.name}`} className="p-1 -ml-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground">
                  <Phone className="size-3.5" />
                </a>
                <span>{formatPhoneDisplay(employee.phone)}</span>
              </div>
            )}
            {employee.address && (
              <p className="text-xs text-muted-foreground flex items-start gap-1.5">
                <MapPin className="size-3.5 shrink-0 mt-0.5" />
                <span>{employee.address}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {employee.phone && (
            <a href={formatTelHref(employee.phone)} className="h-9 px-3 rounded-lg bg-primary hover:bg-primary-dark text-primary-foreground text-xs font-medium inline-flex items-center gap-1.5 transition-colors">
              <Phone className="size-3.5" />
              <span>Call</span>
            </a>
          )}
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="h-9 px-3 rounded-lg border border-border bg-background hover:bg-muted text-xs font-medium text-foreground inline-flex items-center gap-1.5"
          >
            <Pencil className="size-3.5" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => {
              toggleEmployeeActive(employee.id);
              toast.success(
                isActive
                  ? `Deactivated ${employee.name}`
                  : `Activated ${employee.name}`
              );
            }}
            className="h-9 px-3 rounded-lg border border-border bg-background hover:bg-muted text-xs font-medium text-foreground inline-flex items-center gap-1.5"
          >
            {isActive ? (
              <>
                <UserMinus className="size-3.5" />
                <span>Deactivate</span>
              </>
            ) : (
              <>
                <UserCheck className="size-3.5 text-present-text" />
                <span>Activate</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="h-9 px-3 rounded-lg border border-border bg-background hover:bg-absent-soft text-xs font-medium text-absent-text inline-flex items-center gap-1.5"
          >
            <Trash2 className="size-3.5" />
            <span>Delete</span>
          </button>
        </div>
      </section>

      {/* Monthly Summary */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">
            Saved Attendance Summary
          </h3>
          <span className="text-xs text-muted-foreground">
            Rate: {summary.rate}%
          </span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard
            icon={CheckCircle2}
            number={summary.present}
            label="Present"
            tone="present"
          />
          <StatCard
            icon={XCircle}
            number={summary.absent}
            label="Absent"
            tone="absent"
          />
          <StatCard
            icon={Clock}
            number={summary.half}
            label="Half Day"
            tone="half"
          />
          <StatCard
            icon={CalendarDays}
            number={summary.leave}
            label="Leave"
            tone="leave"
          />
        </div>
      </section>

      {/* Attendance History */}
      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-foreground">
          Attendance History ({history.length})
        </h3>
        {history.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No saved attendance records"
            description="Records saved for this employee will appear here."
          />
        ) : (
          <div className="rounded-xl bg-card border border-border divide-y divide-border overflow-hidden">
            {history.map((item) => {
              const badge = STATUS_BADGE_MAP[item.status];
              const halfText =
                item.status === "half" && item.halfDayType
                  ? ` (${item.halfDayType === "first" ? "Morning Off" : "Afternoon Off"})`
                  : "";
              return (
                <div
                  key={item.date}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {format(parseISO(item.date), "EEE, d MMM yyyy")}
                    </p>
                    {item.note && (
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        {item.note}
                      </p>
                    )}
                  </div>
                  {badge ? (
                    <span
                      className={cn(
                        "shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium",
                        badge.classes
                      )}
                    >
                      {badge.label}
                      {halfText}
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Note only
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <EmployeeFormModal
        open={editOpen}
        onOpenChange={setEditOpen}
        editingEmployee={employee}
      />

      <DeleteEmployeeDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        employee={employee}
        onConfirmDelete={(emp) => {
          deleteEmployee(emp.id);
          toast.success(`Deleted ${emp.name}`);
          navigate("/employees");
        }}
        onDeactivateInstead={(emp) => {
          toggleEmployeeActive(emp.id);
          toast.success(`Deactivated ${emp.name}`);
        }}
      />
    </div>
  );
}
