import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon = Inbox,
  title = "Nothing here yet",
  description = "No records matched your current view.",
  action,
  className,
}) {
  return (
    <div
      className={cn(
        "rounded-xl bg-card border border-border p-8 text-center flex flex-col items-center justify-center",
        className
      )}
    >
      <div className="size-11 rounded-lg bg-muted text-muted-foreground flex items-center justify-center mb-3">
        <Icon className="size-5" />
      </div>
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="text-xs text-muted-foreground mt-1 max-w-xs">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
