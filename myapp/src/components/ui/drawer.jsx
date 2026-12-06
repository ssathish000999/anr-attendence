import { useEffect, useState } from "react";
import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(min-width: 1024px)").matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e) => setIsDesktop(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return isDesktop;
}

export function Drawer({ open, onOpenChange, children }) {
  const isDesktop = useIsDesktop();
  return (
    <BaseDrawer.Root
      open={open}
      onOpenChange={onOpenChange}
      swipeDirection={isDesktop ? "right" : "down"}
    >
      {children}
    </BaseDrawer.Root>
  );
}

export const DrawerTrigger = BaseDrawer.Trigger;
export const DrawerClose = BaseDrawer.Close;

export function DrawerContent({ className, children, ...props }) {
  return (
    <BaseDrawer.Portal>
      <BaseDrawer.Backdrop className="fixed inset-0 z-50 bg-foreground/35 backdrop-blur-[2px] transition-opacity duration-200 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0" />
      <BaseDrawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center lg:items-stretch lg:justify-end">
        <BaseDrawer.Popup
          className={cn(
            "w-full max-w-md bg-card text-card-foreground border-t lg:border-t-0 lg:border-l border-border shadow-sticky outline-none",
            "rounded-t-xl lg:rounded-none lg:rounded-l-xl lg:w-[400px] p-5 pb-safe",
            "transition-transform duration-200 ease-out",
            "data-[starting-style]:translate-y-full lg:data-[starting-style]:translate-y-0 lg:data-[starting-style]:translate-x-full",
            "data-[ending-style]:translate-y-full lg:data-[ending-style]:translate-x-full",
            className
          )}
          {...props}
        >
          <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-muted lg:hidden" />
          <BaseDrawer.Close
            aria-label="Close drawer"
            className="hidden lg:flex absolute right-4 top-4 h-9 w-9 rounded-lg items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <X className="size-4" />
          </BaseDrawer.Close>
          <BaseDrawer.Content>{children}</BaseDrawer.Content>
        </BaseDrawer.Popup>
      </BaseDrawer.Viewport>
    </BaseDrawer.Portal>
  );
}

export function DrawerHeader({ className, ...props }) {
  return <div className={cn("space-y-1 mb-4 lg:pr-8", className)} {...props} />;
}

export function DrawerTitle({ className, ...props }) {
  return (
    <BaseDrawer.Title
      className={cn("text-base font-bold text-foreground", className)}
      {...props}
    />
  );
}

export function DrawerDescription({ className, ...props }) {
  return (
    <BaseDrawer.Description
      className={cn("text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}
