import { Popover as BasePopover } from "@base-ui/react/popover";
import { cn } from "@/lib/utils";

export const Popover = BasePopover.Root;
export const PopoverTrigger = BasePopover.Trigger;

export function PopoverContent({
  className,
  align = "center",
  side = "bottom",
  sideOffset = 6,
  collisionPadding = 16,
  avoidCollisions = true,
  children,
  ...props
}) {
  return (
    <BasePopover.Portal>
      <BasePopover.Positioner
        align={align}
        side={side}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        collisionAvoidance={
          avoidCollisions ? { side: "flip", align: "shift" } : { side: "none", align: "none" }
        }
        className="z-50"
      >
        <BasePopover.Popup
          className={cn(
            "z-50 rounded-xl border border-border bg-popover text-popover-foreground p-2 shadow-sticky outline-none",
            "data-[starting-style]:opacity-0 data-[starting-style]:scale-95",
            "data-[ending-style]:opacity-0 data-[ending-style]:scale-95 transition-all duration-150",
            className
          )}
          {...props}
        >
          {children}
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}
