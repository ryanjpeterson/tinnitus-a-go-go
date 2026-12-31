/**
 * Scheduled job that finds artists missing data and queues them for enrichment.
 * Runs every few minutes, up to 50 artists per run, so a new artist is filled in soon after it's added.
 */
import { Queue } from "bullmq";
import { sql } from "drizzle-orm";
import { QUEUE_ARTIST_ENRICH, type ArtistEnrichJobData } from "@tagg/shared";
import { db, schema } from "../db.js";
import { redis } from "../redis.js";
import { env } from "../env.js";

const BATCH_SIZE = 50; // Artists to queue per run

const enrichQueue = new Queue<ArtistEnrichJobData>(QUEUE_ARTIST_ENRICH, {
  connection: redis,
});

export async function runArtistEnrichScheduler(): Promise<{ queued: number }> {
  // Skip if Last.fm not configured
  if (!env.LASTFM_API_KEY) {
    console.log("[scheduler] artist-enrich skipped: LASTFM_API_KEY not configured");
    return { queued: 0 };
  }

  // Find artists missing a bio, image or MusicBrainz id (prioritize those missing the most)
  const artists = await db
    .select({
      id: schema.artists.id,
      name: schema.artists.name,
      mbid: schema.artists.mbid,
      missingCount: sql<number>`
        (CASE WHEN ${schema.artists.bio} IS NULL THEN 1 ELSE 0 END) +
        (CASE WHEN ${schema.artists.imageKey} IS NULL THEN 1 ELSE 0 END) +
        (CASE WHEN ${schema.artists.mbid} IS NULL THEN 1 ELSE 0 END)
      `.as("missing_count"),
    })
    .from(schema.artists)
    // Missing something, and not looked up in the last 30 days — never-tried
    // artists first, so each batch reaches new artists instead of
    // retrying the same ones (sources rarely change within a month).
    .where(sql`(${schema.artists.bio} IS NULL OR ${schema.artists.imageKey} IS NULL OR ${schema.artists.mbid} IS NULL)
      AND (${schema.artists.enrichedAt} IS NULL OR ${schema.artists.enrichedAt} < now() - interval '30 days')`)
    .orderBy(sql`${schema.artists.enrichedAt} ASC NULLS FIRST`, sql`missing_count DESC`, schema.artists.createdAt)
    .limit(BATCH_SIZE);

  if (artists.length === 0) return { queued: 0 };

  // Queue enrichment jobs
  const jobs = artists.map((a) => ({
    name: QUEUE_ARTIST_ENRICH,
    data: {
      artistId: a.id,
      artistName: a.name,
      mbid: a.mbid,
      overwrite: false,
    },
    opts: {
      // One waiting job per artist. Not a fixed jobId: a finished job still in Redis would block it for good.
      deduplication: { id: `enrich-${a.id}` },
      attempts: 2,
      removeOnComplete: true,
      removeOnFail: { age: 86_400 },
    },
  }));

  await enrichQueue.addBulk(jobs);

  console.log(`[scheduler] artist-enrich: queued ${jobs.length} artists`);
  return { queued: jobs.length };
}
