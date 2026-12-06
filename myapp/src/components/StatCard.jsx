import { cn } from "@/lib/utils";

const TONE_MAP = {
  primary: {
    badge: "bg-primary/10 text-primary",
    value: "text-foreground",
  },
  accent: {
    badge: "bg-accent/12 text-accent",
    value: "text-foreground",
  },
  present: {
    badge: "bg-present-soft text-present-text",
    value: "text-present-text",
  },
  half: {
    badge: "bg-half-soft text-half-text",
    value: "text-half-text",
  },
  leave: {
    badge: "bg-leave-soft text-leave-text",
    value: "text-leave-text",
  },
  absent: {
    badge: "bg-absent-soft text-absent-text",
    value: "text-absent-text",
  },
};

export function StatCard({
  icon: Icon,
  number,
  label,
  tone = "primary",
  className,
}) {
  const styles = TONE_MAP[tone] || TONE_MAP.primary;

  return (
    <div
      className={cn(
        "h-full rounded-xl bg-card border border-border p-4 flex items-center gap-3",
        className
      )}
    >
      <div
        className={cn(
          "size-10 rounded-lg flex items-center justify-center shrink-0",
          styles.badge
        )}
      >
        {Icon && <Icon className="size-4" />}
      </div>
      <div className="min-w-0">
        <p
          className={cn(
            "text-xl font-semibold leading-tight tracking-tight",
            styles.value
          )}
        >
          {number}
        </p>
        <p className="text-xs text-muted-foreground truncate mt-0.5">
          {label}
        </p>
      </div>
    </div>
  );
}
