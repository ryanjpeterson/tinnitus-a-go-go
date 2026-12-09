/**
 * Account settings — password change, calendar, admin tools (with links to Notifications and jimbo-ui config), and sign out.
 */

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { ServicesPanel } from "@/components/ServicesPanel";
import { LinkCard, PageHeader } from "@/components/ui/kit";
import { JimboConfigLink } from "./JimboConfigPage";
import { NotificationsLink } from "./NotificationsPage";

export function AccountPage() {
  const { user, signOut } = useAuth();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      await api.changePassword({ currentPassword, newPassword });
      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to change password.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader eyebrow={`@${user?.username ?? ""}`} title="Account" />

      {/* Profile info — read-only */}
      <div className="rounded-xl border border-border bg-card space-y-3 p-4 sm:p-5">
        <h2 className="h-section mb-3">Profile</h2>
        <div className="flex justify-between gap-3 text-15">
          <span className="text-muted-foreground">Username</span>
          <span className="text-foreground">@{user?.username}</span>
        </div>
        <div className="flex justify-between gap-3 text-15">
          <span className="text-muted-foreground">Email</span>
          <span className="text-foreground">{user?.email}</span>
        </div>
        {user?.isAdmin && (
          <div className="flex justify-between gap-3 text-15">
            <span className="text-muted-foreground">Role</span>
            <span className="text-primary text-sm">Admin</span>
          </div>
        )}
      </div>

      {/* Change password */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 className="h-section mb-4">Change password</h2>
        <form onSubmit={(e) => void handleChangePassword(e)} className="space-y-3">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-muted-foreground">Current password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="field h-12 w-full sm:h-11"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-muted-foreground">New password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              autoComplete="new-password"
              className="field h-12 w-full sm:h-11"
            />
            <p className="text-sm text-subtle-foreground mt-1">Minimum 12 characters</p>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-muted-foreground">Confirm new password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              autoComplete="new-password"
              className="field h-12 w-full sm:h-11"
            />
          </div>

          {error && <p className="text-sm text-highlight">{error}</p>}
          {success && <p className="text-sm text-primary">Password updated.</p>}

          <button
            type="submit"
            disabled={saving}
            className="h-12 w-full sm:h-11 sm:w-auto sm:px-6 btn btn-primary"
          >
            {saving ? "Saving…" : "Update password"}
          </button>
        </form>
      </div>

      {user?.isAdmin && (
        <>
          <div className="space-y-3">
            <h2 className="h-section px-0.5">Admin</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <LinkCard to="/admin/imports" eyebrow="Data" title="Import & export" sub="CSV import · CSV, JSON or Markdown export" />
              <LinkCard to="/admin/data" eyebrow="Data" title="Data cleanup" sub="Merge duplicates, fix gaps" />
              <NotificationsLink />
              <JimboConfigLink canConfigure={user.isAdmin} />
            </div>
          </div>
          <ServicesPanel />
        </>
      )}

      <CalendarCard />

      {/* Sign out — the only sign-out control on mobile, where the header has no room for one */}
      <div className="space-y-3">
        <Button variant="secondary" onClick={() => void signOut()} className="h-12 w-full rounded-control text-15 text-highlight">
          Sign out
        </Button>
        <p className="text-center text-sm text-subtle-foreground">tinnitus a-go-go · v{__APP_VERSION__}</p>
      </div>
    </div>
  );
}

/** Private calendar subscription: shows you're going to, in your phone's Calendar. */
function CalendarCard() {
  const [token, setToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { void api.getCalendarToken().then((r) => setToken(r.token)).catch(() => setError("Calendar needs a connection.")); }, []);

  const https = `${window.location.origin}/api/calendar/${token}.ics`;
  const webcal = https.replace(/^https?:/, "webcal:");
  const copy = async () => {
    try { await navigator.clipboard.writeText(https); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { window.prompt("Copy this link:", https); }
  };
  const reset = async () => {
    if (!window.confirm("Make a new link? Calendars using the old one stop updating.")) return;
    const r = await api.resetCalendarToken();
    setToken(r.token);
  };

  return (
    <div className="rounded-xl border border-border bg-card space-y-3 p-4 sm:p-5">
      <div>
        <h2 className="h-section">Calendar</h2>
        <p className="meta mt-1">
          Subscribe once and your Calendar app keeps every show you're attending or interested in up to date. The link is private — anyone with it can see your shows.
        </p>
      </div>
      {error && <p className="text-sm text-highlight">{error}</p>}
      {token && (
        <div className="flex flex-wrap gap-2">
          <a href={webcal}><Button>Subscribe in Calendar</Button></a>
          <Button variant="secondary" onClick={() => void copy()}>{copied ? "Copied" : "Copy link"}</Button>
          <Button variant="ghost" onClick={() => void reset()}>New link</Button>
        </div>
      )}
      <p className="text-xs text-subtle-foreground">Google Calendar: Other calendars → From URL, and paste the link.</p>
    </div>
  );
}
