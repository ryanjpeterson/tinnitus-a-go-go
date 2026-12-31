import { type Routes } from "../http.js";
import { requireUser } from "../auth/middleware.js";

/**
 * There is no login here: signing in and out happens in Strapi (/admin), which
 * starts and ends the app's session (cms/src/middlewares/app-session.js).
 */
export async function authRoutes(app: Routes): Promise<void> {
  app.get("/auth/me", { guard: requireUser }, async (ctx) => ({ user: ctx.state.account }));
}
