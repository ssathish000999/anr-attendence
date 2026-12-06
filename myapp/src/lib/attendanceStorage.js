import { getInitialAttendanceByDate } from "@/data/mock";

export const SAVED_ATTENDANCE_KEY = "attendpulse-saved-v1";
export const DRAFT_ATTENDANCE_KEY = "attendpulse-drafts-v1";

export function loadStoredAttendanceMap(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function saveStoredAttendanceMap(key, value) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function getSavedAttendanceByDate() {
  return loadStoredAttendanceMap(
    SAVED_ATTENDANCE_KEY,
    getInitialAttendanceByDate()
  );
}

export function getDraftAttendanceByDate() {
  return loadStoredAttendanceMap(DRAFT_ATTENDANCE_KEY, {});
}

export function getEffectiveRecordsForDate(dateKey) {
  const drafts = getDraftAttendanceByDate();
  if (drafts[dateKey]) return drafts[dateKey];
  const saved = getSavedAttendanceByDate();
  return saved[dateKey] || {};
}

export function removeEmployeeAttendanceHistory(employeeId) {
  [SAVED_ATTENDANCE_KEY, DRAFT_ATTENDANCE_KEY].forEach((storageKey) => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;
      const byDate = JSON.parse(raw);
      if (!byDate || typeof byDate !== "object") return;
      let changed = false;
      Object.keys(byDate).forEach((dateKey) => {
        if (byDate[dateKey] && employeeId in byDate[dateKey]) {
          delete byDate[dateKey][employeeId];
          changed = true;
        }
      });
      if (changed) {
        window.localStorage.setItem(storageKey, JSON.stringify(byDate));
      }
    } catch {
      // Ignore storage errors
    }
  });
}
