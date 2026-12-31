import { send, log, type Routes } from "../http.js";
import { sql } from "drizzle-orm";
import { db } from "../db/client.js";

export async function healthRoutes(app: Routes): Promise<void> {
  app.get("/health", () => ({ ok: true, name: "tinnitus-a-go-go-api" }));

  app.get("/health/deep", async (ctx) => {
    try {
      await db.execute(sql`select 1`);
      return { ok: true, db: "up" };
    } catch (err) {
      log.error({ err }, "deep health check failed");
      return send(ctx, 503, { ok: false, db: "down" });
    }
  });
}
