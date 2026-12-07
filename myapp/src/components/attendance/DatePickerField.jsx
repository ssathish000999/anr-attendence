import { subDays } from "date-fns";
import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useMediaQuery } from "@/hooks/useMediaQuery";

export function DatePickerField({
  open,
  onOpenChange,
  selectedDate,
  onSelectDate,
  trigger,
  holidays = [],
  sundayHolidayEnabled = true,
  onOpenManageHolidays,
}) {
  const isTabletOrDesktop = useMediaQuery("(min-width: 768px)");

  const holidayDates = holidays.map((h) => {
    const [y, m, d] = h.date.split("-").map(Number);
    return new Date(y, m - 1, d);
  });

  const calendarModifiers = {
    holiday: holidayDates,
    sunday: sundayHolidayEnabled ? (d) => d.getDay() === 0 : () => false,
  };

  const calendarModifiersClassNames = {
    holiday:
      "relative after:content-[''] after:absolute after:bottom-1 after:left-1/2 after:-translate-x-1/2 after:size-1.5 after:rounded-full after:bg-amber-500",
    sunday: "text-rose-500/75 dark:text-rose-400/75",
  };

  const footerContent = (
    <div className="mt-3 pt-3 border-t border-border flex items-center justify-between gap-2">
      <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-amber-500 inline-block" />
          Holiday
        </span>
        {sundayHolidayEnabled && (
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-rose-500/75 inline-block" />
            Sunday
          </span>
        )}
      </div>
      {onOpenManageHolidays && (
        <button
          type="button"
          onClick={() => {
            onOpenChange(false);
            onOpenManageHolidays();
          }}
          className="text-xs font-medium text-primary hover:underline"
        >
          Manage Holidays
        </button>
      )}
    </div>
  );

  const handlePick = (day) => {
    if (!day) return;
    onSelectDate(day);
    onOpenChange(false);
  };

  if (isTabletOrDesktop) {
    return (
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger render={trigger} />
        <PopoverContent
          side="bottom"
          align="start"
          collisionPadding={16}
          avoidCollisions
          className="w-[360px] p-4 z-50"
        >
          <Calendar
            variant="desktop"
            mode="single"
            selected={selectedDate}
            onSelect={handlePick}
            modifiers={calendarModifiers}
            modifiersClassNames={calendarModifiersClassNames}
          />
          {footerContent}
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <BaseDrawer.Root
      open={open}
      onOpenChange={onOpenChange}
      swipeDirection="down"
    >
      <BaseDrawer.Trigger render={trigger} />
      <BaseDrawer.Portal>
        <BaseDrawer.Backdrop className="fixed inset-0 z-50 bg-foreground/35 transition-opacity duration-200 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0" />
        <BaseDrawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
          <BaseDrawer.Popup className="w-full max-h-[85vh] overflow-y-auto bg-card text-card-foreground border-t border-border rounded-t-[16px] p-4 pb-safe shadow-sticky outline-none transition-transform duration-200 ease-out data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-muted" />
            <BaseDrawer.Title className="text-base font-semibold text-foreground mb-3">
              Select date
            </BaseDrawer.Title>

            <div className="grid grid-cols-2 gap-2 mb-3">
              <button
                type="button"
                onClick={() => handlePick(new Date())}
                className="h-11 rounded-lg border border-border bg-background hover:bg-muted text-sm font-medium text-foreground transition-colors"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => handlePick(subDays(new Date(), 1))}
                className="h-11 rounded-lg border border-border bg-background hover:bg-muted text-sm font-medium text-foreground transition-colors"
              >
                Yesterday
              </button>
            </div>

            <BaseDrawer.Content>
              <Calendar
                variant="mobile"
                mode="single"
                selected={selectedDate}
                onSelect={handlePick}
                modifiers={calendarModifiers}
                modifiersClassNames={calendarModifiersClassNames}
              />
              {footerContent}
            </BaseDrawer.Content>
          </BaseDrawer.Popup>
        </BaseDrawer.Viewport>
      </BaseDrawer.Portal>
    </BaseDrawer.Root>
  );
}
