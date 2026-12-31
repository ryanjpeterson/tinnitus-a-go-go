/**
 * Admin endpoints for CSV imports.
 *
 *   POST   /admin/imports         — multipart upload; writes file to MinIO, inserts an
 *                                    imports row, enqueues a csv-import job. Returns
 *                                    `{ importId }`.
 *   GET    /admin/imports         — list imports created by the current admin user
 *   GET    /admin/imports/:id     — detailed status for one import (poll target)
 *
 * All routes admin-gated via `requireAdmin`. Upload size capped to 5 MB — the user's
 * historical CSV is ~46 KB, so this leaves headroom for future imports.
 */
import { send, uploadedFile, type Routes } from "../../http.js";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { QUEUE_CSV_IMPORT } from "@tagg/shared";
import { db, schema } from "../../db/client.js";
import { requireUser, requireAdmin } from "../../auth/middleware.js";
import { s3, bucket } from "../../lib/s3.js";
import { csvImportQueue } from "../../lib/queues.js";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export async function adminImportRoutes(app: Routes): Promise<void> {
  app.use(requireUser);
  app.use(requireAdmin);

  app.post("/admin/imports", async (ctx) => {
    const file = uploadedFile(ctx, { maxBytes: MAX_UPLOAD_BYTES });
    if (!file) return send(ctx, 400, { error: "No file uploaded." });

    if (file.truncated) return send(ctx, 413, { error: "File exceeds 5 MB limit." });
    const buf = await file.toBuffer();

    const userId = ctx.state.account!.id;
    const importId = crypto.randomUUID();
    const objectKey = `imports/${importId}.csv`;

    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: objectKey,
        Body: buf,
        ContentType: "text/csv",
      }),
    );

    await db.insert(schema.imports).values({
      id: importId,
      userId,
      objectKey,
      originalFilename: file.filename ?? null,
      status: "queued",
    });

    await csvImportQueue.add(QUEUE_CSV_IMPORT, { importId, userId, objectKey }, { jobId: importId });

    return send(ctx, 202, { importId });
  });

  app.get("/admin/imports", async (ctx) => {
    const rows = await db.query.imports.findMany({
      where: eq(schema.imports.userId, ctx.state.account!.id),
      orderBy: [desc(schema.imports.createdAt)],
      limit: 50,
    });
    return send(ctx, 200, { imports: rows });
  });

  app.get("/admin/imports/:id", async (ctx) => {
    const p = z.object({ id: z.string().uuid() }).safeParse(ctx.params);
    if (!p.success) return send(ctx, 400, { error: "Invalid id." });

    const row = await db.query.imports.findFirst({
      where: eq(schema.imports.id, p.data.id),
    });
    if (!row) return send(ctx, 404, { error: "Not found." });
    if (row.userId !== ctx.state.account!.id) return send(ctx, 403, { error: "Forbidden." });
    return send(ctx, 200, row);
  });
}
