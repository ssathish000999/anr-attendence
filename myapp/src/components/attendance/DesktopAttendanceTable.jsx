import { memo, useLayoutEffect, useRef, useState } from "react";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import {
  CheckSquare,
  RotateCcw,
  Square,
  StickyNote,
} from "lucide-react";
import { ATTENDANCE_STATUSES } from "@/data/mock";
import { HalfDayPopover } from "@/components/attendance/HalfDayPopover";
import { LoomEditPopover } from "@/components/attendance/LoomEditPopover";
import { cn } from "@/lib/utils";

const SEGMENT_CLASSES = {
  present: {
    selected: "bg-present text-primary-foreground",
    idle: "bg-present-soft text-present-text hover:opacity-90",
  },
  absent: {
    selected: "bg-absent text-primary-foreground",
    idle: "bg-absent-soft text-absent-text hover:opacity-90",
  },
  half: {
    selected: "bg-half text-primary-foreground",
    idle: "bg-half-soft text-half-text hover:opacity-90",
  },
  leave: {
    selected: "bg-leave text-primary-foreground",
    idle: "bg-leave-soft text-leave-text hover:opacity-90",
  },
};

const LEFT_BORDER_MAP = {
  present: "border-l-[3px] border-l-present",
  absent: "border-l-[3px] border-l-absent",
  half: "border-l-[3px] border-l-half",
  leave: "border-l-[3px] border-l-leave",
};

function getInitials(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

const DesktopTableRow = memo(function DesktopTableRow({
  employee,
  record,
  index,
  isFocused,
  isSelected,
  isHalfOpenFromShortcut,
  onClearHalfShortcut,
  onFocusRow,
  onToggleRowSelect,
  onToggleStatus,
  onSetHalfDay,
  onInlineNoteChange,
  onOpenNoteDrawer,
  onClearRecord,
  registerNoteInput,
}) {
  const [halfPopoverOpen, setHalfPopoverOpen] = useState(false);
  const [loomPopoverOpen, setLoomPopoverOpen] = useState(false);
  const status = record?.status || null;
  const halfDayType = record?.halfDayType || null;
  const note = record?.note || "";

  const halfBadge =
    status === "half" && halfDayType
      ? halfDayType === "first"
        ? "1"
        : "2"
      : null;

  const halfLabel =
    status === "half" && halfDayType
      ? halfDayType === "first"
        ? "Morning Off"
        : "Afternoon Off"
      : null;

  const isChipPopoverOpen =
    halfPopoverOpen || (isFocused && isHalfOpenFromShortcut);

  return (
    <div
      role="row"
      onClick={() => onFocusRow(index)}
      className={cn(
        "h-12 grid grid-cols-[36px_80px_minmax(200px,1.5fr)_180px_minmax(200px,1.5fr)_80px] items-center gap-4 px-4 border-b border-border bg-card hover:bg-muted/40 transition-colors",
        status ? LEFT_BORDER_MAP[status] : "border-l-[3px] border-l-transparent",
        isFocused && "ring-1 ring-inset ring-primary/50 bg-primary/5",
        isSelected && "bg-primary/8"
      )}
    >
      <div className="flex items-center justify-center">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleRowSelect(employee.id);
          }}
          aria-label={`Select ${employee.name}`}
          className="size-8 rounded-lg flex items-center justify-center text-primary hover:bg-muted transition-colors"
        >
          {isSelected ? (
            <CheckSquare className="size-4" />
          ) : (
            <Square className="size-4 text-muted-foreground" />
          )}
        </button>
      </div>

      {/* Thari No. (80px, editable) */}
      <div onClick={(e) => e.stopPropagation()}>
        <LoomEditPopover
          employee={employee}
          open={loomPopoverOpen}
          onOpenChange={setLoomPopoverOpen}
          trigger={
            <button
              type="button"
              onClick={() => setLoomPopoverOpen(true)}
              className={cn(
                "h-8 w-16 rounded-lg bg-muted hover:bg-muted/80 font-bold flex items-center justify-center transition-colors",
                employee.loomNumber
                  ? cn(
                      "text-foreground",
                      employee.loomNumber.length >= 4 ? "text-xs" : "text-sm"
                    )
                  : "text-sm text-muted-foreground"
              )}
            >
              {employee.loomNumber || "—"}
            </button>
          }
        />
      </div>

      {/* Name */}
      <div className="flex items-center gap-2 min-w-0">
        <div className="min-w-0 flex items-center gap-1.5">
          <span className="text-sm font-medium text-foreground truncate">
            {employee.name}
          </span>
          {halfLabel && (
            <span className="shrink-0 text-[11px] font-medium text-half-text">
              ({halfLabel})
            </span>
          )}
        </div>
      </div>

      {/* Joined Segmented Control [ P | A | H | L ] */}
      <div
        className="inline-flex items-center rounded-lg border border-border overflow-hidden w-fit divide-x divide-border"
        role="group"
        aria-label={`Status for ${employee.name}`}
        onClick={(e) => e.stopPropagation()}
      >
        {ATTENDANCE_STATUSES.map((st) => {
          const isSelectedStatus = status === st.key;
          const segStyle = SEGMENT_CLASSES[st.colorToken];

          if (st.key === "half") {
            return (
              <HalfDayPopover
                key={st.key}
                open={isChipPopoverOpen}
                onOpenChange={(open) => {
                  setHalfPopoverOpen(open);
                  if (!open) onClearHalfShortcut?.();
                }}
                halfDayType={halfDayType}
                isHalfSelected={status === "half"}
                onSelectHalfDay={(type) => {
                  onSetHalfDay(employee.id, type);
                  onClearHalfShortcut?.();
                }}
                onSwitchToPresent={() => {
                  onToggleStatus(employee.id, "present", true);
                  onClearHalfShortcut?.();
                }}
                trigger={
                  <button
                    type="button"
                    aria-pressed={isSelectedStatus}
                    title="Half Day (H)"
                    onClick={() => {
                      onFocusRow(index);
                      setHalfPopoverOpen(true);
                    }}
                    className={cn(
                      "relative w-10 h-9 text-xs font-semibold flex items-center justify-center transition-colors",
                      isSelectedStatus ? segStyle.selected : segStyle.idle
                    )}
                  >
                    <span>{st.code}</span>
                    {halfBadge && (
                      <span className="absolute top-0.5 right-0.5 text-[9px] leading-none font-bold">
                        {halfBadge}
                      </span>
                    )}
                  </button>
                }
              />
            );
          }

          return (
            <button
              key={st.key}
              type="button"
              aria-pressed={isSelectedStatus}
              title={`${st.label} (${st.code})`}
              onClick={() => {
                onFocusRow(index);
                onToggleStatus(employee.id, st.key);
              }}
              className={cn(
                "w-10 h-9 text-xs font-semibold flex items-center justify-center transition-colors",
                isSelectedStatus ? segStyle.selected : segStyle.idle
              )}
            >
              {st.code}
            </button>
          );
        })}
      </div>

      {/* Inline Note input (bottom border only) */}
      <div onClick={(e) => e.stopPropagation()}>
        <input
          ref={(el) => registerNoteInput(employee.id, el)}
          type="text"
          maxLength={200}
          value={note}
          onChange={(e) => onInlineNoteChange(employee.id, e.target.value)}
          onFocus={() => onFocusRow(index)}
          placeholder="Add note..."
          aria-label={`Inline note for ${employee.name}`}
          className="w-full h-8 border-0 border-b border-border bg-transparent px-1 text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary rounded-none"
        />
      </div>

      {/* Actions */}
      <div
        className="flex items-center justify-end gap-1"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => onOpenNoteDrawer(employee.id)}
          title="Open note drawer"
          aria-label={`Open note drawer for ${employee.name}`}
          className={cn(
            "size-8 rounded-lg flex items-center justify-center transition-colors",
            note.trim()
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
        >
          <StickyNote className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onClearRecord(employee.id)}
          disabled={!status && !note}
          title="Clear row"
          aria-label={`Clear attendance for ${employee.name}`}
          className="size-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center transition-colors"
        >
          <RotateCcw className="size-3.5" />
        </button>
      </div>
    </div>
  );
});

export function DesktopAttendanceTable({
  employees,
  recordsMap,
  focusedIndex,
  selectedIds,
  allVisibleSelected,
  isHalfOpenFromShortcut,
  onClearHalfShortcut,
  onFocusRow,
  onToggleRowSelect,
  onToggleSelectAllVisible,
  onToggleStatus,
  onSetHalfDay,
  onInlineNoteChange,
  onOpenNoteDrawer,
  onClearRecord,
  registerNoteInput,
}) {
  const listRef = useRef(null);
  const [scrollMargin, setScrollMargin] = useState(0);

  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const measure = () => setScrollMargin(el.offsetTop);
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("orientationchange", measure);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
    };
  }, [employees.length]);

  const virtualizer = useWindowVirtualizer({
    count: employees.length,
    estimateSize: () => 48,
    overscan: 10,
    scrollMargin,
  });

  const items = virtualizer.getVirtualItems();

  return (
    <div className="rounded-xl border border-border bg-card overflow-visible">
      <div
        role="rowgroup"
        className="sticky top-[120px] z-10 grid grid-cols-[36px_80px_minmax(200px,1.5fr)_180px_minmax(200px,1.5fr)_80px] items-center gap-4 px-4 py-3 bg-card border-b border-border rounded-t-xl text-xs font-medium uppercase tracking-wider text-muted-foreground"
      >
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onToggleSelectAllVisible}
            aria-label={
              allVisibleSelected ? "Deselect all visible" : "Select all visible"
            }
            className="size-7 rounded-lg flex items-center justify-center text-primary hover:bg-muted"
          >
            {allVisibleSelected ? (
              <CheckSquare className="size-4" />
            ) : (
              <Square className="size-4 text-muted-foreground" />
            )}
          </button>
        </div>
        <div>Thari No.</div>
        <div>Name</div>
        <div>Status</div>
        <div>Note</div>
        <div className="text-right">Actions</div>
      </div>

      <div
        ref={listRef}
        role="rowgroup"
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          position: "relative",
        }}
      >
        {items.map((virtualRow) => {
          const employee = employees[virtualRow.index];
          return (
            <div
              key={employee.id}
              data-index={virtualRow.index}
              ref={virtualizer.measureElement}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                transform: `translateY(${
                  virtualRow.start - virtualizer.options.scrollMargin
                }px)`,
              }}
            >
              <DesktopTableRow
                employee={employee}
                record={recordsMap[employee.id]}
                index={virtualRow.index}
                isFocused={focusedIndex === virtualRow.index}
                isSelected={selectedIds.has(employee.id)}
                isHalfOpenFromShortcut={isHalfOpenFromShortcut}
                onClearHalfShortcut={onClearHalfShortcut}
                onFocusRow={onFocusRow}
                onToggleRowSelect={onToggleRowSelect}
                onToggleStatus={onToggleStatus}
                onSetHalfDay={onSetHalfDay}
                onInlineNoteChange={onInlineNoteChange}
                onOpenNoteDrawer={onOpenNoteDrawer}
                onClearRecord={onClearRecord}
                registerNoteInput={registerNoteInput}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
