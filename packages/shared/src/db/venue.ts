/**
 * The venue a show names: the one already there, under today's name or any other name it has
 * had ("Air Canada Centre" finds Scotiabank Arena), or a new one.
 */
import { eq, sql } from "drizzle-orm";
import type { PgDatabase } from "drizzle-orm/pg-core";
import { slugify } from "../util/slug.js";
import { venueAliases, venues } from "./schema.js";
import { upsert } from "./upsert.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = PgDatabase<any, any, any>;

export async function findOrAddVenue(db: Db, given: { name: string; city?: string | null; region?: string | null }) {
  const name = given.name.trim();
  const slug = slugify(`${name} ${given.city ?? ""}`);
  // What's blank here leaves what the venue already has.
  const place = { ...(given.city && { city: given.city }), ...(given.region && { region: given.region }) };

  const [bySlug] = await db.select().from(venues).where(eq(venues.slug, slug)).limit(1);
  if (bySlug) {
    const set = { ...(slugify(bySlug.name) === slugify(name) && { name }), ...place };
    if (Object.keys(set).length === 0) return { ...bySlug, created: false };
    const [venue] = await db.update(venues).set(set).where(eq(venues.id, bySlug.id)).returning();
    return { ...venue!, created: false };
  }

  const same = sql`strapi.tagg_slugify(${name}::text)`;
  const matches = await db.select().from(venues).where(sql`
    (strapi.tagg_slugify(${venues.name}) = ${same}
      or exists (select 1 from ${venueAliases} where ${venueAliases.canonicalVenueId} = ${venues.id}
        and (strapi.tagg_slugify(${venueAliases.name}) = ${same} or ${venueAliases.slug} = ${slug})))
    ${given.city ? sql`and strapi.tagg_slugify(${venues.city}) = strapi.tagg_slugify(${given.city}::text)` : sql``}`).limit(2);
  if (matches.length === 1) return { ...matches[0]!, created: false };

  const [venue] = await upsert(db, venues, { name, slug, city: given.city || null, region: given.region || null }, { target: venues.slug, set: { name } });
  return venue!;
}
