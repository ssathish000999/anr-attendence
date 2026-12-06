import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function DeleteEmployeeDialog({
  open,
  onOpenChange,
  employee,
  onConfirmDelete,
  onDeactivateInstead,
}) {
  if (!employee) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {employee.name}?</DialogTitle>
          <DialogDescription>
            Delete {employee.name}? Their attendance history will also be
            removed. You can deactivate them instead to hide them from daily
            attendance while keeping past reports.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-wrap">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-10 px-3.5 rounded-lg border border-border bg-background hover:bg-muted text-sm font-medium text-foreground"
          >
            Cancel
          </button>
          {employee.isActive !== false && onDeactivateInstead && (
            <button
              type="button"
              onClick={() => {
                onDeactivateInstead(employee);
                onOpenChange(false);
              }}
              className="h-10 px-3.5 rounded-lg border border-border bg-secondary hover:bg-muted text-sm font-medium text-foreground"
            >
              Deactivate
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onConfirmDelete(employee);
              onOpenChange(false);
            }}
            className="h-10 px-4 rounded-lg bg-absent text-primary-foreground text-sm font-medium"
          >
            Delete
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
