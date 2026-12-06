import { Check, Clock } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { HALF_DAY_OPTIONS } from "@/data/mock";
import { cn } from "@/lib/utils";

export function HalfDayPopover({
  open,
  onOpenChange,
  halfDayType,
  isHalfSelected,
  onSelectHalfDay,
  onSwitchToPresent,
  trigger,
}) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger render={trigger} />
      <PopoverContent align="end" className="w-52 p-2 space-y-1.5">
        <p className="px-2 pt-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Select Half Day
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {HALF_DAY_OPTIONS.map((opt) => {
            const active = isHalfSelected && halfDayType === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  onSelectHalfDay(opt.key);
                  onOpenChange(false);
                }}
                className={cn(
                  "min-h-11 px-2.5 rounded-xl border text-xs font-semibold transition-colors flex items-center justify-center gap-1",
                  active
                    ? "bg-half text-primary-foreground border-half"
                    : "bg-half-soft/60 text-half border-half/30 hover:bg-half-soft"
                )}
              >
                <Clock className="size-3.5 shrink-0" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {isHalfSelected && onSwitchToPresent && (
          <button
            type="button"
            onClick={() => {
              onSwitchToPresent();
              onOpenChange(false);
            }}
            className="w-full min-h-10 px-2.5 rounded-xl border border-present/30 bg-present-soft/60 hover:bg-present-soft text-present text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Check className="size-3.5 shrink-0" />
            <span>Switch to Present (Full)</span>
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}
