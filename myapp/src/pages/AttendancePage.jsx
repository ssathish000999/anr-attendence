import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useBlocker } from "react-router-dom";
import { addDays, format, isToday, subDays } from "date-fns";
import {
  AlertTriangle,
  ArrowUpDown,
  Calendar as CalendarIcon,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Keyboard,
  ListChecks,
  MoreHorizontal,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, getApiErrorMessage } from "@/api/client";
import { ListSkeleton } from "@/components/ListSkeleton";
import {
  ATTENDANCE_STATUSES,
  toDateKey,
} from "@/data/mock";
import { useEmployees } from "@/context/EmployeesContext";
import {
  DRAFT_ATTENDANCE_KEY,
  loadStoredAttendanceMap,
  saveStoredAttendanceMap,
} from "@/lib/attendanceStorage";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { MobileAttendanceList } from "@/components/attendance/MobileAttendanceList";
import { DesktopAttendanceTable } from "@/components/attendance/DesktopAttendanceTable";
import { NoteDrawer } from "@/components/attendance/NoteDrawer";
import { ShortcutsDialog } from "@/components/attendance/ShortcutsDialog";
import { EmployeeFormModal } from "@/components/employees/EmployeeFormModal";
import { DatePickerField } from "@/components/attendance/DatePickerField";
import { ManageHolidaysSheet } from "@/components/attendance/ManageHolidaysSheet";
import { EmptyState } from "@/components/EmptyState";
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
import { useAuth } from "@/context/AuthContext";

function normalizeRecord(rec) {
  if (!rec) return null;
  const status = rec.status || null;
  const halfDayType = status === "half" ? rec.halfDayType || null : null;
  const note = (rec.note || "").trim();
  if (!status && !note) return null;
  return { status, halfDayType, note };
}

function recordsEqual(a, b) {
  const na = normalizeRecord(a);
  const nb = normalizeRecord(b);
  if (!na && !nb) return true;
  if (!na || !nb) return false;
  return (
    na.status === nb.status &&
    na.halfDayType === nb.halfDayType &&
    na.note === nb.note
  );
}

const FILTER_TABS = [
  { key: "all", label: "All" },
  { key: "unmarked", label: "Unmarked" },
  { key: "present", label: "Present" },
  { key: "absent", label: "Absent" },
  { key: "half", label: "Half" },
];

export function AttendancePage() {
  const { admin } = useAuth();
  const isAdmin = Boolean(admin);
  const { activeEmployees } = useEmployees();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const isTablet = useMediaQuery("(min-width: 768px) and (max-width: 1023px)");
  const isWideMobile = useMediaQuery("(min-width: 480px)");

  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const dateKey = toDateKey(selectedDate);
  const isSelectedToday = isToday(selectedDate);
  const [manageHolidaysOpen, setManageHolidaysOpen] = useState(false);

  const { data: companyLeaves = [], isLoading: isLeavesLoading, isError: isLeavesError, refetch: refetchLeaves } = useQuery({
    queryKey: ["company-leaves"],
    queryFn: async () => {
      const res = await apiClient.get("/company-leaves");
      return res.data.data.leaves || [];
    },
    staleTime: 60_000,
  });

  const selectedHoliday = useMemo(
    () => companyLeaves.find((h) => h.date === dateKey) || null,
    [companyLeaves, dateKey]
  );
  const isHolidayDay = Boolean(selectedHoliday);
  const isLeaveLocked = isHolidayDay || isLeavesLoading || isLeavesError;
  const holidayReason = selectedHoliday?.reason || "";

  const cancelCompanyLeave = async () => {
    if (!selectedHoliday || !isAdmin || !window.confirm(`Cancel company leave for ${dateKey}?`)) return;
    try {
      await apiClient.delete(`/company-leaves/${selectedHoliday.id}`);
      await refetchLeaves();
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      toast.success("Company leave cancelled");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to cancel company leave"));
    }
  };

  const {
    data: fetchedRecordsMap = {},
    isLoading: isAttendanceLoading,
    isError: isAttendanceError,
    refetch: refetchAttendance,
  } = useQuery({
    queryKey: ["attendance", dateKey],
    queryFn: async () => {
      const res = await apiClient.get("/attendance", {
        params: { date: dateKey },
      });
      const map = {};
      (res.data.data.records || []).forEach((rec) => {
        map[rec.employeeId] = rec;
      });
      return map;
    },
    staleTime: 30_000,
  });

  const savedByDate = useMemo(
    () => ({ [dateKey]: fetchedRecordsMap }),
    [dateKey, fetchedRecordsMap]
  );

  const [draftByDate, setDraftByDate] = useState(() =>
    loadStoredAttendanceMap(DRAFT_ATTENDANCE_KEY, {})
  );

  const currentRecordsMap = useMemo(() => {
    if (draftByDate[dateKey]) return draftByDate[dateKey];
    return fetchedRecordsMap;
  }, [draftByDate, fetchedRecordsMap, dateKey]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveStoredAttendanceMap(DRAFT_ATTENDANCE_KEY, draftByDate);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [draftByDate]);

  const saveBulkMutation = useMutation({
    mutationFn: async ({ date, records }) => {
      const res = await apiClient.post("/attendance/bulk", { date, records });
      return res.data.data;
    },
    onSuccess: () => {
      setDraftByDate((prev) => {
        const copy = { ...prev };
        delete copy[dateKey];
        return copy;
      });
      queryClient.invalidateQueries({ queryKey: ["attendance", dateKey] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      toast.success(`Saved attendance for ${format(selectedDate, "d MMM yyyy")}`);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to save attendance"));
    },
  });

  // Search (debounced), filter, sort
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [sortBy, setSortBy] = useState("thari"); // "thari" | "az" | "unmarked"

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim().toLowerCase());
    }, 180);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Overlays
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [bulkMenuOpen, setBulkMenuOpen] = useState(false);
  const [confirmMarkAllOpen, setConfirmMarkAllOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [addEmployeeOpen, setAddEmployeeOpen] = useState(false);
  const [noteEmployeeId, setNoteEmployeeId] = useState(null);

  // Multi-select
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(() => new Set());

  // Desktop keyboard focus
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [shortcutHalfOpen, setShortcutHalfOpen] = useState(false);
  const searchInputRef = useRef(null);
  const noteInputRefs = useRef(new Map());

  const registerNoteInput = useCallback((empId, el) => {
    if (el) noteInputRefs.current.set(empId, el);
    else noteInputRefs.current.delete(empId);
  }, []);

  const updateCurrentDateRecords = useCallback(
    (updater) => {
      setDraftByDate((prevDrafts) => {
        const baseMap = prevDrafts[dateKey] ?? savedByDate[dateKey] ?? {};
        const nextMap = updater(baseMap);
        return { ...prevDrafts, [dateKey]: nextMap };
      });
    },
    [dateKey, savedByDate]
  );

  const handleToggleStatus = useCallback(
    (employeeId, statusKey, forceSet = false) => {
      if (isLeaveLocked) return;
      updateCurrentDateRecords((prev) => {
        const existing = prev[employeeId];
        const isSame = existing?.status === statusKey && !forceSet;
        const note = existing?.note || "";

        if (isSame) {
          if (!note) {
            const copy = { ...prev };
            delete copy[employeeId];
            return copy;
          }
          return {
            ...prev,
            [employeeId]: {
              employeeId,
              date: dateKey,
              status: null,
              halfDayType: null,
              note,
            },
          };
        }

        return {
          ...prev,
          [employeeId]: {
            employeeId,
            date: dateKey,
            status: statusKey,
            halfDayType: null,
            note,
          },
        };
      });
    },
    [dateKey, updateCurrentDateRecords, isLeaveLocked]
  );

  const handleSetHalfDay = useCallback(
    (employeeId, halfDayType) => {
      if (isLeaveLocked) return;
      updateCurrentDateRecords((prev) => ({
        ...prev,
        [employeeId]: {
          employeeId,
          date: dateKey,
          status: "half",
          halfDayType,
          note: prev[employeeId]?.note || "",
        },
      }));
    },
    [dateKey, updateCurrentDateRecords, isLeaveLocked]
  );

  const handleSwipeMark = useCallback(
    (employeeId, targetStatus) => {
      if (isLeaveLocked) return;
      const emp = activeEmployees.find((e) => e.id === employeeId);
      const previousRecord = currentRecordsMap[employeeId]
        ? { ...currentRecordsMap[employeeId] }
        : null;

      updateCurrentDateRecords((prev) => ({
        ...prev,
        [employeeId]: {
          employeeId,
          date: dateKey,
          status: targetStatus,
          halfDayType: null,
          note: prev[employeeId]?.note || "",
        },
      }));

      const label = targetStatus === "present" ? "Present" : "Absent";
      toast(`${emp?.name || "Employee"} marked ${label}`, {
        action: {
          label: "Undo",
          onClick: () => {
            updateCurrentDateRecords((prev) => {
              const copy = { ...prev };
              if (!previousRecord) delete copy[employeeId];
              else copy[employeeId] = previousRecord;
              return copy;
            });
          },
        },
      });
    },
    [activeEmployees, currentRecordsMap, dateKey, updateCurrentDateRecords, isLeaveLocked]
  );

  const handleSaveNote = useCallback(
    (employeeId, noteText) => {
      updateCurrentDateRecords((prev) => {
        const existing = prev[employeeId];
        const status = existing?.status || null;
        const halfDayType = existing?.halfDayType || null;
        if (!status && !noteText) {
          const copy = { ...prev };
          delete copy[employeeId];
          return copy;
        }
        return {
          ...prev,
          [employeeId]: {
            employeeId,
            date: dateKey,
            status,
            halfDayType,
            note: noteText,
          },
        };
      });
    },
    [dateKey, updateCurrentDateRecords]
  );

  const handleClearRecord = useCallback(
    (employeeId) => {
      updateCurrentDateRecords((prev) => {
        const copy = { ...prev };
        delete copy[employeeId];
        return copy;
      });
    },
    [updateCurrentDateRecords]
  );

  const summary = useMemo(() => {
    if (isHolidayDay) return { total: 0, marked: 0, unmarked: 0, present: 0, absent: 0, half: 0, leave: 0, progressPct: 0 };
    let present = 0;
    let absent = 0;
    let half = 0;
    let leave = 0;

    activeEmployees.forEach((emp) => {
      const st = currentRecordsMap[emp.id]?.status;
      if (st === "present") present += 1;
      else if (st === "absent") absent += 1;
      else if (st === "half") half += 1;
      else if (st === "leave") leave += 1;
    });

    const total = activeEmployees.length;
    const marked = present + absent + half + leave;
    const unmarked = total - marked;
    const progressPct = total ? Math.round((marked / total) * 100) : 0;

    return { total, marked, unmarked, present, absent, half, leave, progressPct };
  }, [activeEmployees, currentRecordsMap, isHolidayDay]);

  const filteredEmployees = useMemo(() => {
    let list = activeEmployees;

    if (debouncedSearch) {
      const phoneQuery = debouncedSearch.replace(/\D/g, "");
      list = list.filter((emp) => {
        const loom = (emp.loomNumber || "").toLowerCase();
        return (
          loom.includes(debouncedSearch) ||
          emp.name.toLowerCase().includes(debouncedSearch) ||
          (phoneQuery.length > 0 && String(emp.phone || "").replace(/\D/g, "").includes(phoneQuery))
        );
      });
    }

    if (activeFilter !== "all") {
      list = list.filter((emp) => {
        const st = currentRecordsMap[emp.id]?.status || null;
        if (activeFilter === "unmarked") return !st;
        return st === activeFilter;
      });
    }

    const sorted = [...list];
    if (sortBy === "thari") {
      sorted.sort((a, b) => {
        const la = (a.loomNumber || "").trim();
        const lb = (b.loomNumber || "").trim();
        if (!la && !lb) return a.name.localeCompare(b.name);
        if (!la) return 1;
        if (!lb) return -1;
        return la.localeCompare(lb, undefined, { numeric: true });
      });
    } else if (sortBy === "unmarked") {
      sorted.sort((a, b) => {
        const aMarked = currentRecordsMap[a.id]?.status ? 1 : 0;
        const bMarked = currentRecordsMap[b.id]?.status ? 1 : 0;
        if (aMarked !== bMarked) return aMarked - bMarked;
        return a.name.localeCompare(b.name);
      });
    } else {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    }

    if (debouncedSearch) {
      sorted.sort((a, b) => {
        const aExact =
          (a.loomNumber || "").toLowerCase() === debouncedSearch ? 0 : 1;
        const bExact =
          (b.loomNumber || "").toLowerCase() === debouncedSearch ? 0 : 1;
        return aExact - bExact;
      });
    }

    return sorted;
  }, [activeEmployees, debouncedSearch, activeFilter, sortBy, currentRecordsMap]);

  const handleMarkAllPresentConfirmed = () => {
    if (isLeaveLocked) return;
    updateCurrentDateRecords((prev) => {
      const next = { ...prev };
      activeEmployees.forEach((emp) => {
        next[emp.id] = {
          employeeId: emp.id,
          date: dateKey,
          status: "present",
          halfDayType: null,
          note: prev[emp.id]?.note || "",
        };
      });
      return next;
    });
    setConfirmMarkAllOpen(false);
    toast.success(`Marked all ${activeEmployees.length} employees Present`);
  };

  const handleMarkRemainingPresent = () => {
    if (isLeaveLocked) return;
    let updated = 0;
    updateCurrentDateRecords((prev) => {
      const next = { ...prev };
      activeEmployees.forEach((emp) => {
        if (!prev[emp.id]?.status) {
          updated += 1;
          next[emp.id] = {
            employeeId: emp.id,
            date: dateKey,
            status: "present",
            halfDayType: null,
            note: prev[emp.id]?.note || "",
          };
        }
      });
      return next;
    });
    if (updated === 0) toast("All employees are already marked");
    else toast.success(`Marked ${updated} unmarked employees Present`);
  };

  const handleStartSelectionMode = useCallback((empId) => {
    setSelectionMode(true);
    setSelectedIds(new Set([empId]));
  }, []);

  const handleToggleRowSelect = useCallback((empId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(empId)) next.delete(empId);
      else next.add(empId);
      if (next.size === 0) setSelectionMode(false);
      return next;
    });
  }, []);

  const allVisibleSelected =
    filteredEmployees.length > 0 &&
    filteredEmployees.every((emp) => selectedIds.has(emp.id));

  const handleToggleSelectAllVisible = useCallback(() => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        filteredEmployees.forEach((emp) => next.delete(emp.id));
      } else {
        filteredEmployees.forEach((emp) => next.add(emp.id));
      }
      setSelectionMode(next.size > 0);
      return next;
    });
  }, [allVisibleSelected, filteredEmployees]);

  const handleBulkSelectedStatus = (statusKey) => {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    updateCurrentDateRecords((prev) => {
      const next = { ...prev };
      selectedIds.forEach((empId) => {
        next[empId] = {
          employeeId: empId,
          date: dateKey,
          status: statusKey,
          halfDayType: null,
          note: prev[empId]?.note || "",
        };
      });
      return next;
    });
    setSelectedIds(new Set());
    setSelectionMode(false);
    const label =
      ATTENDANCE_STATUSES.find((s) => s.key === statusKey)?.label || statusKey;
    toast.success(`Marked ${count} selected as ${label}`);
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
    setSelectionMode(false);
  };

  // Unsaved changes tracking
  const unsavedCount = useMemo(() => {
    const draft = draftByDate[dateKey];
    if (!draft) return 0;
    const saved = savedByDate[dateKey] || {};
    let diffs = 0;
    activeEmployees.forEach((emp) => {
      if (!recordsEqual(draft[emp.id], saved[emp.id])) diffs += 1;
    });
    return diffs;
  }, [draftByDate, savedByDate, dateKey, activeEmployees]);

  const isDirty = unsavedCount > 0;

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname
  );

  const handleDiscardDateDraft = () => {
    setDraftByDate((prev) => {
      const copy = { ...prev };
      delete copy[dateKey];
      return copy;
    });
    toast("Discarded unsaved changes");
  };

  const handleSaveAttendance = () => {
    if (isLeaveLocked) return;
    const saved = savedByDate[dateKey] || {};
    const changedRecords = [];

    activeEmployees.forEach((emp) => {
      const curr = currentRecordsMap[emp.id];
      const prev = saved[emp.id];
      if (recordsEqual(curr, prev)) return;

      if (!curr || (!curr.status && !curr.note?.trim())) {
        changedRecords.push({
          employeeId: emp.id,
          status: null,
          halfDayType: null,
          note: "",
        });
      } else {
        if (curr.status === "half" && !curr.halfDayType) return;
        changedRecords.push({
          employeeId: emp.id,
          status: curr.status || null,
          halfDayType: curr.status === "half" ? curr.halfDayType : null,
          note: (curr.note || "").trim(),
        });
      }
    });

    if (changedRecords.length === 0) {
      toast("No changes to save");
      return;
    }

    saveBulkMutation.mutate({ date: dateKey, records: changedRecords });
  };

  // Desktop keyboard shortcuts
  useEffect(() => {
    if (!isDesktop) return;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      const isTyping =
        tag === "input" || tag === "textarea" || e.target?.isContentEditable;

      if (e.key === "Escape") {
        setShortcutHalfOpen(false);
        if (isTyping) e.target.blur();
        return;
      }

      if (isTyping) return;
      if (confirmMarkAllOpen || shortcutsOpen || noteEmployeeId || addEmployeeOpen) return;

      if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (filteredEmployees.length === 0) return;

      const safeIndex = Math.min(
        Math.max(focusedIndex, 0),
        filteredEmployees.length - 1
      );
      const activeEmployee = filteredEmployees[safeIndex];

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setShortcutHalfOpen(false);
        setFocusedIndex((idx) => Math.min(idx + 1, filteredEmployees.length - 1));
        return;
      }

      if (e.key === "ArrowUp") {
        e.preventDefault();
        setShortcutHalfOpen(false);
        setFocusedIndex((idx) => Math.max(idx - 1, 0));
        return;
      }

      if (!activeEmployee) return;

      const lower = e.key.toLowerCase();
      if (shortcutHalfOpen && (e.key === "1" || e.key === "2")) {
        e.preventDefault();
        handleSetHalfDay(activeEmployee.id, e.key === "1" ? "first" : "second");
        setShortcutHalfOpen(false);
        return;
      }

      if (lower === "p") {
        e.preventDefault();
        setShortcutHalfOpen(false);
        handleToggleStatus(activeEmployee.id, "present", true);
      } else if (lower === "a") {
        e.preventDefault();
        setShortcutHalfOpen(false);
        handleToggleStatus(activeEmployee.id, "absent", true);
      } else if (lower === "h") {
        e.preventDefault();
        setShortcutHalfOpen(true);
      } else if (lower === "l") {
        e.preventDefault();
        setShortcutHalfOpen(false);
        handleToggleStatus(activeEmployee.id, "leave", true);
      } else if (lower === "n") {
        e.preventDefault();
        setShortcutHalfOpen(false);
        noteInputRefs.current.get(activeEmployee.id)?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    isDesktop,
    filteredEmployees,
    focusedIndex,
    shortcutHalfOpen,
    confirmMarkAllOpen,
    shortcutsOpen,
    noteEmployeeId,
    addEmployeeOpen,
    handleToggleStatus,
    handleSetHalfDay,
  ]);

  const noteEmployee = useMemo(
    () => activeEmployees.find((e) => e.id === noteEmployeeId) || null,
    [activeEmployees, noteEmployeeId]
  );

  return (
    <div
      className={cn(
        "lg:space-y-6 [overflow-anchor:none]",
        unsavedCount > 0 ? "pb-32 lg:pb-0" : "pb-4 lg:pb-0"
      )}
    >
      {/* Mobile/Tablet Part A: Row 1 (scrolls away naturally, flush with header) */}
      <div className="lg:hidden -mt-4 -mx-4 md:-mx-6 px-4 md:px-6 py-2 bg-card flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                onClick={() => setSelectedDate((d) => subDays(d, 1))}
                aria-label="Previous day"
                className="h-8 w-8 rounded-lg border border-border bg-background hover:bg-muted flex items-center justify-center shrink-0"
              >
                <ChevronLeft className="size-3.5" />
              </button>

              <DatePickerField
                open={datePickerOpen}
                onOpenChange={setDatePickerOpen}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                leaves={companyLeaves}
                trigger={
                  <button
                    type="button"
                    className="h-8 px-2 rounded-lg border border-border bg-background hover:bg-muted text-xs font-medium text-foreground inline-flex items-center gap-1.5 truncate"
                  >
                    <CalendarIcon className="size-3.5 text-muted-foreground shrink-0" />
                    <span className="truncate">
                      {format(selectedDate, "EEE, d MMM yyyy")}
                    </span>
                  </button>
                }
              />

              <button
                type="button"
                onClick={() => setSelectedDate((d) => addDays(d, 1))}
                aria-label="Next day"
                className="h-8 w-8 rounded-lg border border-border bg-background hover:bg-muted flex items-center justify-center shrink-0"
              >
                <ChevronRight className="size-3.5" />
              </button>

              {!isSelectedToday && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(new Date())}
                  className="h-8 px-2 rounded-lg bg-primary/10 text-primary text-[11px] font-medium shrink-0"
                >
                  Today
                </button>
              )}

              {!isSelectedToday && (
                <span
                  title="Selected date is not today"
                  className="inline-flex items-center gap-1 rounded-md bg-half-soft text-half-text px-1.5 py-0.5 text-[10px] font-medium shrink-0"
                >
                  <AlertTriangle className="size-3" />
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-medium text-foreground tabular-nums">
                {summary.marked} / {summary.total}
              </span>
              <div className="h-1 w-10 sm:w-14 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300 rounded-full"
                  style={{ width: `${summary.progressPct}%` }}
                />
              </div>
            </div>
          </div>

      {/* Mobile/Tablet Part B: Row 2 (Search) + Row 3 (Chips) sticky below header */}
      <section className="lg:hidden sticky top-14 z-20 -mx-4 md:-mx-6 px-4 md:px-6 py-2 bg-card border-b border-border space-y-2">
          {/* Row 2: Search (40px) + Sort + Add + Bulk Menu */}
          <div className="flex items-center gap-2 h-10">
            <div className="relative flex-1 min-w-0">
              <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={isWideMobile ? "Search name, phone, or Thari number" : "Search"}
                aria-label="Search employees"
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                setSortBy((prev) =>
                  prev === "thari"
                    ? "az"
                    : prev === "az"
                      ? "unmarked"
                      : "thari"
                )
              }
              title={
                sortBy === "thari"
                  ? "Sort: Thari No. (1 to 9)"
                  : sortBy === "az"
                    ? "Sort: Name A-Z"
                    : "Sort: Unmarked first"
              }
              aria-label="Toggle sort order"
              className={cn(
                "h-10 w-10 rounded-lg border flex items-center justify-center shrink-0 transition-colors",
                sortBy !== "thari"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-background hover:bg-muted text-muted-foreground"
              )}
            >
              <ArrowUpDown className="size-4" />
            </button>

            <button
              type="button"
              onClick={() => setAddEmployeeOpen(true)}
              title="Add employee"
              aria-label="Add employee"
              className="h-10 w-10 rounded-lg border border-border bg-background hover:bg-muted text-foreground flex items-center justify-center shrink-0 transition-colors"
            >
              <Plus className="size-4" />
            </button>

            {!isHolidayDay && (
            <Popover open={bulkMenuOpen} onOpenChange={setBulkMenuOpen}>
              <PopoverTrigger
                render={
                  <button
                    type="button"
                    aria-label="Bulk actions"
                    className="h-10 w-10 rounded-lg border border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center shrink-0 transition-colors"
                  >
                    <MoreHorizontal className="size-4" />
                  </button>
                }
              />
              <PopoverContent align="end" className="w-56 p-1.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setBulkMenuOpen(false);
                    setConfirmMarkAllOpen(true);
                  }}
                  className="w-full h-9 px-2.5 rounded-lg text-xs font-medium text-foreground hover:bg-muted flex items-center gap-2"
                >
                  <CheckCheck className="size-3.5 text-present-text" />
                  <span>Mark All Present</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBulkMenuOpen(false);
                    handleMarkRemainingPresent();
                  }}
                  className="w-full h-9 px-2.5 rounded-lg text-xs font-medium text-foreground hover:bg-muted flex items-center gap-2"
                >
                  <Sparkles className="size-3.5 text-primary" />
                  <span>Mark Unmarked ({summary.unmarked}) Present</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBulkMenuOpen(false);
                    if (selectionMode) clearSelection();
                    else setSelectionMode(true);
                  }}
                  className="w-full h-9 px-2.5 rounded-lg text-xs font-medium text-foreground hover:bg-muted flex items-center gap-2"
                >
                  <ListChecks className="size-3.5 text-muted-foreground" />
                  <span>{selectionMode ? "Cancel Multi-Select" : "Multi-Select"}</span>
                </button>
                {isAdmin && <button type="button" onClick={() => { setBulkMenuOpen(false); setManageHolidaysOpen(true); }} className="w-full h-9 px-2.5 rounded-lg text-xs font-medium text-foreground hover:bg-muted flex items-center gap-2"><CalendarIcon className="size-3.5 text-amber-600" /><span>Declare Company Leave</span></button>}
              </PopoverContent>
            </Popover>
            )}
          </div>

          {isLeavesLoading && <div className="rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">Loading company leaves…</div>}
          {isLeavesError && <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-1.5 text-xs text-foreground">Could not load company leaves. Refresh and try again.</div>}
          {isHolidayDay && <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-foreground flex items-center justify-between gap-3"><span>Company Leave: {holidayReason}</span>{isAdmin && <button type="button" onClick={cancelCompanyLeave} className="shrink-0 text-primary underline underline-offset-2">Cancel leave</button>}</div>}

          {/* Row 3: Filter Chips (1 line, scrollable, fade right, counts ONLY here) */}
          {!isHolidayDay && (
          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pr-4 [mask-image:linear-gradient(to_right,black_92%,transparent)]"
            role="tablist"
            aria-label="Filter employees by status"
          >
            {FILTER_TABS.map((tab) => {
              const count =
                tab.key === "all" ? summary.total : summary[tab.key] ?? 0;
              const active = activeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveFilter(tab.key);
                    setFocusedIndex(0);
                  }}
                  className={cn(
                    "h-8 px-3 rounded-lg text-xs font-medium whitespace-nowrap inline-flex items-center gap-1 border transition-colors shrink-0",
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-muted-foreground border-border hover:text-foreground"
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "text-[11px] tabular-nums",
                      active ? "text-primary-foreground/85" : "text-muted-foreground"
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          )}
      </section>

      {/* DESKTOP ONE-ROW TOOLBAR (>= 1024px) */}
      <section className="hidden lg:flex lg:items-center lg:justify-between lg:gap-3 sticky top-14 z-20 -mx-8 px-8 py-3 bg-card border-b border-border shadow-sticky">
        <div className="flex items-center gap-3 min-w-0">
            {/* Date Nav */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedDate((d) => subDays(d, 1))}
                aria-label="Previous day"
                className="h-9 w-8 rounded-lg border border-border bg-background hover:bg-muted flex items-center justify-center"
              >
                <ChevronLeft className="size-4" />
              </button>
              <DatePickerField
                open={datePickerOpen}
                onOpenChange={setDatePickerOpen}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                leaves={companyLeaves}
                trigger={
                  <button
                    type="button"
                    className="h-9 px-2.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-medium text-foreground inline-flex items-center gap-1.5"
                  >
                    <CalendarIcon className="size-3.5 text-muted-foreground" />
                    <span>{format(selectedDate, "EEE, d MMM")}</span>
                  </button>
                }
              />
              <button
                type="button"
                onClick={() => setSelectedDate((d) => addDays(d, 1))}
                aria-label="Next day"
                className="h-9 w-8 rounded-lg border border-border bg-background hover:bg-muted flex items-center justify-center"
              >
                <ChevronRight className="size-4" />
              </button>
              {!isSelectedToday && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(new Date())}
                  className="h-9 px-2.5 rounded-lg bg-primary/10 text-primary text-xs font-medium"
                >
                  Today
                </button>
              )}
            </div>

            {/* Search */}
            <div className="relative w-52 shrink-0">
              <Search className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name, phone, or Thari number"
                aria-label="Search employees"
                className="w-full h-9 pl-8 pr-2.5 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            {/* Filter Chips */}
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {FILTER_TABS.map((tab) => {
                const count =
                  tab.key === "all" ? summary.total : summary[tab.key] ?? 0;
                const active = activeFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setActiveFilter(tab.key);
                      setFocusedIndex(0);
                    }}
                    className={cn(
                      "h-8 px-2.5 rounded-lg text-xs font-medium whitespace-nowrap inline-flex items-center gap-1 border transition-colors",
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover:text-foreground"
                    )}
                  >
                    <span>{tab.label}</span>
                    <span className="text-[11px] opacity-80">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                setSortBy((prev) =>
                  prev === "thari"
                    ? "az"
                    : prev === "az"
                      ? "unmarked"
                      : "thari"
                )
              }
              title={
                sortBy === "thari"
                  ? "Sort: Thari No. (1 to 9)"
                  : sortBy === "az"
                    ? "Sort: Name A-Z"
                    : "Sort: Unmarked first"
              }
              className={cn(
                "h-9 w-9 rounded-lg border flex items-center justify-center transition-colors",
                sortBy !== "thari"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-background hover:bg-muted text-muted-foreground"
              )}
            >
              <ArrowUpDown className="size-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setAddEmployeeOpen(true)}
              className="h-9 px-2.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-medium text-foreground inline-flex items-center gap-1"
            >
              <Plus className="size-3.5" />
              <span>Add</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmMarkAllOpen(true)}
              disabled={isLeaveLocked}
              className="h-9 px-2.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-medium text-foreground inline-flex items-center gap-1"
            >
              <CheckCheck className="size-3.5 text-present-text" />
              <span>Mark All</span>
            </button>

            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              title="Keyboard Shortcuts"
              className="h-9 w-9 rounded-lg border border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center"
            >
              <Keyboard className="size-3.5" />
            </button>

            {unsavedCount > 0 && !isHolidayDay && (
              <>
                <button
                  type="button"
                  onClick={handleDiscardDateDraft}
                  className="h-9 px-2.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-medium text-muted-foreground"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={handleSaveAttendance}
                  className="h-9 px-3 rounded-lg bg-primary hover:bg-primary-dark text-primary-foreground text-xs font-medium"
                >
                  Save ({unsavedCount})
                </button>
              </>
            )}
          </div>
        </section>
        {isLeavesLoading && <div className="hidden lg:block rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">Loading company leaves…</div>}
        {isLeavesError && <div className="hidden lg:block rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-1.5 text-xs text-foreground">Could not load company leaves. Refresh and try again.</div>}
        {isHolidayDay && <div className="hidden lg:flex rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-foreground items-center justify-between gap-3"><span>Company Leave: {holidayReason}</span>{isAdmin && <button type="button" onClick={cancelCompanyLeave} className="shrink-0 text-primary underline underline-offset-2">Cancel leave</button>}</div>}

      {/* Multi-select Bulk Toolbar */}
      {selectionMode && (
        <div className="rounded-xl border border-border bg-card px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-primary">
            {selectedIds.size} selected
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={selectedIds.size === 0}
              onClick={() => handleBulkSelectedStatus("present")}
              className="h-8 px-2.5 rounded-lg bg-present text-primary-foreground text-xs font-medium disabled:opacity-40"
            >
              Present
            </button>
            <button
              type="button"
              disabled={selectedIds.size === 0}
              onClick={() => handleBulkSelectedStatus("absent")}
              className="h-8 px-2.5 rounded-lg bg-absent text-primary-foreground text-xs font-medium disabled:opacity-40"
            >
              Absent
            </button>
            <button
              type="button"
              onClick={clearSelection}
              aria-label="Clear selection"
              className="h-8 px-2 rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground inline-flex items-center"
            >
              <X className="size-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Employee List / Desktop Table */}
      <div className="mt-3 lg:mt-0">
      {isAttendanceLoading ? (
        <ListSkeleton count={6} />
      ) : isAttendanceError ? (
        <EmptyState
          icon={AlertTriangle}
          title="Could not load attendance"
          description="Check your connection and try again."
          action={
            <button
              type="button"
              onClick={() => refetchAttendance()}
              className="h-10 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-medium"
            >
              Retry
            </button>
          }
        />
      ) : filteredEmployees.length === 0 ? (
        <EmptyState
          icon={Users}
          title={
            activeEmployees.length === 0
              ? "No active employees"
              : "No employees match"
          }
          description={
            activeEmployees.length === 0
              ? "Add an employee to start marking attendance."
              : "Try adjusting your search or status filter."
          }
          action={
            activeEmployees.length === 0 ? (
              <button
                type="button"
                onClick={() => setAddEmployeeOpen(true)}
                className="h-10 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Plus className="size-4" />
                <span>Add Employee</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setActiveFilter("all");
                }}
                className="h-10 px-4 rounded-lg border border-border bg-background text-xs font-medium text-foreground"
              >
                Reset Filters
              </button>
            )
          }
        />
      ) : isDesktop ? (
        <DesktopAttendanceTable
          employees={filteredEmployees}
          recordsMap={currentRecordsMap}
          disabled={isLeaveLocked}
          focusedIndex={focusedIndex}
          selectedIds={selectedIds}
          allVisibleSelected={allVisibleSelected}
          isHalfOpenFromShortcut={shortcutHalfOpen}
          onClearHalfShortcut={() => setShortcutHalfOpen(false)}
          onFocusRow={setFocusedIndex}
          onToggleRowSelect={handleToggleRowSelect}
          onToggleSelectAllVisible={handleToggleSelectAllVisible}
          onToggleStatus={handleToggleStatus}
          onSetHalfDay={handleSetHalfDay}
          onInlineNoteChange={handleSaveNote}
          onOpenNoteDrawer={setNoteEmployeeId}
          onClearRecord={handleClearRecord}
          registerNoteInput={registerNoteInput}
        />
      ) : (
        <MobileAttendanceList
          employees={filteredEmployees}
          recordsMap={currentRecordsMap}
          disabled={isLeaveLocked}
          isTablet={isTablet}
          swipeEnabled={!isDesktop}
          selectionMode={selectionMode}
          selectedIds={selectedIds}
          onToggleStatus={handleToggleStatus}
          onSetHalfDay={handleSetHalfDay}
          onSwipeMark={handleSwipeMark}
          onOpenNote={setNoteEmployeeId}
          onToggleRowSelect={handleToggleRowSelect}
          onStartSelectionMode={handleStartSelectionMode}
        />
      )}
      </div>

      {/* Mobile/Tablet Slim 56px Bottom Save Bar */}
      {unsavedCount > 0 && !isHolidayDay && (
        <div className="lg:hidden fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 h-14 bg-card border-t border-border shadow-sticky px-4 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-foreground truncate">
            {unsavedCount} unsaved {unsavedCount === 1 ? "change" : "changes"}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDiscardDateDraft}
              className="h-9 px-3 rounded-lg border border-border bg-background hover:bg-muted text-xs font-medium text-foreground"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={handleSaveAttendance}
              className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-dark text-primary-foreground text-xs font-medium"
            >
              Save
            </button>
          </div>
        </div>
      )}

      {/* Per-person Note Drawer */}
      <NoteDrawer
        open={Boolean(noteEmployeeId)}
        onOpenChange={(open) => {
          if (!open) setNoteEmployeeId(null);
        }}
        employee={noteEmployee}
        initialNote={
          noteEmployee ? currentRecordsMap[noteEmployee.id]?.note || "" : ""
        }
        onSave={handleSaveNote}
      />

      {/* Quick Add Employee Modal */}
      <EmployeeFormModal
        open={addEmployeeOpen}
        onOpenChange={setAddEmployeeOpen}
      />

      {/* Mark All Present Confirmation Dialog */}
      <Dialog open={confirmMarkAllOpen} onOpenChange={setConfirmMarkAllOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark All Present?</DialogTitle>
            <DialogDescription>
              This will mark all {activeEmployees.length} active employees as
              Present for {format(selectedDate, "EEE, d MMM yyyy")} and
              overwrite existing status marks on this date.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setConfirmMarkAllOpen(false)}
              className="h-10 px-3.5 rounded-lg border border-border bg-background hover:bg-muted text-sm font-medium text-foreground"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleMarkAllPresentConfirmed}
              className="h-10 px-4 rounded-lg bg-primary hover:bg-primary-dark text-primary-foreground text-sm font-medium"
            >
              Confirm Mark All
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Unsaved Changes Navigation Warning Dialog */}
      <Dialog
        open={blocker.state === "blocked"}
        onOpenChange={(open) => {
          if (!open && blocker.state === "blocked") blocker.reset();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Unsaved Attendance Changes</DialogTitle>
            <DialogDescription>
              You have unsaved changes. Your draft is saved locally, or you can
              save before leaving.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button
              type="button"
              onClick={() => blocker.reset?.()}
              className="h-10 px-3.5 rounded-lg border border-border bg-background hover:bg-muted text-sm font-medium text-foreground"
            >
              Stay
            </button>
            <button
              type="button"
              onClick={() => blocker.proceed?.()}
              className="h-10 px-4 rounded-lg bg-absent text-primary-foreground text-sm font-medium"
            >
              Leave Anyway
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ShortcutsDialog
        open={shortcutsOpen}
        onOpenChange={setShortcutsOpen}
      />

      <ManageHolidaysSheet
        open={manageHolidaysOpen}
        onOpenChange={setManageHolidaysOpen}
        onHolidaysChanged={() => {
          refetchLeaves();
          queryClient.invalidateQueries({ queryKey: ["reports"] });
        }}
      />
    </div>
  );
}
