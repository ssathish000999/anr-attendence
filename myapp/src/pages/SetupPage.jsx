import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { getApiErrorMessage } from "@/api/client";
import { cn } from "@/lib/utils";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SetupPage() {
  const { needsSetup, isAuthenticated, isLoading, setupAdmin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (!isLoading && !needsSetup) {
    return <Navigate to={isAuthenticated ? "/" : "/login"} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    const cleanEmail = email.trim().toLowerCase();

    if (!EMAIL_REGEX.test(cleanEmail)) {
      nextErrors.email = "Enter a valid email address";
    }
    if (password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await setupAdmin({ email: cleanEmail, password });
      toast.success("Admin account created");
      navigate("/", { replace: true });
    } catch (err) {
      setErrors({ form: getApiErrorMessage(err, "Failed to create account") });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-background text-foreground flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-foreground">
              Create your admin account
            </h1>
            <p className="text-xs text-muted-foreground">
              First-time setup for AttendPulse
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="setup-email" className="block text-xs font-medium">
              Email
            </label>
            <input
              id="setup-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@company.com"
              className={cn(
                "w-full h-11 rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring",
                errors.email ? "border-absent" : "border-border"
              )}
            />
            {errors.email && (
              <p className="text-xs text-absent-text">{errors.email}</p>
            )}
          </div>

          <div className="space-y-1">
            <label
              htmlFor="setup-password"
              className="block text-xs font-medium"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="setup-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className={cn(
                  "w-full h-11 rounded-lg border bg-background pl-3 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-ring",
                  errors.password ? "border-absent" : "border-border"
                )}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Minimum 8 characters
            </p>
            {errors.password && (
              <p className="text-xs text-absent-text">{errors.password}</p>
            )}
          </div>

          {errors.form && (
            <p className="text-xs text-absent-text">{errors.form}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-lg bg-primary hover:bg-primary-dark text-primary-foreground text-sm font-medium disabled:opacity-60 transition-colors"
          >
            {submitting ? "Creating account..." : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}
