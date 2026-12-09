import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useEmployees, validateLoomNumber } from "@/context/EmployeesContext";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils";

function LoomEditBody({ employee, onClose }) {
  const { employees, updateEmployee } = useEmployees();
  const [value, setValue] = useState(employee.loomNumber || "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      const clean = value.trim().toUpperCase();
      if (!clean) {
        setError("");
        return;
      }
      const err = validateLoomNumber(clean, employees, employee.id, false);
      setError(err);
    }, 250);
    return () => clearTimeout(timer);
  }, [value, employees, employee.id]);

  const handleSave = async (e) => {
    e.preventDefault();
    const clean = value.trim().toUpperCase();
    const err = validateLoomNumber(clean, employees, employee.id, false);
    if (err) {
      setError(err);
      return;
    }

    setSaving(true);
    const res = await updateEmployee(employee.id, {
      loomNumber: clean,
      name: employee.name,
      phone: employee.phone || null,
      address: employee.address || "",
    });
    setSaving(false);

    if (!res.ok) {
      setError(res.errors?.loomNumber || "Failed to update Thari Number");
      return;
    }

    toast.success(
      clean
        ? `Updated ${employee.name} to Thari ${clean}`
        : `Cleared Thari Number for ${employee.name}`
    );
    onClose();
  };

  return (
    <form onSubmit={handleSave} className="space-y-3">
      <div className="space-y-1">
        <label
          htmlFor={`loom-edit-${employee.id}`}
          className="block text-xs font-medium text-foreground"
        >
          Thari Number ({employee.name})
        </label>
        <input
          id={`loom-edit-${employee.id}`}
          type="text"
          inputMode="text"
          maxLength={6}
          autoFocus
          value={value}
          onChange={(e) => {
            setValue(e.target.value.toUpperCase());
            if (error) setError("");
          }}
          placeholder="e.g., 12 or A-1"
          className={cn(
            "w-full h-11 rounded-lg border bg-background px-3 text-sm uppercase text-foreground placeholder:text-muted-foreground placeholder:normal-case focus:outline-none focus:ring-2 focus:ring-ring",
            error ? "border-absent" : "border-border"
          )}
        />
        {error && <p className="text-xs text-absent-text">{error}</p>}
      </div>

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="h-10 px-3.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-medium text-foreground"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving || Boolean(error)}
          className="h-10 px-4 rounded-lg bg-primary hover:bg-primary-dark text-primary-foreground text-xs font-medium disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );
}

export function LoomEditPopover({ employee, open, onOpenChange, trigger }) {
  const isTabletOrDesktop = useMediaQuery("(min-width: 768px)");

  if (isTabletOrDesktop) {
    return (
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger render={trigger} />
        <PopoverContent align="start" className="w-64 p-3">
          {open && (
            <LoomEditBody
              employee={employee}
              onClose={() => onOpenChange(false)}
            />
          )}
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerTrigger render={trigger} />
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Edit Thari Number</DrawerTitle>
          <DrawerDescription>{employee.name}</DrawerDescription>
        </DrawerHeader>
        {open && (
          <LoomEditBody
            employee={employee}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DrawerContent>
    </Drawer>
  );
}
