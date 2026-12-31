import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { UserPublic } from "@tagg/shared";
import { api, ApiError } from "./api";

/** Signing in and out happens in Strapi (/admin); here we only ask who this is. */
interface AuthContextValue {
  user: UserPublic | null;
  loading: boolean;
}

const SIGNED_IN = "tagg.signed-in";

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      const res = await api.me();
      setUser(res.user);
      localStorage.setItem(SIGNED_IN, "1");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setUser(null);
        // Signed out in Strapi since last time: drop what was cached while
        // signed in (attendance, notes) so it can't resurface offline.
        if (localStorage.getItem(SIGNED_IN)) {
          localStorage.removeItem(SIGNED_IN);
          if ("caches" in window) await caches.delete("api-cache").catch(() => undefined);
        }
      } else {
        // Network or unexpected — leave user as-is, don't flap.
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
