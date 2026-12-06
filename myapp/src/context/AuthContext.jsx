import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { toast } from "sonner";
import { apiClient, TOKEN_STORAGE_KEY } from "@/api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() =>
    typeof window !== "undefined"
      ? window.localStorage.getItem(TOKEN_STORAGE_KEY)
      : null
  );
  const [admin, setAdmin] = useState(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(() => {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setAdmin(null);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      logout();
      toast.error("Session expired, please login again");
    };
    window.addEventListener("attendpulse:unauthorized", onUnauthorized);
    return () =>
      window.removeEventListener("attendpulse:unauthorized", onUnauthorized);
  }, [logout]);

  useEffect(() => {
    let active = true;
    async function initAuth() {
      setIsLoading(true);
      try {
        const statusRes = await apiClient.get("/auth/setup-status");
        const setupRequired = Boolean(statusRes.data?.data?.needsSetup);
        if (!active) return;
        setNeedsSetup(setupRequired);

        if (setupRequired) {
          window.localStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken(null);
          setAdmin(null);
          return;
        }

        if (token) {
          const meRes = await apiClient.get("/auth/me");
          if (active) setAdmin(meRes.data.data.admin);
        }
      } catch {
        if (active && token) {
          logout();
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }
    initAuth();
    return () => {
      active = false;
    };
  }, [token, logout]);

  const setupAdmin = useCallback(async ({ email, password }) => {
    const res = await apiClient.post("/auth/setup", { email, password });
    const { token: nextToken, admin: nextAdmin } = res.data.data;
    window.localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    setNeedsSetup(false);
    setToken(nextToken);
    setAdmin(nextAdmin);
    return nextAdmin;
  }, []);

  const login = useCallback(async ({ email, password, rememberMe }) => {
    const res = await apiClient.post("/auth/login", {
      email,
      password,
      rememberMe: Boolean(rememberMe),
    });
    const { token: nextToken, admin: nextAdmin } = res.data.data;
    window.localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    setNeedsSetup(false);
    setToken(nextToken);
    setAdmin(nextAdmin);
    return nextAdmin;
  }, []);

  const updateEmail = useCallback(async (email) => {
    const res = await apiClient.patch("/auth/email", { email });
    const updated = res.data.data.admin;
    setAdmin(updated);
    return updated;
  }, []);

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    await apiClient.post("/auth/change-password", {
      currentPassword,
      newPassword,
    });
  }, []);

  const value = useMemo(
    () => ({
      admin,
      token,
      needsSetup,
      isAuthenticated: Boolean(token && admin),
      isLoading,
      setupAdmin,
      login,
      logout,
      updateEmail,
      changePassword,
    }),
    [
      admin,
      token,
      needsSetup,
      isLoading,
      setupAdmin,
      login,
      logout,
      updateEmail,
      changePassword,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
