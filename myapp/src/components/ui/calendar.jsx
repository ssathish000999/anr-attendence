import { useState } from "react";
import { DayPicker } from "react-day-picker";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Calendar({
  className,
  classNames,
  variant = "desktop",
  ...props
}) {
  const isMobile = variant === "mobile";
  const [today] = useState(() => new Date());

  return (
    <DayPicker
      showOutsideDays
      disabled={{ after: today }}
      className={cn("w-full select-none", className)}
      classNames={{
        months: "w-full",
        month: "w-full space-y-3",
        month_caption: "relative flex items-center justify-center h-11",
        caption_label: cn(
          "font-semibold text-foreground text-center",
          isMobile ? "text-[18px]" : "text-base"
        ),
        nav: "absolute inset-x-0 flex items-center justify-between pointer-events-none",
        button_previous:
          "pointer-events-auto h-11 w-11 rounded-lg border border-border bg-background hover:bg-muted inline-flex items-center justify-center text-foreground transition-colors",
        button_next:
          "pointer-events-auto h-11 w-11 rounded-lg border border-border bg-background hover:bg-muted inline-flex items-center justify-center text-foreground transition-colors",
        month_grid: "w-full border-collapse",
        weekdays: "grid grid-cols-7 mb-1",
        weekday: cn(
          "font-medium text-muted-foreground text-center py-1.5",
          isMobile ? "text-[13px]" : "text-xs"
        ),
        weeks: "space-y-1",
        week: "grid grid-cols-7 gap-1",
        day: "p-0 flex items-center justify-center",
        day_button: cn(
          "rounded-full font-medium inline-flex items-center justify-center transition-colors hover:bg-muted text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isMobile ? "h-11 w-full text-[16px]" : "h-11 w-11 text-[15px]"
        ),
        selected:
          "[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary [&>button]:font-semibold",
        today:
          "[&>button]:ring-1 [&>button]:ring-primary [&>button]:text-primary",
        outside: "[&>button]:text-muted-foreground/45",
        disabled:
          "[&>button]:opacity-30 [&>button]:pointer-events-none",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === "left" ? (
            <ChevronLeft className="size-5" />
          ) : (
            <ChevronRight className="size-5" />
          ),
      }}
      {...props}
    />
  );
}
