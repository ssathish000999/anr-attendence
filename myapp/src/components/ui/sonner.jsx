import { Toaster as Sonner } from "sonner";

export function Toaster(props) {
  return (
    <Sonner
      position="top-center"
      toastOptions={{
        classNames: {
          toast:
            "rounded-xl border border-border bg-card text-foreground shadow-sticky font-sans text-sm",
          description: "text-muted-foreground text-xs",
          actionButton:
            "rounded-lg bg-primary text-primary-foreground text-xs font-semibold px-3 py-1.5",
          cancelButton:
            "rounded-lg bg-muted text-foreground text-xs font-medium px-3 py-1.5",
        },
      }}
      {...props}
    />
  );
}
