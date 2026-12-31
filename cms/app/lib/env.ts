import { z } from "zod";

const envSchema = z.object({
  // The app's own setting (NODE_ENV in .env). NODE_ENV itself is always "production" for Strapi.
  APP_ENV: z.enum(["development", "test", "production"]).default("production"),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  APP_URL: z.string().url(),

  MINIO_ENDPOINT: z.string(),
  MINIO_PORT: z.coerce.number().int().positive(),
  MINIO_USE_SSL: z.enum(["true", "false"]).transform((v) => v === "true"),
  MINIO_ROOT_USER: z.string(),
  MINIO_ROOT_PASSWORD: z.string(),
  MINIO_BUCKET: z.string(),
  // Public-facing base URL for MinIO (used in presigned URLs the browser fetches).
  // In dev this is http://localhost:9000; in prod it may be a CDN or reverse-proxy URL.
  // Defaults to the internal endpoint so existing deployments don't break.
  // Empty means same-origin media URLs ("/tagg-media/..."), which work on
  // whichever address the app was opened at, HTTP or HTTPS.
  MINIO_PUBLIC_URL: z.union([z.string().url(), z.literal("")]).optional(),

  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 chars"),
  SESSION_COOKIE_NAME: z.string().default("tagg_session"),
  SESSION_TTL_DAYS: z.coerce.number().int().positive().default(30),

  // Optional: setlist.fm API key for concert prefill. Get one at https://api.setlist.fm/docs/1.0/
  SETLISTFM_API_KEY: z.string().optional(),

  // Optional: Last.fm API key for artist data enrichment (bio, images, tags).
  // Get a free key at https://www.last.fm/api/account/create
  LASTFM_API_KEY: z.string().optional(),

  // Optional: traqfreq, the listening app (its address, and the one you open it at if that differs).
  // It adds "Your listening" to the artist, show and year pages; without it they're just not there.
  TRAQFREQ_URL: z.union([z.string().url(), z.literal("")]).optional(),
  TRAQFREQ_LINK: z.union([z.string().url(), z.literal("")]).optional(),

  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  RATE_LIMIT_WINDOW: z.string().default("1 minute"),

  CORS_ORIGINS: z.string().transform((s) => s.split(",").map((o) => o.trim()).filter(Boolean)),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment variables:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
