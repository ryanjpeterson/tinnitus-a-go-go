/**
 * Page data cached in Redis (routes marked `cache: true`).
 *
 * Every key holds a version number, so raising the version clears everything at
 * once. It's raised on any change to the data, whoever makes it: triggers on
 * Strapi's tables announce each commit on `tagg_changed` (src/storage/rules.sql),
 * which covers the app, /admin, the worker and plain SQL. Old entries expire.
 *
 * Redis being down only means answers come from the database.
 */
import IORedis from "ioredis";
import { client } from "../db/client.js";
import { log, type Middleware } from "../http.js";
import { env } from "./env.js";

const VERSION = "tagg:cache:version";
const TTL_SECONDS = 600;

// Not the queues' connection: that one waits for Redis forever, this one gives up.
const store = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: 1, enableOfflineQueue: false, commandTimeout: 500 });
let up = false;
store.on("error", (err) => { if (up) log.warn({ err: err.message }, "cache unavailable"); up = false; });
// A change made while Redis was away would have been missed, so start afresh.
store.on("ready", () => { up = true; void clearCache(); });

export async function clearCache(): Promise<void> {
  await store.incr(VERSION).catch(() => undefined);
}

export async function watchForChanges(): Promise<void> {
  // The last argument runs on every (re)connection, for the same reason.
  await client.listen("tagg_changed", () => void clearCache(), () => void clearCache());
}

export function closeCache(): void { store.disconnect(); }

export const cached: Middleware = async (ctx, next) => {
  let key: string;
  try {
    // Read before the handler runs: an answer that a change overtakes is filed under the old version.
    const version = (await store.get(VERSION)) ?? "0";
    // The day, because what's upcoming changes at midnight; the account, because answers include your status.
    const day = new Date().toISOString().slice(0, 10);
    key = `tagg:cache:${version}:${day}:${ctx.state.account?.id ?? "-"}:${ctx.url}`;
    const hit = await store.get(key);
    if (hit !== null) {
      ctx.set("Content-Type", "application/json; charset=utf-8");
      ctx.set("X-Cache", "HIT");
      ctx.body = hit;
      return;
    }
  } catch {
    return next();
  }
  await next();
  if (ctx.status !== 200 || ctx.body === null || typeof ctx.body !== "object") return;
  const text = JSON.stringify(ctx.body);
  ctx.set("Content-Type", "application/json; charset=utf-8");
  ctx.set("X-Cache", "MISS");
  ctx.body = text;
  await store.set(key, text, "EX", TTL_SECONDS).catch(() => undefined);
};
