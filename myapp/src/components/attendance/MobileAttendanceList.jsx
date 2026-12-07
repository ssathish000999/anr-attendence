import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { EmployeeRow } from "@/components/EmployeeRow";

export function MobileAttendanceList({
  employees,
  recordsMap,
  disabled = false,
  isTablet,
  swipeEnabled,
  selectionMode,
  selectedIds,
  onToggleStatus,
  onSetHalfDay,
  onSwipeMark,
  onOpenNote,
  onToggleRowSelect,
  onStartSelectionMode,
}) {
  const listRef = useRef(null);
  const [scrollMargin, setScrollMargin] = useState(0);

  const rows = useMemo(() => {
    if (!isTablet) {
      return employees.map((emp) => [emp]);
    }
    const pairs = [];
    for (let i = 0; i < employees.length; i += 2) {
      pairs.push(employees.slice(i, i + 2));
    }
    return pairs;
  }, [employees, isTablet]);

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
  }, [rows.length, isTablet]);

  const virtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize: () => 64,
    overscan: 8,
    scrollMargin,
  });

  const items = virtualizer.getVirtualItems();

  return (
    <div
      ref={listRef}
      className="rounded-xl border border-border bg-card overflow-hidden"
      style={{
        height: `${virtualizer.getTotalSize()}px`,
        position: "relative",
      }}
      aria-label="Employee attendance list"
    >
      {items.map((virtualRow) => {
        const pair = rows[virtualRow.index];
        return (
          <div
            key={pair.map((e) => e.id).join("-")}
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
            <div
              className={
                isTablet
                  ? "grid grid-cols-2 divide-x divide-border"
                  : "grid grid-cols-1"
              }
            >
              {pair.map((employee) => (
                <EmployeeRow
                  key={employee.id}
                  employee={employee}
                  record={recordsMap[employee.id]}
                  disabled={disabled}
                  swipeEnabled={swipeEnabled}
                  selectionMode={selectionMode}
                  isSelected={selectedIds.has(employee.id)}
                  onToggleStatus={onToggleStatus}
                  onSetHalfDay={onSetHalfDay}
                  onSwipeMark={onSwipeMark}
                  onOpenNote={onOpenNote}
                  onToggleRowSelect={onToggleRowSelect}
                  onStartSelectionMode={onStartSelectionMode}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
