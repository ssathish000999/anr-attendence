import { useState } from "react";
import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { Calendar as CalendarIcon, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { apiClient, getApiErrorMessage } from "@/api/client";

export function ManageHolidaysSheet({
  open,
  onOpenChange,
  holidays = [],
  sundayHolidayEnabled = true,
  onToggleSundayHoliday,
  onHolidaysChanged,
}) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isRange, setIsRange] = useState(false);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [conflictDates, setConflictDates] = useState(null);

  const [editingId, setEditingId] = useState(null);
  const [editDate, setEditDate] = useState("");
  const [editReason, setEditReason] = useState("");

  const resetForm = () => {
    setStartDate("");
    setEndDate("");
    setReason("");
    setConflictDates(null);
  };

  const handleAdd = async (confirmOverwrite = false) => {
    if (!startDate || !reason.trim()) {
      toast.error("Date and reason are required");
      return;
    }
    setSaving(true);
    try {
      await apiClient.post("/holidays", {
        startDate,
        endDate: isRange && endDate ? endDate : startDate,
        reason: reason.trim(),
        confirmOverwrite,
      });
      toast.success("Holiday saved");
      resetForm();
      onHolidaysChanged?.();
    } catch (err) {
      if (err?.response?.status === 409 && err?.response?.data?.data?.hasAttendance) {
        setConflictDates(err.response.data.data.datesWithAttendance || []);
      } else {
        toast.error(getApiErrorMessage(err, "Failed to save holiday"));
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (id) => {
    if (!editDate || !editReason.trim()) {
      toast.error("Date and reason are required");
      return;
    }
    setSaving(true);
    try {
      await apiClient.patch(`/holidays/${id}`, {
        date: editDate,
        reason: editReason.trim(),
      });
      toast.success("Holiday updated");
      setEditingId(null);
      onHolidaysChanged?.();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update holiday"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setSaving(true);
    try {
      await apiClient.delete(`/holidays/${id}`);
      toast.success("Holiday deleted");
      onHolidaysChanged?.();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to delete holiday"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <BaseDrawer.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setConflictDates(null);
          setEditingId(null);
        }
        onOpenChange(next);
      }}
      swipeDirection="down"
    >
      <BaseDrawer.Portal>
        <BaseDrawer.Backdrop className="fixed inset-0 z-50 bg-foreground/35 transition-opacity duration-200 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0" />
        <BaseDrawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
          <BaseDrawer.Popup className="w-full max-w-lg max-h-[88vh] overflow-y-auto bg-card text-card-foreground border-t border-border rounded-t-[16px] p-4 pb-safe shadow-sticky outline-none transition-transform duration-200 ease-out data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-muted" />
            <div className="flex items-center justify-between mb-4">
              <BaseDrawer.Title className="text-base font-semibold text-foreground flex items-center gap-2">
                <CalendarIcon className="size-4 text-primary" />
                Manage Holidays
              </BaseDrawer.Title>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2.5 mb-4">
              <div>
                <p className="text-sm font-medium text-foreground">
                  Sunday Auto-Holiday
                </p>
                <p className="text-xs text-muted-foreground">
                  Automatically treat all Sundays as holidays
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={sundayHolidayEnabled}
                onClick={() => onToggleSundayHoliday?.(!sundayHolidayEnabled)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  sundayHolidayEnabled ? "bg-primary" : "bg-muted"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow transition ${
                    sundayHolidayEnabled ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="rounded-xl border border-border bg-background p-3 space-y-3 mb-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Add Holiday
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isRange}
                    onChange={(e) => {
                      setIsRange(e.target.checked);
                      if (!e.target.checked) setEndDate("");
                    }}
                    className="size-3.5 rounded border-border accent-primary"
                  />
                  Date range
                </label>
              </div>

              <div className={`grid gap-2 ${isRange ? "grid-cols-2" : "grid-cols-1"}`}>
                <div>
                  <label className="block text-[11px] text-muted-foreground mb-1">
                    {isRange ? "Start Date" : "Date"}
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      setConflictDates(null);
                    }}
                    className="w-full h-10 rounded-lg border border-border bg-card px-2.5 text-sm text-foreground"
                  />
                </div>
                {isRange && (
                  <div>
                    <label className="block text-[11px] text-muted-foreground mb-1">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      min={startDate || undefined}
                      onChange={(e) => {
                        setEndDate(e.target.value);
                        setConflictDates(null);
                      }}
                      className="w-full h-10 rounded-lg border border-border bg-card px-2.5 text-sm text-foreground"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] text-muted-foreground mb-1">
                  Reason
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Diwali, Pongal, Independence Day"
                  maxLength={120}
                  className="w-full h-10 rounded-lg border border-border bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground"
                />
              </div>

              {conflictDates && conflictDates.length > 0 && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs text-foreground space-y-2">
                  <p className="font-medium">
                    Attendance records already exist for: {conflictDates.join(", ")}.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleAdd(true)}
                      className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-medium"
                    >
                      Confirm & Add Holiday
                    </button>
                    <button
                      type="button"
                      onClick={() => setConflictDates(null)}
                      className="h-8 px-3 rounded-lg border border-border text-xs font-medium"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {!conflictDates && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleAdd(false)}
                  className="w-full h-10 rounded-lg bg-primary text-primary-foreground text-sm font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  <Plus className="size-4" />
                  {saving ? "Saving..." : "Add Holiday"}
                </button>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Saved Holidays ({holidays.length})
              </p>
              {holidays.length === 0 ? (
                <p className="text-xs text-muted-foreground py-3 text-center">
                  No custom holidays added yet.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {holidays.map((h) => (
                    <div
                      key={h.id}
                      className="rounded-lg border border-border bg-background px-3 py-2 flex items-center justify-between gap-2"
                    >
                      {editingId === h.id ? (
                        <div className="flex-1 flex flex-col gap-2">
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="date"
                              value={editDate}
                              onChange={(e) => setEditDate(e.target.value)}
                              className="h-8 rounded border border-border bg-card px-2 text-xs text-foreground"
                            />
                            <input
                              type="text"
                              value={editReason}
                              onChange={(e) => setEditReason(e.target.value)}
                              maxLength={120}
                              className="h-8 rounded border border-border bg-card px-2 text-xs text-foreground"
                            />
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleSaveEdit(h.id)}
                              className="h-7 px-2.5 rounded bg-primary text-primary-foreground text-xs font-medium"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="h-7 px-2.5 rounded border border-border text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-foreground truncate">
                              {h.reason}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {h.date}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(h.id);
                                setEditDate(h.date);
                                setEditReason(h.reason);
                              }}
                              aria-label="Edit holiday"
                              className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted"
                            >
                              <Pencil className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleDelete(h.id)}
                              aria-label="Delete holiday"
                              className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-muted"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </BaseDrawer.Popup>
        </BaseDrawer.Viewport>
      </BaseDrawer.Portal>
    </BaseDrawer.Root>
  );
}
