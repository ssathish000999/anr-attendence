# Product Requirements Document (PRD)

PRODUCT: Single-admin, mobile-first Attendance Tracker (MERN stack). One admin logs
in, marks attendance for all employees, and views all data. No employee logins.

## FEATURES
1. **Auth**: Single admin login (JWT), created by seed script, change password, logout.
2. **Employees**: Thari Number (loomNumber, unique 1-6 chars), Name, optional Phone, and Address. Add/edit/delete via simple form.
   Search by name, phone, or Thari Number. Tap-to-call when a phone is available. Detail page with monthly summary and history.
3. **Daily Attendance (main feature)**: Selected date (default today) + full employee list (100+).
   Only 4 statuses: Present (full day) | Absent | Half Day (1st Half / 2nd Half) | Leave.
   "Mark All Present" (with confirm), "Mark remaining unmarked as Present", multi-select bulk actions.
   Optional per-person note (max 200 chars). Date picker for past dates.
   One record per employee per date (`{ employeeId, date, status, halfDayType, note }`).
   Mobile swipe right = Present, swipe left = Absent (with Undo toast).
   Desktop table layout with keyboard shortcuts.
   Progress "72 / 100 marked" + sticky Save bar with localStorage draft auto-save.
4. **Leave Tracking**: Admin records leave (Full/Half Day, date range, reason), history.
5. **Continuous Leave Alerts**: Detect consecutive Absent/Leave days, configurable
   threshold (default 3). Alert cards like "Ravi - 4 days continuous leave
   (12 Jan - 15 Jan)", tap opens employee detail.
6. **Dashboard**: Cards (Total, Present, Absent, Half Day, Leave), Today Presence %
   donut chart, weekly/monthly trend chart, continuous leave alerts, pending
   attendance list, filters (Today / Week / Month / Custom).
7. **Reports**: Monthly per employee and all employees (working days, present, half days,
   leave, absent, attendance %), export CSV/Excel/PDF, search and filters.
8. **UI**: Mobile bottom nav + Desktop left sidebar (Dashboard | Attendance | Employees | Reports),
   skeleton loaders, toasts, empty/error states, pull-to-refresh, light/dark mode.

## PALETTE
- **Light**:
  - Primary: `#4F46E5`
  - Primary Dark: `#3730A3`
  - Accent: `#06B6D4`
  - Background: `#F8FAFC`
  - Surface: `#FFFFFF`
  - Text: `#0F172A`
  - Muted: `#64748B`
  - Border: `#E2E8F0`
- **Status** (4 statuses only):
  - Present: `#22C55E`
  - Half Day: `#F59E0B`
  - Leave: `#3B82F6`
  - Absent: `#EF4444`
- **Dark**:
  - Background: `#0B1120`
  - Surface: `#111827`
  - Text: `#F1F5F9` (status colors slightly brighter)

## LATER BACKEND (Phase 5 only)
Node, Express, Mongoose, MongoDB, JWT, `/api/v1` REST,
`POST /attendance/bulk`, aggregation pipelines for dashboard, unique index
`(employeeId + date)`, `AuditLog`, `organizationId` for multi-tenant, Docker, seed script.

## PHASES
- **Phase 1**: UI foundation with mock data.
- **Phase 2**: Fast attendance marking (100+ employees) & responsive mobile/tablet/desktop shell.
- **Phase 3**: Dashboard.
- **Phase 4**: Employees and reports.
- **Phase 5**: Backend and integration.
