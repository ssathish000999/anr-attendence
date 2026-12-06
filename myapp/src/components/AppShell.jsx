import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { format } from "date-fns";
import {
  LayoutDashboard,
  ClipboardCheck,
  Users,
  BarChart3,
  Sun,
  Moon,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ProfileSettingsModal } from "@/components/auth/ProfileSettingsModal";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/attendance", label: "Attendance", icon: ClipboardCheck },
  { to: "/employees", label: "Employees", icon: Users },
  { to: "/reports", label: "Reports", icon: BarChart3 },
];

function getPageTitle(pathname) {
  if (pathname === "/") return "Dashboard";
  if (pathname.startsWith("/attendance")) return "Attendance";
  if (pathname.startsWith("/employees/")) return "Employee Detail";
  if (pathname.startsWith("/employees")) return "Employees";
  if (pathname.startsWith("/reports")) return "Reports";
  return "AttendPulse";
}

export function AppShell() {
  const location = useLocation();
  const { admin } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [todayLabel] = useState(() => format(new Date(), "EEE, d MMM yyyy"));
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    const saved = window.localStorage.getItem("attendpulse-theme");
    if (saved === "dark") return true;
    if (saved === "light") return false;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add("dark");
      window.localStorage.setItem("attendpulse-theme", "dark");
    } else {
      root.classList.remove("dark");
      window.localStorage.setItem("attendpulse-theme", "light");
    }
  }, [isDark]);

  const title = getPageTitle(location.pathname);
  const isAttendanceRoute = location.pathname.startsWith("/attendance");

  return (
    <div className="min-h-dvh bg-background text-foreground flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar (240px, >= 1024px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[240px] lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh bg-card border-r border-border z-30">
        <div className="h-16 px-4 border-b border-border flex items-center gap-2 shrink-0">
          <div className="size-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0">
            <ShieldCheck className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight text-foreground truncate">
              AttendPulse
            </p>
          </div>
        </div>

        <nav aria-label="Sidebar navigation" className="flex-1 py-3 px-2 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "relative h-11 rounded-lg px-3 flex items-center gap-2 text-sm transition-colors",
                  isActive
                    ? "bg-primary/8 text-primary font-medium before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-r before:bg-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/60 font-normal"
                )
              }
            >
              <Icon className="size-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-border space-y-1.5">
          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            className="w-full h-10 rounded-lg px-3 border border-border bg-background hover:bg-muted/60 text-xs font-medium text-foreground flex items-center justify-between transition-colors"
          >
            <span>{isDark ? "Dark appearance" : "Light appearance"}</span>
            {isDark ? (
              <Sun className="size-4 text-half" />
            ) : (
              <Moon className="size-4 text-muted-foreground" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="w-full h-10 rounded-lg px-3 border border-border bg-background hover:bg-muted/60 text-xs font-medium text-foreground flex items-center justify-between transition-colors"
          >
            <span className="truncate">
              {admin?.email || "Account"}
            </span>
            <UserCog className="size-4 text-muted-foreground shrink-0" />
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Solid Surface Sticky Header (56px) */}
        <header
          className={cn(
            "sticky top-0 z-30 h-14 bg-card",
            isAttendanceRoute ? "lg:border-b lg:border-border" : "border-b border-border"
          )}
        >
          <div className="max-w-[1280px] mx-auto h-full px-4 md:px-6 lg:px-8 flex items-center justify-between gap-3">
            <h1 className="text-base font-semibold tracking-tight text-foreground truncate">
              {title}
            </h1>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-medium text-muted-foreground">
                {todayLabel}
              </span>
              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                className="lg:hidden h-10 w-10 rounded-lg border border-border bg-background hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
              >
                {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </button>
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                aria-label="Account settings"
                className="lg:hidden h-10 w-10 rounded-lg border border-border bg-background hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
              >
                <UserCog className="size-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 md:px-6 lg:px-8 pt-4 lg:pt-6 pb-20 lg:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Fixed Mobile/Tablet Bottom Navigation (56px, < 1024px) */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-card border-t border-border pb-safe shadow-sticky"
      >
        <div className="max-w-md md:max-w-3xl mx-auto grid grid-cols-4 h-14">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "relative flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors",
                  isActive
                    ? "text-primary font-medium before:absolute before:top-0 before:inset-x-5 before:h-[2px] before:bg-primary"
                    : "text-muted-foreground hover:text-foreground font-normal"
                )
              }
            >
              <Icon className="size-5 shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
      <ProfileSettingsModal
        open={profileOpen}
        onOpenChange={setProfileOpen}
      />
    </div>
  );
}
