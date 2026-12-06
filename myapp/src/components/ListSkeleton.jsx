import { cn } from "@/lib/utils";

export function SkeletonBlock({ className }) {
  return (
    <div
      className={cn("animate-pulse rounded-lg bg-muted", className)}
      aria-hidden="true"
    />
  );
}

export function ListSkeleton({ count = 6 }) {
  return (
    <div
      className="rounded-xl bg-card border border-border divide-y divide-border overflow-hidden"
      aria-label="Loading list"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="px-3.5 py-3 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <SkeletonBlock className="size-9 rounded-lg shrink-0" />
            <div className="space-y-1.5 flex-1">
              <SkeletonBlock className="h-3.5 w-32" />
              <SkeletonBlock className="h-3 w-24" />
            </div>
          </div>
          <SkeletonBlock className="h-9 w-36 rounded-lg shrink-0" />
        </div>
      ))}
    </div>
  );
}
