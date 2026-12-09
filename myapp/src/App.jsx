import { lazy, Suspense } from "react";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/context/AuthContext";
import { EmployeesProvider } from "@/context/EmployeesContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AppShell } from "@/components/AppShell";
const SetupPage = lazy(() =>
  import("@/pages/SetupPage").then((m) => ({ default: m.SetupPage }))
);
const LoginPage = lazy(() =>
  import("@/pages/LoginPage").then((m) => ({ default: m.LoginPage }))
);
const DashboardPage = lazy(() =>
  import("@/pages/DashboardPage").then((m) => ({ default: m.DashboardPage }))
);
const AttendancePage = lazy(() =>
  import("@/pages/AttendancePage").then((m) => ({ default: m.AttendancePage }))
);
const EmployeesPage = lazy(() =>
  import("@/pages/EmployeesPage").then((m) => ({ default: m.EmployeesPage }))
);
const EmployeeDetailPage = lazy(() =>
  import("@/pages/EmployeeDetailPage").then((m) => ({
    default: m.EmployeeDetailPage,
  }))
);
const ReportsPage = lazy(() =>
  import("@/pages/ReportsPage").then((m) => ({ default: m.ReportsPage }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const router = createBrowserRouter([
  {
    path: "/setup",
    element: <SetupPage />,
  },
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "attendance", element: <AttendancePage /> },
      { path: "employees", element: <EmployeesPage /> },
      { path: "employees/:id", element: <EmployeeDetailPage /> },
      { path: "reports", element: <ReportsPage /> },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <EmployeesProvider>
          <Suspense
            fallback={
              <div className="min-h-dvh flex items-center justify-center text-xs text-muted-foreground">
                Loading...
              </div>
            }
          >
            <RouterProvider router={router} />
          </Suspense>
        </EmployeesProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
