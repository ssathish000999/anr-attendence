import { memo, useRef, useState } from "react";
import { Check, CheckSquare, Square, StickyNote, X } from "lucide-react";
import { motion, useMotionValue, useTransform } from "framer-motion";
import { ATTENDANCE_STATUSES } from "@/data/mock";
import { HalfDayPopover } from "@/components/attendance/HalfDayPopover";
import { LoomEditPopover } from "@/components/attendance/LoomEditPopover";
import { cn } from "@/lib/utils";

const LEFT_BORDER_MAP = {
  present: "border-l-[3px] border-l-present",
  absent: "border-l-[3px] border-l-absent",
  half: "border-l-[3px] border-l-half",
  leave: "border-l-[3px] border-l-leave",
};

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

export const EmployeeRow = memo(function EmployeeRow({
  employee,
  record,
  disabled = false,
  swipeEnabled = false,
  selectionMode = false,
  isSelected = false,
  onToggleStatus,
  onSetHalfDay,
  onSwipeMark,
  onOpenNote,
  onToggleRowSelect,
  onStartSelectionMode,
}) {
  const [halfPopoverOpen, setHalfPopoverOpen] = useState(false);
  const [loomPopoverOpen, setLoomPopoverOpen] = useState(false);
  const longPressTimerRef = useRef(null);
  const pointerStartRef = useRef(null);
  const longPressedRef = useRef(false);

  const x = useMotionValue(0);
  const presentBgOpacity = useTransform(x, [12, 75], [0, 1]);
  const absentBgOpacity = useTransform(x, [-75, -12], [1, 0]);

  const status = record?.status || null;
  const halfDayType = record?.halfDayType || null;
  const note = record?.note || "";
  const hasNote = note.trim().length > 0;

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePointerDown = (e) => {
    if (e.target.closest("button, a, input")) return;
    longPressedRef.current = false;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    cancelLongPress();
    longPressTimerRef.current = setTimeout(() => {
      longPressedRef.current = true;
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(20);
      }
      onStartSelectionMode?.(employee.id);
    }, 450);
  };

  const handlePointerMove = (e) => {
    if (!pointerStartRef.current) return;
    const dx = Math.abs(e.clientX - pointerStartRef.current.x);
    const dy = Math.abs(e.clientY - pointerStartRef.current.y);
    if (dx > 8 || dy > 8) cancelLongPress();
  };

  const handleCardClick = (e) => {
    if (!selectionMode) return;
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }
    if (e.target.closest("a")) return;
    onToggleRowSelect?.(employee.id);
  };

  const handleDragEnd = (_, info) => {
    if (!swipeEnabled || selectionMode) return;
    if (info.offset.x > 75) {
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(15);
      }
      onSwipeMark?.(employee.id, "present");
    } else if (info.offset.x < -75) {
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(15);
      }
      onSwipeMark?.(employee.id, "absent");
    }
  };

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

  return (
    <div className="relative overflow-hidden border-b border-border last:border-b-0">
      {swipeEnabled && !selectionMode && (
        <div className="absolute inset-0 flex items-center justify-between pointer-events-none">
          <motion.div
            style={{ opacity: presentBgOpacity }}
            className="h-full flex-1 bg-present text-primary-foreground flex items-center gap-1.5 pl-4 font-medium text-xs"
          >
            <Check className="size-4" />
            <span>Present</span>
          </motion.div>
          <motion.div
            style={{ opacity: absentBgOpacity }}
            className="h-full flex-1 bg-absent text-primary-foreground flex items-center justify-end gap-1.5 pr-4 font-medium text-xs"
          >
            <span>Absent</span>
            <X className="size-4" />
          </motion.div>
        </div>
      )}

      <motion.article
        style={swipeEnabled && !selectionMode ? { x } : undefined}
        drag={swipeEnabled && !selectionMode ? "x" : false}
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.35}
        dragSnapToOrigin
        onDragStart={cancelLongPress}
        onDragEnd={handleDragEnd}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={cancelLongPress}
        onPointerCancel={cancelLongPress}
        onClick={handleCardClick}
        className={cn(
          "relative bg-card px-3 py-2 h-14 flex items-center justify-between gap-2 transition-colors",
          status ? LEFT_BORDER_MAP[status] : "border-l-[3px] border-l-transparent",
          selectionMode && "cursor-pointer select-none",
          isSelected && "bg-primary/6"
        )}
      >
        {/* Left: Avatar (36px) + Name column */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {selectionMode && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleRowSelect?.(employee.id);
              }}
              aria-label={`Select ${employee.name}`}
              className="size-8 flex items-center justify-center text-primary shrink-0"
            >
              {isSelected ? (
                <CheckSquare className="size-4" />
              ) : (
                <Square className="size-4 text-muted-foreground" />
              )}
            </button>
          )}

          <LoomEditPopover
            employee={employee}
            open={loomPopoverOpen}
            onOpenChange={setLoomPopoverOpen}
            trigger={
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLoomPopoverOpen(true);
                }}
                aria-label={`Edit Thari Number for ${employee.name}`}
                className={cn(
                  "size-10 rounded-lg bg-muted hover:bg-muted/80 font-bold flex items-center justify-center shrink-0 transition-colors",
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

          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-foreground truncate leading-tight">
              {employee.name}
            </p>

            {(halfLabel || hasNote) && (
              <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                {halfLabel && (
                  <span className="text-[11px] font-medium text-half-text shrink-0">
                    {halfLabel}
                  </span>
                )}
                {hasNote && (
                  <span className="text-[11px] text-muted-foreground truncate">
                    {halfLabel ? `• ${note}` : note}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Note icon (32px) + Joined Segmented Control [ P | A | H | L ] */}
        <div
          className="flex items-center gap-2 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => onOpenNote?.(employee.id)}
            aria-label={
              hasNote
                ? `Edit note for ${employee.name}`
                : `Add note for ${employee.name}`
            }
            title={hasNote ? "Edit note" : "Add note"}
            className={cn(
              "size-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors",
              hasNote
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            <StickyNote className="size-4" />
          </button>

          <div
            className={cn(
              "inline-flex items-center rounded-lg border border-border overflow-hidden shrink-0 divide-x divide-border",
              disabled && "opacity-50 pointer-events-none"
            )}
            role="group"
            aria-label={`Attendance status for ${employee.name}`}
          >
            {ATTENDANCE_STATUSES.map((st) => {
              const isSelectedStatus = status === st.key;
              const segStyle = SEGMENT_CLASSES[st.colorToken];

              if (st.key === "half") {
                return (
                  <HalfDayPopover
                    key={st.key}
                    open={halfPopoverOpen}
                    onOpenChange={setHalfPopoverOpen}
                    halfDayType={halfDayType}
                    isHalfSelected={status === "half"}
                    onSelectHalfDay={(type) => onSetHalfDay?.(employee.id, type)}
                    onSwitchToPresent={() =>
                      onToggleStatus?.(employee.id, "present", true)
                    }
                    trigger={
                      <button
                        type="button"
                        aria-pressed={isSelectedStatus}
                        aria-label={`Half Day for ${employee.name}`}
                        onClick={() => setHalfPopoverOpen(true)}
                        className={cn(
                          "relative w-9 h-9 min-[400px]:w-10 min-[400px]:h-10 text-xs font-semibold flex items-center justify-center transition-colors",
                          isSelectedStatus ? segStyle.selected : segStyle.idle
                        )}
                      >
                        <span>{st.code}</span>
                        {halfBadge && (
                          <span className="absolute top-0.5 right-0.5 text-[9px] leading-none font-bold opacity-95">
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
                  aria-label={`${st.label} for ${employee.name}`}
                  onClick={() => onToggleStatus?.(employee.id, st.key)}
                  className={cn(
                    "w-9 h-9 min-[400px]:w-10 min-[400px]:h-10 text-xs font-semibold flex items-center justify-center transition-colors",
                    isSelectedStatus ? segStyle.selected : segStyle.idle
                  )}
                >
                  {st.code}
                </button>
              );
            })}
          </div>
        </div>
      </motion.article>
    </div>
  );
});
