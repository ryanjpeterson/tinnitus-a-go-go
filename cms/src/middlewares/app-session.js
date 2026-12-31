/**
 * One login for both: signing in to Strapi signs this browser in to the app.
 *
 * The admin panel asks for /admin/users/me each time it opens. When that
 * succeeds for a super admin, the browser also gets the app's session cookie
 * (the API checks it; see app/auth/session.ts). Logging out of Strapi
 * ends that session. The app has no login or password of its own.
 */
const { createHash, randomBytes } = require("node:crypto");

const COOKIE = process.env.SESSION_COOKIE_NAME || "tagg_session";
const TTL_MS = (Number(process.env.SESSION_TTL_DAYS) || 30) * 24 * 60 * 60 * 1000;
const OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  secure: (process.env.APP_URL ?? "").startsWith("https://"),
  path: "/",
  signed: false,
};
const hash = (token) => createHash("sha256").update(token).digest("hex");

/** The app's one account, made from the Strapi admin on a new install. */
async function accountId(db, admin) {
  return db.transaction(async (trx) => {
    await trx.raw("select pg_advisory_xact_lock(hashtext('tagg:setup'))");
    const find = () => trx("public.users").where({ is_admin: true }).orderBy("created_at").first("id");
    const account = await find();
    if (account) return account.id;
    const username = admin.email.split("@")[0].replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32) || "admin";
    await trx("public.users").insert({
      username, email: admin.email.toLowerCase(), display_name: admin.firstname || null, is_admin: true,
      password_hash: "!", // no password: sign-in is Strapi's
    });
    return (await find()).id;
  });
}

module.exports = (_config, { strapi }) => async (ctx, next) => {
  await next();
  const signedIn = ctx.method === "GET" && ctx.path === "/admin/users/me";
  const loggedOut = ctx.method === "POST" && ctx.path === "/admin/logout";
  if (ctx.status !== 200 || !(signedIn || loggedOut)) return;

  try {
    const db = strapi.db.connection;
    // Behind HTTPS proxies the last hop is plain HTTP; APP_URL decides instead.
    if (OPTIONS.secure) ctx.cookies.secure = true;
    const token = ctx.cookies.get(COOKIE, { signed: false });

    if (loggedOut) {
      if (token) await db("public.sessions").where({ id: hash(token) }).delete();
      ctx.cookies.set(COOKIE, null, OPTIONS);
      return;
    }

    const admin = ctx.state.user;
    if (!admin?.roles?.some((r) => r.code === "strapi-super-admin")) return;
    if (token && (await db("public.sessions").where({ id: hash(token) }).where("expires_at", ">", new Date()).first("id"))) return;

    const fresh = randomBytes(32).toString("base64url");
    const expires = new Date(Date.now() + TTL_MS);
    await db("public.sessions").insert({
      id: hash(fresh), user_id: await accountId(db, admin), expires_at: expires,
      user_agent: ctx.get("user-agent") || null, ip_address: ctx.ip,
    });
    ctx.cookies.set(COOKIE, fresh, { ...OPTIONS, expires });
  } catch (err) {
    // Strapi itself still works; only the app stays signed out.
    strapi.log.error("[app-session] couldn't update the app's session", err);
  }
};
