import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import {
  getNextFreeLoomNumber,
  useEmployees,
  validateLoomNumber,
} from "@/context/EmployeesContext";
import { cn } from "@/lib/utils";

function EmployeeFormBody({ editingEmployee, onClose, onSaved }) {
  const { employees, addEmployee, updateEmployee } = useEmployees();
  const isEdit = Boolean(editingEmployee);
  const loomInputRef = useRef(null);

  const [loomNumber, setLoomNumber] = useState(
    editingEmployee?.loomNumber || ""
  );
  const [name, setName] = useState(editingEmployee?.name || "");
  const [phone, setPhone] = useState(editingEmployee?.phone || "");
  const [address, setAddress] = useState(editingEmployee?.address || "");
  const [errors, setErrors] = useState({});

  // Debounced 300ms live duplicate check for Thari Number
  useEffect(() => {
    const timer = setTimeout(() => {
      const clean = loomNumber.trim().toUpperCase();
      if (!clean) return;
      const err = validateLoomNumber(
        clean,
        employees,
        editingEmployee?.id || null,
        false
      );
      setErrors((prev) => {
        if (prev.loomNumber === (err || undefined)) return prev;
        return { ...prev, loomNumber: err || undefined };
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [loomNumber, employees, editingEmployee]);

  const submitForm = async (keepOpen) => {
    const payload = { loomNumber, name, phone, address };
    const result = isEdit
      ? await updateEmployee(editingEmployee.id, payload)
      : await addEmployee(payload);

    if (!result.ok) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    toast.success(
      isEdit
        ? `Updated ${result.employee.name}`
        : `Added ${result.employee.name}`
    );
    onSaved?.(result.employee);

    if (!isEdit && keepOpen) {
      const nextNum = getNextFreeLoomNumber([result.employee, ...employees]);
      setLoomNumber(nextNum);
      setName("");
      setPhone("");
      setAddress("");
      setTimeout(() => loomInputRef.current?.focus(), 0);
    } else {
      onClose();
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    submitForm(false);
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4">
      <div className="space-y-1">
        <label
          htmlFor="emp-loom-input"
          className="block text-xs font-medium text-foreground"
        >
          Thari Number {!isEdit && <span className="text-absent-text">*</span>}
        </label>
        <input
          ref={loomInputRef}
          id="emp-loom-input"
          type="text"
          inputMode="text"
          autoFocus
          maxLength={6}
          value={loomNumber}
          onChange={(e) => {
            setLoomNumber(e.target.value.toUpperCase());
            if (errors.loomNumber) {
              setErrors((prev) => ({ ...prev, loomNumber: undefined }));
            }
          }}
          placeholder="e.g., 12 or A-1"
          className={cn(
            "w-full h-11 rounded-lg border bg-background px-3 text-sm uppercase text-foreground placeholder:text-muted-foreground placeholder:normal-case focus:outline-none focus:ring-2 focus:ring-ring",
            errors.loomNumber ? "border-absent" : "border-border"
          )}
        />
        {errors.loomNumber && (
          <p className="text-xs text-absent-text">{errors.loomNumber}</p>
        )}
      </div>

      <div className="space-y-1">
        <label
          htmlFor="emp-name-input"
          className="block text-xs font-medium text-foreground"
        >
          Name <span className="text-absent-text">*</span>
        </label>
        <input
          id="emp-name-input"
          type="text"
          maxLength={60}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
          }}
          placeholder="e.g., Ravi Kumar"
          className={cn(
            "w-full h-11 rounded-lg border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring",
            errors.name ? "border-absent" : "border-border"
          )}
        />
        {errors.name && (
          <p className="text-xs text-absent-text">{errors.name}</p>
        )}
      </div>

      <div className="space-y-1">
        <label
          htmlFor="emp-phone-input"
          className="block text-xs font-medium text-foreground"
        >
          Phone Number <span className="text-absent-text">*</span>
        </label>
        <input
          id="emp-phone-input"
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            if (errors.phone)
              setErrors((prev) => ({ ...prev, phone: undefined }));
          }}
          placeholder="10-digit number (e.g., 9840111223 or +91 ...)"
          className={cn(
            "w-full h-11 rounded-lg border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring",
            errors.phone ? "border-absent" : "border-border"
          )}
        />
        {errors.phone && (
          <p className="text-xs text-absent-text">{errors.phone}</p>
        )}
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label
            htmlFor="emp-address-input"
            className="block text-xs font-medium text-foreground"
          >
            Address
          </label>
          <span className="text-[11px] text-muted-foreground">
            {address.length} / 150
          </span>
        </div>
        <textarea
          id="emp-address-input"
          rows={3}
          maxLength={150}
          value={address}
          onChange={(e) => {
            setAddress(e.target.value);
            if (errors.address)
              setErrors((prev) => ({ ...prev, address: undefined }));
          }}
          placeholder="Optional street, area, city"
          className={cn(
            "w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none",
            errors.address ? "border-absent" : "border-border"
          )}
        />
        {errors.address && (
          <p className="text-xs text-absent-text">{errors.address}</p>
        )}
      </div>

      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="h-11 px-4 rounded-lg border border-border bg-background hover:bg-muted text-sm font-medium text-foreground transition-colors"
        >
          Cancel
        </button>

        {!isEdit && (
          <button
            type="button"
            onClick={() => submitForm(true)}
            className="h-11 px-4 rounded-lg border border-border bg-secondary hover:bg-muted text-sm font-medium text-foreground transition-colors"
          >
            Save &amp; Add Another
          </button>
        )}

        <button
          type="submit"
          className="h-11 px-4 rounded-lg bg-primary hover:bg-primary-dark text-primary-foreground text-sm font-medium transition-colors"
        >
          Save
        </button>
      </div>
    </form>
  );
}

export function EmployeeFormModal({
  open,
  onOpenChange,
  editingEmployee = null,
  onSaved,
}) {
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const isEdit = Boolean(editingEmployee);
  const title = isEdit ? "Edit Employee" : "Add Employee";
  const description = isEdit
    ? "Update employee thari number, name, phone, or address."
    : "Enter thari number, name, 10-digit phone number, and optional address.";

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          {open && (
            <div className="mt-4">
              <EmployeeFormBody
                key={editingEmployee?.id || "new"}
                editingEmployee={editingEmployee}
                onClose={() => onOpenChange(false)}
                onSaved={onSaved}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription>{description}</DrawerDescription>
        </DrawerHeader>
        {open && (
          <EmployeeFormBody
            key={editingEmployee?.id || "new"}
            editingEmployee={editingEmployee}
            onClose={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        )}
      </DrawerContent>
    </Drawer>
  );
}
