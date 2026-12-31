import { env } from "../lib/env.js";
import { send, type Ctx, type Middleware } from "../http.js";
import { SESSION_COOKIE_OPTS, validateSession } from "./session.js";

/** Who's asking, from the app's session cookie (started and ended by Strapi's login). */
export async function attachAccount(ctx: Ctx): Promise<void> {
  ctx.state.account = null;
  const token = ctx.cookies.get(env.SESSION_COOKIE_NAME, { signed: false });
  if (!token) return;

  // Behind HTTPS proxies the last hop is plain HTTP; APP_URL decides instead.
  if (SESSION_COOKIE_OPTS.secure) ctx.cookies.secure = true;

  const result = await validateSession(token);
  if (!result) {
    // Stale or invalid cookie: clear it.
    ctx.cookies.set(env.SESSION_COOKIE_NAME, null, SESSION_COOKIE_OPTS);
    return;
  }
  ctx.state.account = result.user;
  if (result.renewed) {
    ctx.cookies.set(env.SESSION_COOKIE_NAME, token, { ...SESSION_COOKIE_OPTS, expires: result.session.expiresAt });
  }
}

export const requireUser: Middleware = async (ctx, next) => {
  if (!ctx.state.account) return send(ctx, 401, { error: "Authentication required." });
  return next();
};

export const requireAdmin: Middleware = async (ctx, next) => {
  if (!ctx.state.account?.isAdmin) return send(ctx, 403, { error: "Forbidden." });
  return next();
};
