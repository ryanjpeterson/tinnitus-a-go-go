/**
 * Account — profile, calendar and admin tools (with links to Notifications, jimbo-ui config and Strapi, where signing in and out happens).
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
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader pattern="geometry" tone="support" eyebrow={`@${user?.username ?? ""}`} title="Account" />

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

      {user?.isAdmin && (
        <>
          <div className="space-y-3">
            <h2 className="h-section px-0.5">Admin</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <LinkCard to="/account/imports" eyebrow="Data" title="Import & export" sub="CSV import · CSV, JSON or Markdown export" />
              <LinkCard to="/account/data" eyebrow="Data" title="Data cleanup" sub="Merge duplicates, fix gaps" />
              <NotificationsLink />
              <JimboConfigLink canConfigure={user.isAdmin} />
            </div>
          </div>
          <ServicesPanel />
        </>
      )}

      <CalendarCard />

      <p className="text-center text-sm text-subtle-foreground">Sign out from Admin (Strapi) · tinnitus a-go-go · v{__APP_VERSION__}</p>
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
