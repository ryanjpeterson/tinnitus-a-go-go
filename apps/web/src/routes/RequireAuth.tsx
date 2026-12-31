import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/lib/auth-context";
import { Loading } from "@/components/ui/kit";

/** Strapi is the login, and it isn't a page of this app, so leave for it. */
export function ToStrapi() {
  useEffect(() => { window.location.replace("/admin"); }, []);
  return <Loading label="Off to the box office…" />;
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
        Sound check…
      </div>
    );
  }
  if (!user) return <ToStrapi />;
  return <>{children}</>;
}
