import { send, type Middleware } from "../http.js";

const UNITS: Record<string, number> = { second: 1000, minute: 60_000, hour: 3_600_000 };

/** "1 minute", "10 minutes" → milliseconds. */
function windowMs(text: string): number {
  const m = /^(\d+)\s*(second|minute|hour)s?$/.exec(text.trim());
  if (!m) throw new Error(`RATE_LIMIT_WINDOW: can't read "${text}"; use e.g. "1 minute".`);
  return Number(m[1]) * UNITS[m[2]!]!;
}

/** Counts requests per caller in fixed windows; false once a caller is over. */
export function rateLimiter(max: number, window: string): (who: string) => boolean {
  const ms = windowMs(window);
  let hits = new Map<string, number>();
  let ends = 0;
  return (who) => {
    const now = Date.now();
    if (now >= ends) { hits = new Map(); ends = now + ms; }
    const n = (hits.get(who) ?? 0) + 1;
    hits.set(who, n);
    return n <= max;
  };
}

/** A route's own, tighter limit. */
export function limited(max: number, window: string): Middleware {
  const allowed = rateLimiter(max, window);
  return async (ctx, next) => (allowed(ctx.ip) ? next() : send(ctx, 429, { error: "Too many requests. Try again later." }));
}
