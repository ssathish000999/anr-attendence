import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserMinus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { formatTelHref, hasPhone } from "@/lib/phone";
import { formatPhoneDisplay, useEmployees } from "@/context/EmployeesContext";
import { EmptyState } from "@/components/EmptyState";
import { ListSkeleton } from "@/components/ListSkeleton";
import { EmployeeFormModal } from "@/components/employees/EmployeeFormModal";
import { DeleteEmployeeDialog } from "@/components/employees/DeleteEmployeeDialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

function RowActionsMenu({ employee, onEdit, onToggleActive, onDelete }) {
  const [open, setOpen] = useState(false);
  const isActive = employee.isActive !== false;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            onClick={(e) => e.stopPropagation()}
            aria-label={`Actions for ${employee.name}`}
            className="h-9 w-9 rounded-lg border border-transparent hover:border-border hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          >
            <MoreHorizontal className="size-4" />
          </button>
        }
      />
      <PopoverContent
        align="end"
        className="w-44 p-1.5 space-y-0.5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            onEdit(employee);
          }}
          className="w-full h-9 px-2.5 rounded-lg text-xs font-medium text-foreground hover:bg-muted flex items-center gap-2 transition-colors"
        >
          <Pencil className="size-3.5 text-muted-foreground" />
          <span>Edit</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            onToggleActive(employee);
          }}
          className="w-full h-9 px-2.5 rounded-lg text-xs font-medium text-foreground hover:bg-muted flex items-center gap-2 transition-colors"
        >
          {isActive ? (
            <>
              <UserMinus className="size-3.5 text-muted-foreground" />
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
          onClick={() => {
            setOpen(false);
            onDelete(employee);
          }}
          className="w-full h-9 px-2.5 rounded-lg text-xs font-medium text-absent-text hover:bg-absent-soft flex items-center gap-2 transition-colors"
        >
          <Trash2 className="size-3.5" />
          <span>Delete</span>
        </button>
      </PopoverContent>
    </Popover>
  );
}

export function EmployeesPage() {
  const navigate = useNavigate();
  const {
    employees,
    activeEmployees,
    isLoading,
    toggleEmployeeActive,
    deleteEmployee,
  } = useEmployees();

  const [search, setSearch] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [deletingEmployee, setDeletingEmployee] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // "reset" | "clear" | null

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employees;
    const phoneQuery = q.replace(/\D/g, "");
    return employees.filter(
      (emp) =>
        (emp.loomNumber || "").toLowerCase().includes(q) ||
        emp.name.toLowerCase().includes(q) ||
        (phoneQuery.length > 0 && String(emp.phone || "").replace(/\D/g, "").includes(phoneQuery))
    );
  }, [employees, search]);

  const handleOpenAdd = () => {
    setEditingEmployee(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (emp) => {
    setEditingEmployee(emp);
    setFormOpen(true);
  };

  const handleToggleActive = (emp) => {
    const nextActive = emp.isActive === false;
    toggleEmployeeActive(emp.id);
    toast.success(
      nextActive ? `Activated ${emp.name}` : `Deactivated ${emp.name}`
    );
  };

  const handleConfirmDelete = (emp) => {
    deleteEmployee(emp.id);
    toast.success(`Deleted ${emp.name}`);
  };

  return (
    <div className="space-y-4 lg:space-y-6 pb-20 lg:pb-0">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-foreground">Employees</h2>
          <span className="rounded-lg bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
            {employees.length}
          </span>
          {employees.length !== activeEmployees.length && (
            <span className="text-xs text-muted-foreground">
              ({activeEmployees.length} active)
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, or Thari number"
              aria-label="Search employees"
              className="w-full h-10 pl-9 pr-3 rounded-lg bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="hidden lg:inline-flex h-10 px-3.5 rounded-lg bg-primary hover:bg-primary-dark text-primary-foreground text-sm font-medium items-center gap-1.5 shrink-0 transition-colors"
          >
            <Plus className="size-4" />
            <span>Add Employee</span>
          </button>
        </div>
      </div>

      {/* Employee List / Desktop Table */}
      {isLoading ? (
        <ListSkeleton count={6} />
      ) : employees.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No employees yet"
          description="Add your first employee to start tracking daily attendance."
          action={
            <button
              type="button"
              onClick={handleOpenAdd}
              className="h-10 px-4 rounded-lg bg-primary hover:bg-primary-dark text-primary-foreground text-sm font-medium inline-flex items-center gap-1.5"
            >
              <Plus className="size-4" />
              <span>Add Employee</span>
            </button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching employees"
          description="No employee matched your search query."
          action={
            <button
              type="button"
              onClick={() => setSearch("")}
              className="h-10 px-4 rounded-lg border border-border bg-background hover:bg-muted text-xs font-medium text-foreground"
            >
              Clear Search
            </button>
          }
        />
      ) : (
        <>
          {/* Mobile / Tablet List Card */}
          <div className="lg:hidden rounded-xl bg-card border border-border divide-y divide-border overflow-hidden">
            {filtered.map((emp) => {
              const isActive = emp.isActive !== false;
              return (
                <div
                  key={emp.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/employees/${emp.id}`)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigate(`/employees/${emp.id}`);
                    }
                  }}
                  className={cn(
                    "px-3 py-2.5 flex items-center justify-between gap-2.5 hover:bg-muted/40 transition-colors cursor-pointer",
                    !isActive && "opacity-65"
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="size-9 rounded-lg bg-muted text-foreground font-bold text-xs flex items-center justify-center shrink-0">
                      {emp.loomNumber || "—"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {emp.name}
                        </p>
                        {!isActive && (
                          <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium bg-muted text-muted-foreground">
                            Inactive
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 min-w-0 mt-0.5">
                        {emp.phone && (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                            <a href={formatTelHref(emp.phone)} onClick={(e) => e.stopPropagation()} aria-label={`Call ${emp.name}`} className="inline-flex items-center justify-center p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground">
                              <Phone className="size-3" />
                            </a>
                            <span>{formatPhoneDisplay(emp.phone)}</span>
                          </span>
                        )}
                        {emp.address && (
                          <span className="text-xs text-muted-foreground truncate">
                            • {emp.address}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {hasPhone(emp.phone) ? (
                      <a
                        href={formatTelHref(emp.phone)}
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Call ${emp.name}`}
                        title={`Call ${emp.name}`}
                        className="h-10 w-10 rounded-lg border flex items-center justify-center transition-all duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring bg-[var(--call-bg)] hover:bg-[var(--call-bg-hover)] text-[var(--call-fg)] border-[var(--call-border)]"
                      >
                        <Phone className="size-4" strokeWidth={2} />
                      </a>
                    ) : (
                      <span onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          disabled
                          aria-disabled="true"
                          tabIndex={-1}
                          aria-label={`No phone number for ${emp.name}`}
                          title="No phone number"
                          className="h-10 w-10 rounded-lg border flex items-center justify-center cursor-not-allowed bg-[var(--call-bg-disabled)] text-[var(--call-fg-disabled)] border-[var(--call-border-disabled)]"
                        >
                          <Phone className="size-4" strokeWidth={2} />
                        </button>
                      </span>
                    )}
                    <RowActionsMenu
                      employee={emp}
                      onEdit={handleOpenEdit}
                      onToggleActive={handleToggleActive}
                      onDelete={setDeletingEmployee}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Enterprise Table (>= 1024px) */}
          <div className="hidden lg:block rounded-xl border border-border bg-card overflow-hidden">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-card">
                  <th className="py-2.5 px-4 text-xs font-medium uppercase tracking-wider text-muted-foreground w-24">
                    Thari No.
                  </th>
                  <th className="py-2.5 px-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Name
                  </th>
                  <th className="py-2.5 px-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Phone
                  </th>
                  <th className="py-2.5 px-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Address
                  </th>
                  <th className="py-2.5 px-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Status
                  </th>
                  <th className="py-2.5 px-4 text-xs font-medium uppercase tracking-wider text-muted-foreground text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((emp) => {
                  const isActive = emp.isActive !== false;
                  return (
                    <tr
                      key={emp.id}
                      onClick={() => navigate(`/employees/${emp.id}`)}
                      className={cn(
                        "h-12 hover:bg-muted/40 transition-colors cursor-pointer",
                        !isActive && "opacity-65"
                      )}
                    >
                      <td className="px-4 py-2">
                        <span className="inline-flex h-7 min-w-10 px-2 rounded-lg bg-muted text-foreground font-bold text-xs items-center justify-center">
                          {emp.loomNumber || "—"}
                        </span>
                      </td>
                      <td className="px-4 py-2">
                        <span className="text-sm font-medium text-foreground truncate">
                          {emp.name}
                        </span>
                      </td>
                      <td className="px-4 py-2">
                        {emp.phone ? (
                          <a href={formatTelHref(emp.phone)} onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
                            <Phone className="size-3.5" />{formatPhoneDisplay(emp.phone)}
                          </a>
                        ) : <span className="text-xs text-muted-foreground">—</span>}
                      </td>
                      <td className="px-4 py-2 max-w-xs">
                        <span className="text-xs text-muted-foreground truncate block">
                          {emp.address || "—"}
                        </span>
                      </td>
                      <td className="px-4 py-2">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-medium",
                            isActive
                              ? "bg-present-soft text-present-text"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          {hasPhone(emp.phone) ? (
                            <a
                              href={formatTelHref(emp.phone)}
                              onClick={(e) => e.stopPropagation()}
                              aria-label={`Call ${emp.name}`}
                              title={`Call ${emp.name}`}
                              className="h-10 w-10 rounded-lg border flex items-center justify-center transition-all duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring bg-[var(--call-bg)] hover:bg-[var(--call-bg-hover)] text-[var(--call-fg)] border-[var(--call-border)]"
                            >
                              <Phone className="size-4" strokeWidth={2} />
                            </a>
                          ) : (
                            <span onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                disabled
                                aria-disabled="true"
                                tabIndex={-1}
                                aria-label={`No phone number for ${emp.name}`}
                                title="No phone number"
                                className="h-10 w-10 rounded-lg border flex items-center justify-center cursor-not-allowed bg-[var(--call-bg-disabled)] text-[var(--call-fg-disabled)] border-[var(--call-border-disabled)]"
                              >
                                <Phone className="size-4" strokeWidth={2} />
                              </button>
                            </span>
                          )}
                          <RowActionsMenu
                            employee={emp}
                            onEdit={handleOpenEdit}
                            onToggleActive={handleToggleActive}
                            onDelete={setDeletingEmployee}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Mobile Icon-only FAB above Bottom Nav */}
      <button
        type="button"
        onClick={handleOpenAdd}
        aria-label="Add Employee"
        className="lg:hidden fixed right-4 bottom-[calc(3.5rem+env(safe-area-inset-bottom)+1rem)] z-20 size-12 rounded-xl bg-primary hover:bg-primary-dark text-primary-foreground shadow-sticky flex items-center justify-center active:scale-95 transition-all"
      >
        <Plus className="size-5" />
      </button>

      {/* Add / Edit Employee Form */}
      <EmployeeFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        editingEmployee={editingEmployee}
      />

      {/* Delete Confirmation */}
      <DeleteEmployeeDialog
        open={Boolean(deletingEmployee)}
        onOpenChange={(open) => {
          if (!open) setDeletingEmployee(null);
        }}
        employee={deletingEmployee}
        onConfirmDelete={handleConfirmDelete}
        onDeactivateInstead={handleToggleActive}
      />

      {/* Reset / Clear All Confirm Dialog */}
      <Dialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmAction === "reset"
                ? "Reset Demo Data?"
                : "Clear All Employees?"}
            </DialogTitle>
            <DialogDescription>
              {confirmAction === "reset"
                ? "This will restore the 100 demo employees in localStorage."
                : "This will remove all employees from your list. You can add new employees one by one or reset demo data later."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setConfirmAction(null)}
              className="h-10 px-3.5 rounded-lg border border-border bg-background hover:bg-muted text-sm font-medium text-foreground"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirmAction === "reset") {
                  resetDemoData();
                  toast.success("Restored 100 demo employees");
                } else {
                  clearAllEmployees();
                  toast.success("Cleared all employees");
                }
                setConfirmAction(null);
              }}
              className={cn(
                "h-10 px-4 rounded-lg text-primary-foreground text-sm font-medium",
                confirmAction === "clear"
                  ? "bg-absent"
                  : "bg-primary hover:bg-primary-dark"
              )}
            >
              Confirm
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
