import { useState } from "react";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { getApiErrorMessage } from "@/api/client";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ProfileSettingsBody({ onClose }) {
  const { admin, updateEmail, changePassword, logout } = useAuth();

  const [email, setEmail] = useState(admin?.email || "");
  const [emailErr, setEmailErr] = useState("");
  const [savingEmail, setSavingEmail] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  const handleSaveEmail = async (e) => {
    e.preventDefault();
    setEmailErr("");
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setEmailErr("Enter a valid email address");
      return;
    }
    setSavingEmail(true);
    try {
      await updateEmail(cleanEmail);
      toast.success("Email updated");
    } catch (err) {
      setEmailErr(getApiErrorMessage(err, "Failed to update email"));
    } finally {
      setSavingEmail(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    setPwErr("");
    if (!currentPassword) {
      setPwErr("Current password is required");
      return;
    }
    if (newPassword.length < 8) {
      setPwErr("New password must be at least 8 characters");
      return;
    }
    setSavingPw(true);
    try {
      await changePassword(currentPassword, newPassword);
      toast.success("Password updated");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setPwErr(getApiErrorMessage(err, "Failed to update password"));
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleSaveEmail} className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Change Email
        </p>
        <div className="space-y-1">
          <label htmlFor="prof-email" className="block text-xs font-medium">
            Email
          </label>
          <input
            id="prof-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-10 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        {emailErr && <p className="text-xs text-absent-text">{emailErr}</p>}
        <button
          type="submit"
          disabled={savingEmail}
          className="h-10 px-4 rounded-lg bg-primary hover:bg-primary-dark text-primary-foreground text-xs font-medium disabled:opacity-60"
        >
          {savingEmail ? "Saving..." : "Save Email"}
        </button>
      </form>

      <div className="border-t border-border pt-4">
        <form onSubmit={handleSavePassword} className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Change Password
          </p>
          <div className="space-y-1">
            <label htmlFor="pw-curr" className="block text-xs font-medium">
              Current Password
            </label>
            <input
              id="pw-curr"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full h-10 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="pw-new" className="block text-xs font-medium">
              New Password
            </label>
            <input
              id="pw-new"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full h-10 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          {pwErr && <p className="text-xs text-absent-text">{pwErr}</p>}
          <button
            type="submit"
            disabled={savingPw}
            className="h-10 px-4 rounded-lg border border-border bg-secondary hover:bg-muted text-foreground text-xs font-medium disabled:opacity-60"
          >
            {savingPw ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>

      <div className="border-t border-border pt-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setConfirmLogoutOpen(true)}
          className="h-10 px-4 rounded-lg bg-absent-soft text-absent-text hover:opacity-90 text-xs font-medium inline-flex items-center gap-1.5"
        >
          <LogOut className="size-3.5" />
          <span>Logout</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="h-10 px-4 rounded-lg border border-border bg-background hover:bg-muted text-xs font-medium text-foreground"
        >
          Close
        </button>
      </div>

      <Dialog open={confirmLogoutOpen} onOpenChange={setConfirmLogoutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Logout?</DialogTitle>
            <DialogDescription>
              You will need your email and password to sign back in.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setConfirmLogoutOpen(false)}
              className="h-10 px-4 rounded-lg border border-border bg-background hover:bg-muted text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmLogoutOpen(false);
                onClose();
                logout();
              }}
              className="h-10 px-4 rounded-lg bg-absent text-primary-foreground text-sm font-medium"
            >
              Logout
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ProfileSettingsModal({ open, onOpenChange }) {
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Account Settings</DialogTitle>
            <DialogDescription>
              Manage your admin email, password, and session.
            </DialogDescription>
          </DialogHeader>
          {open && (
            <div className="mt-4">
              <ProfileSettingsBody onClose={() => onOpenChange(false)} />
            </div>
          )}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Account Settings</DrawerTitle>
          <DrawerDescription>
            Manage your admin email, password, and session.
          </DrawerDescription>
        </DrawerHeader>
        {open && <ProfileSettingsBody onClose={() => onOpenChange(false)} />}
      </DrawerContent>
    </Drawer>
  );
}
