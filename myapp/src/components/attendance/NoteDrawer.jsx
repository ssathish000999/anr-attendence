import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

const MAX_NOTE_LENGTH = 200;

function NoteDrawerForm({ employee, initialNote, onOpenChange, onSave }) {
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const normalizedInitial = (initialNote || "").trim();
  const [text, setText] = useState(initialNote || "");

  const trimmed = text.trim();
  const isUnchanged = trimmed === normalizedInitial;
  const canClear = text.length > 0 || normalizedInitial.length > 0;

  const commitSave = () => {
    if (!employee || isUnchanged) return;
    onSave(employee.id, trimmed);
    toast.success(trimmed ? "Note saved" : "Note removed");
    onOpenChange(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    commitSave();
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      commitSave();
    }
  };

  const handleClear = () => {
    setText("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col flex-1 min-h-0"
    >
      <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-1.5">
        <label
          htmlFor="attendance-note-input"
          className="text-xs font-medium text-foreground"
        >
          Note
        </label>
        <textarea
          id="attendance-note-input"
          rows={4}
          autoFocus={isDesktop}
          maxLength={MAX_NOTE_LENGTH}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Add an optional note..."
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
        />
        <div className="flex justify-end text-[11px] text-muted-foreground">
          <span>
            {text.length} / {MAX_NOTE_LENGTH}
          </span>
        </div>
      </div>

      <div className="shrink-0 p-4 pb-safe border-t border-border bg-card flex items-center gap-2">
        <button
          type="button"
          disabled={!canClear}
          onClick={handleClear}
          className="h-11 px-4 rounded-lg border border-border bg-secondary hover:bg-muted text-foreground text-sm font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <Trash2 className="size-4" />
          <span>Clear</span>
        </button>
        <button
          type="submit"
          disabled={isUnchanged}
          className="flex-1 h-11 px-4 rounded-lg bg-primary hover:bg-primary-dark text-primary-foreground text-sm font-medium disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          Save
        </button>
      </div>
    </form>
  );
}

export function NoteDrawer({
  open,
  onOpenChange,
  employee,
  initialNote = "",
  onSave,
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="p-0 max-h-[85dvh] flex flex-col">
        <DrawerHeader className="px-4 pt-4 mb-2 shrink-0">
          <DrawerTitle>Attendance Note</DrawerTitle>
          <DrawerDescription>
            {employee
              ? `${employee.name}${employee.phone ? ` • ${employee.phone}` : ""}`
              : "Add an optional note for this record"}
          </DrawerDescription>
        </DrawerHeader>

        {open && (
          <NoteDrawerForm
            key={`${employee?.id || "none"}-${initialNote}`}
            employee={employee}
            initialNote={initialNote}
            onOpenChange={onOpenChange}
            onSave={onSave}
          />
        )}
      </DrawerContent>
    </Drawer>
  );
}
