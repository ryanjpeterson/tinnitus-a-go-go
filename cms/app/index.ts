/**
 * The app's API, served by Strapi under /api. Strapi's src/index.js calls
 * register, start and stop; src/middlewares/app-api.js wraps every /api request.
 */
import { rm } from "node:fs/promises";
import { attachAccount } from "./auth/middleware.js";
import { and, isNull, like } from "drizzle-orm";
import { client, db, schema } from "./db/client.js";
import { HttpError, log, mostSpecificFirst, Routes, send, type Ctx, type Middleware } from "./http.js";
import { cached, clearCache, closeCache, watchForChanges } from "./lib/cache.js";
import { env } from "./lib/env.js";
import { limited, rateLimiter } from "./lib/rate-limit.js";
import { mediaProcessQueue } from "./lib/queues.js";
import { redis } from "./lib/redis.js";
import { startStorageOrphanSweep } from "./lib/storage-orphans.js";
import { adminDataRoutes } from "./routes/admin/data.js";
import { adminImportRoutes } from "./routes/admin/imports.js";
import { artistRoutes } from "./routes/artists.js";
import { authRoutes } from "./routes/auth.js";
import { calendarRoutes } from "./routes/calendar.js";
import { concertRoutes } from "./routes/concerts.js";
import { exportRoutes } from "./routes/export.js";
import { festivalRoutes } from "./routes/festivals.js";
import { healthRoutes } from "./routes/health.js";
import { listeningRoutes } from "./routes/listening.js";
import { notificationRoutes } from "./routes/notifications.js";
import { parseUrlRoutes } from "./routes/parseurl.js";
import { photoRoutes } from "./routes/photos.js";
import { searchRoutes } from "./routes/search.js";
import { setlistfmRoutes } from "./routes/setlistfm.js";
import { statsRoutes } from "./routes/stats.js";
import { themeRoutes } from "./routes/theme.js";
import { venueRoutes } from "./routes/venues.js";

interface Strapi { server: { routes(routes: object[]): unknown } }

const PLUGINS = [
  healthRoutes, authRoutes, adminImportRoutes, adminDataRoutes, concertRoutes, exportRoutes, photoRoutes, artistRoutes, venueRoutes,
  festivalRoutes, setlistfmRoutes, parseUrlRoutes, statsRoutes, searchRoutes, calendarRoutes, notificationRoutes, themeRoutes, listeningRoutes,
];

export async function register(strapi: Strapi): Promise<void> {
  const all = [];
  for (const plugin of PLUGINS) {
    const routes = new Routes(); // each gets its own, so `use` only guards its own paths
    await plugin(routes);
    all.push(...routes.list);
  }
  strapi.server.routes(all.sort(mostSpecificFirst).map((r) => ({
    method: r.method,
    path: `/api${r.path}`,
    handler: r.handler,
    config: {
      auth: false, // the guards below check the app's session instead of Strapi's API tokens
      middlewares: [
        ...[r.guard ?? []].flat(),
        ...(r.limit ? [limited(r.limit.max, r.limit.window)] : []),
        ...(r.cache ? [cached] : []),
      ],
    },
  })));
}

/** Photos added in Strapi go through the worker like the app's own. */
export async function processNewPhotos(): Promise<void> {
  try {
    const waiting = await db.select({ id: schema.photos.id }).from(schema.photos)
      .where(and(isNull(schema.photos.variants), like(schema.photos.objectKey, "strapi/%")));
    for (const { id } of waiting) await mediaProcessQueue.add("process", { photoId: id }, { deduplication: { id } });
  } catch (err) {
    log.warn({ err }, "couldn't queue new photos; they stay unprocessed until the next save");
  }
}

let stopSweep = () => {};

/** Once the database is ready. */
export async function start(): Promise<void> {
  await watchForChanges();
  stopSweep = startStorageOrphanSweep(log);
}

export async function stop(): Promise<void> {
  stopSweep();
  closeCache();
  redis.disconnect();
  await client.end({ timeout: 5 });
}

const allowed = rateLimiter(env.RATE_LIMIT_MAX, env.RATE_LIMIT_WINDOW);

/** Around every /api request: who's asking, limits, and errors as `{ error: "…" }`. */
export const api: Middleware = async (ctx, next) => {
  if (!/^\/api(\/|$)/.test(ctx.path)) return next();
  try {
    if (!allowed(ctx.ip)) return send(ctx, 429, { error: "Too many requests. Try again in a minute." });
    await attachAccount(ctx);
    // Strapi stores an upload before the route sees it, so turn strangers away first.
    if (ctx.get("content-type").startsWith("multipart/") && !ctx.state.account) return send(ctx, 401, { error: "Authentication required." });
    await next();
    if (ctx.status >= 400) plainError(ctx);
    // The writer's next read must see the change, so don't wait for the database to announce it.
    else if (ctx.method !== "GET" && ctx.method !== "HEAD") await clearCache();
  } catch (err) {
    const rule = dbRuleMessage(err);
    if (rule) return send(ctx, rule.status, { error: rule.message });
    const e = err as { status?: number; statusCode?: number; message?: string };
    const status = e.status ?? e.statusCode ?? 500;
    if (status >= 500) log.error({ err, method: ctx.method, path: ctx.path }, "request failed");
    send(ctx, status, { error: status >= 500 && !(err instanceof HttpError) ? "Internal server error." : e.message });
  } finally {
    // Strapi only removes temporary files sent under its own field name.
    for (const f of Object.values(ctx.request.files ?? {}).flat()) void rm(f.filepath, { force: true });
  }
};

/** Strapi's own refusals (no such route, body too large) in the shape the web app reads. */
function plainError(ctx: Ctx): void {
  const body = ctx.body as { error?: unknown } | null | undefined;
  if (body == null) return send(ctx, 404, { error: "Not found." });
  if (body.error && typeof body.error === "object") send(ctx, ctx.status, { error: (body.error as { message?: string }).message ?? "Request failed." });
}

/** Postgres errors from the show rules, as user-facing messages. */
function dbRuleMessage(err: unknown): { status: number; message: string } | null {
  const e = err as { code?: string; constraint_name?: string; message?: string; cause?: unknown };
  const pg = e.code ? e : (e.cause as typeof e | undefined);
  if (!pg?.code) return null;
  if (pg.constraint_name === "concert_artists_one_headliner_uq") {
    return { status: 422, message: "A lineup can have only one headliner — use co-headliners for equal billing." };
  }
  if (pg.code === "23514" && /headliner/.test(pg.message ?? "")) {
    return { status: 422, message: "A lineup cannot mix a headliner and co-headliners." };
  }
  return null;
}
