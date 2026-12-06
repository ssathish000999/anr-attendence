import { Check, X, Clock, CalendarOff } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUS_STYLE_MAP = {
  present: {
    icon: Check,
    active: "bg-present text-primary-foreground border-present shadow-sm",
    idle: "bg-present-soft/65 text-present border-present/30 hover:bg-present-soft",
  },
  absent: {
    icon: X,
    active: "bg-absent text-primary-foreground border-absent shadow-sm",
    idle: "bg-absent-soft/65 text-absent border-absent/30 hover:bg-absent-soft",
  },
  half: {
    icon: Clock,
    active: "bg-half text-primary-foreground border-half shadow-sm",
    idle: "bg-half-soft/65 text-half border-half/30 hover:bg-half-soft",
  },
  leave: {
    icon: CalendarOff,
    active: "bg-leave text-primary-foreground border-leave shadow-sm",
    idle: "bg-leave-soft/65 text-leave border-leave/30 hover:bg-leave-soft",
  },
};

export function StatusChip({
  status,
  selected = false,
  compact = false,
  onSelect,
  className,
  ariaLabel,
}) {
  const styles = STATUS_STYLE_MAP[status.colorToken] || STATUS_STYLE_MAP.present;
  const Icon = styles.icon;

  return (
    <button
      type="button"
      onClick={() => onSelect?.(status.key)}
      aria-pressed={selected}
      aria-label={ariaLabel || status.label}
      className={cn(
        "min-h-11 rounded-xl border font-semibold transition-all duration-150",
        "inline-flex items-center justify-center gap-1.5 select-none active:scale-[0.96]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        compact ? "min-w-11 px-2 text-xs" : "px-3 py-2 text-xs",
        selected ? styles.active : styles.idle,
        className
      )}
    >
      {compact ? (
        <span>{status.code}</span>
      ) : (
        <>
          <Icon className="size-3.5 shrink-0" />
          <span className="truncate">{status.shortLabel}</span>
        </>
      )}
    </button>
  );
}
