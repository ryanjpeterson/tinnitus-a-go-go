import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

// ─────────────────────────────────────────────────────────────────────────────
// Services panel — shown to admin users in all environments.
// URLs are driven by VITE_ env vars so dev and prod each show the right links.
// ─────────────────────────────────────────────────────────────────────────────

type ServiceEntry = {
  name: string;
  url: string | null;
  desc: string;
  color: string;
  dot: string;
};

function buildServices(isDev: boolean): ServiceEntry[] {
  const minoConsoleUrl = import.meta.env.VITE_MINIO_CONSOLE_URL as string | undefined;
  const mailpitUrl     = import.meta.env.VITE_MAILPIT_URL as string | undefined;

  const services: ServiceEntry[] = [
    // API health — always shown via relative proxy path (works in dev + prod)
    {
      name:  "API",
      url:   "/api/health",
      desc:  "Strapi · health check",
      color: "text-primary",
      dot:   "bg-primary",
    },
    // Strapi, served by this same address (vite.config.ts / nginx.conf)
    {
      name:  "Strapi",
      url:   "/admin",
      desc:  "Every table: browse and edit",
      color: "text-primary",
      dot:   "bg-primary",
    },
  ];

  // MinIO console — shown when VITE_MINIO_CONSOLE_URL is set
  if (minoConsoleUrl) {
    services.push({
      name:  "MinIO",
      url:   minoConsoleUrl,
      desc:  "Object storage console",
      color: "text-sky-400",
      dot:   "bg-sky-400",
    });
  }

  // Mailpit — shown when VITE_MAILPIT_URL is set (dev only in practice)
  if (mailpitUrl) {
    services.push({
      name:  "Mailpit",
      url:   mailpitUrl,
      desc:  "Catches all outbound email",
      color: "text-violet-400",
      dot:   "bg-violet-400",
    });
  }

  // Dev-only info items (no URL)
  if (isDev) {
    services.push(
      { name: "Postgres", url: null, desc: "localhost:5432 · user: tagg", color: "text-muted-foreground", dot: "bg-subtle-foreground" },
      { name: "Redis",    url: null, desc: "localhost:6379 · no auth",    color: "text-muted-foreground", dot: "bg-subtle-foreground" },
    );
  }

  return services;
}

export function ServicesPanel() {
  const isDev = import.meta.env.DEV;

  const healthQuery = useQuery({
    queryKey: ["health"],
    queryFn:  () => api.health(),
    staleTime: 10_000,
    refetchInterval: 30_000,
  });

  const apiUp       = healthQuery.data?.ok === true;
  const apiChecking = healthQuery.isLoading;
  const services    = buildServices(isDev);

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="eyebrow">
          {isDev ? "Dev services" : "Services"}
        </div>
        <div className={`ml-auto flex items-center gap-1.5 text-xs  ${apiUp ? "text-primary" : apiChecking ? "text-subtle-foreground" : "text-highlight"}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${apiUp ? "bg-primary" : apiChecking ? "bg-subtle-foreground animate-pulse" : "bg-highlight"}`} />
          {apiUp ? "API up" : apiChecking ? "checking…" : "API down"}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((svc) => (
          <div key={svc.name} className="h-full">
            {svc.url ? (
              <a
                href={svc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group h-full flex items-start gap-3 rounded border border-border bg-muted px-3 py-2.5 hover:border-primary transition-colors"
              >
                <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${svc.dot} opacity-70 group-hover:opacity-100`} />
                <div className="min-w-0">
                  <div className={`text-sm  font-medium ${svc.color} group-hover:underline`}>{svc.name}</div>
                  <div className="text-xs text-subtle-foreground truncate mt-0.5">{svc.desc}</div>
                  <div className="text-xs text-subtle-foreground opacity-50 truncate">{svc.url}</div>
                </div>
                <span className="ml-auto text-subtle-foreground opacity-0 group-hover:opacity-100 transition-opacity text-xs shrink-0 mt-0.5">↗</span>
              </a>
            ) : (
              <div className="h-full flex items-start gap-3 rounded border border-border bg-muted px-3 py-2.5 opacity-60">
                <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${svc.dot}`} />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-muted-foreground">{svc.name}</div>
                  <div className="text-xs text-subtle-foreground truncate mt-0.5">{svc.desc}</div>
                  <div className="text-xs truncate mt-0.5 invisible">—</div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
