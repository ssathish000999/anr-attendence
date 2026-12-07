import { Keyboard } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const SHORTCUTS = [
  { keys: "↑ / ↓", desc: "Move highlighted employee row" },
  { keys: "P", desc: "Mark highlighted row Present" },
  { keys: "A", desc: "Mark highlighted row Absent" },
  { keys: "H", desc: "Open Half Day (then press 1 or 2)" },
  { keys: "1 / 2", desc: "Pick Morning Off or Afternoon Off when open" },
  { keys: "L", desc: "Mark highlighted row Leave" },
  { keys: "N", desc: "Focus note input on highlighted row" },
  { keys: "/", desc: "Focus employee search box" },
];

export function ShortcutsDialog({ open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="size-5 text-primary" />
            <span>Keyboard Shortcuts</span>
          </DialogTitle>
          <DialogDescription>
            Speed through attendance marking on desktop without touching the mouse.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 divide-y divide-border rounded-xl border border-border overflow-hidden">
          {SHORTCUTS.map((item) => (
            <div
              key={item.keys}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm bg-card"
            >
              <span className="text-muted-foreground">{item.desc}</span>
              <kbd className="shrink-0 rounded-lg border border-border bg-muted px-2 py-0.5 text-xs font-semibold text-foreground">
                {item.keys}
              </kbd>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
