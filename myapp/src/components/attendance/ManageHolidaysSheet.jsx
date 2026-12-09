import { useState } from "react";
import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { Calendar as CalendarIcon, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { apiClient, getApiErrorMessage } from "@/api/client";

export function ManageHolidaysSheet({ open, onOpenChange, onHolidaysChanged }) {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [conflictDates, setConflictDates] = useState(null);

  const submit = async (confirmAttendance = false) => {
    if (!fromDate || !reason.trim()) {
      toast.error("From date and reason are required");
      return;
    }
    if (toDate && toDate < fromDate) {
      toast.error("To date must be on or after from date");
      return;
    }
    setSaving(true);
    try {
      const res = await apiClient.post("/company-leaves", {
        fromDate,
        toDate: toDate || undefined,
        reason: reason.trim(),
        confirmAttendance,
      });
      const count = res.data.data.createdCount;
      toast.success(count ? `Company leave declared for ${count} ${count === 1 ? "day" : "days"}` : "Those dates already have company leave");
      setFromDate("");
      setToDate("");
      setReason("");
      setConflictDates(null);
      onHolidaysChanged?.();
    } catch (err) {
      if (err?.response?.status === 409 && err?.response?.data?.data?.hasAttendance) {
        setConflictDates(err.response.data.data.datesWithAttendance || []);
      } else {
        toast.error(getApiErrorMessage(err, "Failed to declare company leave"));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <BaseDrawer.Root open={open} onOpenChange={onOpenChange} swipeDirection="down">
      <BaseDrawer.Portal>
        <BaseDrawer.Backdrop className="fixed inset-0 z-50 bg-foreground/35 transition-opacity duration-200 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0" />
        <BaseDrawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
          <BaseDrawer.Popup className="w-full max-w-lg max-h-[88vh] overflow-y-auto bg-card text-card-foreground border-t border-border rounded-t-[16px] p-4 pb-safe shadow-sticky outline-none transition-transform duration-200 ease-out data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-muted" />
            <div className="flex items-center justify-between mb-4">
              <BaseDrawer.Title className="text-base font-semibold text-foreground flex items-center gap-2">
                <CalendarIcon className="size-4 text-primary" /> Declare Company Leave
              </BaseDrawer.Title>
              <button type="button" onClick={() => onOpenChange(false)} aria-label="Close" className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted"><X className="size-4" /></button>
            </div>
            <div className="rounded-xl border border-border bg-background p-3 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-muted-foreground">From date<input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setConflictDates(null); }} className="mt-1 w-full h-10 rounded-lg border border-border bg-card px-2.5 text-sm text-foreground" /></label>
                <label className="text-[11px] text-muted-foreground">To date (optional)<input type="date" value={toDate} min={fromDate || undefined} onChange={(e) => { setToDate(e.target.value); setConflictDates(null); }} className="mt-1 w-full h-10 rounded-lg border border-border bg-card px-2.5 text-sm text-foreground" /></label>
              </div>
              <label className="block text-[11px] text-muted-foreground">Reason<input type="text" value={reason} maxLength={150} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Diwali, Pongal" className="mt-1 w-full h-10 rounded-lg border border-border bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground" /></label>
              <div className="text-right text-[11px] text-muted-foreground">{reason.length}/150</div>
              {conflictDates?.length > 0 && <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs text-foreground space-y-2"><p className="font-medium">Attendance is already marked for {conflictDates.join(", ")}. Declare leave anyway?</p><div className="flex gap-2"><button type="button" disabled={saving} onClick={() => submit(true)} className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-medium">Confirm leave</button><button type="button" onClick={() => setConflictDates(null)} className="h-8 px-3 rounded-lg border border-border text-xs font-medium">Go back</button></div></div>}
              {!conflictDates && <button type="button" disabled={saving} onClick={() => submit()} className="w-full h-10 rounded-lg bg-primary text-primary-foreground text-sm font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-60"><Plus className="size-4" />{saving ? "Saving..." : "Declare Company Leave"}</button>}
            </div>
          </BaseDrawer.Popup>
        </BaseDrawer.Viewport>
      </BaseDrawer.Portal>
    </BaseDrawer.Root>
  );
}
