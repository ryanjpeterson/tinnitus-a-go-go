/**
 * Fills in venues from venue-facts.ts: address, map location, capacity, history and other names.
 * Merges entries that are the same place (listed in Data cleanup's history, where the latest can be
 * undone) and copies any "About the show" note, no longer shown, into your own notes.
 *
 *   docker compose exec cms npm run fill-venues              # shows what it would do
 *   docker compose exec cms npm run fill-venues -- --apply   # does it
 *
 * Safe to run again: a venue that already has a history is left alone, apart from missing names.
 */
import { sql } from "drizzle-orm";
import { slugify } from "@tagg/shared";
import { db } from "../db/client.js";
import { mergeRecords } from "../lib/merge.js";
import { VENUES } from "./venue-facts.js";

type Row = { id: string; name: string; slug: string; city: string | null; lat: number | null; lng: number | null; capacity: number | null; address: string | null; history: string | null };
const apply = process.argv.includes("--apply");
const say = (line: string) => console.log(line);

const all = async <T extends Record<string, unknown>>(q: ReturnType<typeof sql>) => [...(await db.execute<T>(q))];
const bySlug = async (slug: string) => (await all<Row>(sql`select * from venues where slug = ${slug}`))[0];
/** Under its own slug, or an old one after a rename or merge. */
const find = async (slug: string) => (await bySlug(slug)) ?? (await all<Row>(sql`select v.* from venues v join venue_aliases a on a.canonical_venue_id = v.id where a.slug = ${slug}`))[0];
const free = async (slug: string) => (await all(sql`select 1 from venue_aliases where slug = ${slug} union all select 1 from venues where slug = ${slug}`)).length === 0;

async function main() {
  const totals = { filled: 0, merged: 0, renamed: 0, names: 0 };
  for (const [slug, facts] of Object.entries(VENUES)) {
    const venue = await find(slug);
    if (!venue) { say(`-  ${slug}: not in this log`); continue; }
    const did: string[] = [];

    for (const other of facts.same ?? []) {
      const twin = await bySlug(other);
      if (!twin || twin.id === venue.id) continue;
      did.push(`merge "${twin.name}" (${twin.slug})`);
      totals.merged++;
      if (apply) await mergeRecords("venue", venue.id, twin.id, null);
    }

    await db.transaction(async (tx) => {
      if (!venue.history) {
        const [lat, lng] = facts.at ?? [venue.lat, venue.lng];
        did.push([facts.address && "address", facts.at && "map location", "history", facts.capacity && `capacity ${facts.capacity}`].filter(Boolean).join(", "));
        totals.filled++;
        if (apply) {
          await tx.execute(sql`update venues set lat = ${lat}, lng = ${lng}, address = coalesce(address, ${facts.address ?? null}),
            capacity = coalesce(capacity, ${facts.capacity ?? null}), history = ${facts.history} where id = ${venue.id}`);
          if (facts.region) await tx.execute(sql`update venues set region = ${facts.region} where id = ${venue.id}`);
        }
        if (facts.name && facts.name !== venue.name) {
          const next = slugify(`${facts.name} ${venue.city ?? ""}`);
          did.push(`rename "${venue.name}" to "${facts.name}"`);
          totals.renamed++;
          if (apply) {
            await tx.execute(sql`update venues set name = ${facts.name}, slug = ${(await free(next)) ? next : `${next}-${venue.id.slice(0, 8)}`} where id = ${venue.id}`);
            // Its old address keeps working.
            await tx.execute(sql`insert into venue_aliases (canonical_venue_id, name, slug) values (${venue.id}, ${venue.name}, ${venue.slug})`);
          }
        }
      }
      for (const { name, from = null, until = null, notes = null } of facts.aka ?? []) {
        const [have, ...extra] = [...(await tx.execute<{ id: string; dated: boolean }>(sql`
          select id, (active_from is not null or active_until is not null or coalesce(notes, 'Merged duplicate') <> 'Merged duplicate') as dated
          from venue_aliases where canonical_venue_id = ${venue.id} and lower(name) = lower(${name})
          order by (notes is not distinct from 'Merged duplicate') desc, created_at`))];
        if (have) {
          // The same name twice, after a merge: the merge's own entry stays, because its slug is the old page's address.
          if (apply) for (const x of extra) await tx.execute(sql`delete from venue_aliases where id = ${x.id}`);
          if (have.dated || !(from || until || notes)) continue;
          if (apply) await tx.execute(sql`update venue_aliases set active_from = ${from}, active_until = ${until}, notes = ${notes} where id = ${have.id}`);
        } else if (apply) {
          const base = slugify(name);
          await tx.execute(sql`insert into venue_aliases (canonical_venue_id, name, slug, active_from, active_until, notes)
            values (${venue.id}, ${name}, ${(await free(base)) ? base : `${base}-${venue.slug}`.slice(0, 96)}, ${from}, ${until}, ${notes})`);
        }
        did.push(`also "${name}"`);
        totals.names++;
      }
    });
    say(`${did.length ? "✓" : " "}  ${facts.name ?? venue.name}: ${did.join("; ") || "already filled in"}`);
  }

  // A city left with no venues by a corrected province.
  const left = await all<{ id: number; label: string }>(sql`select c.id, c.label from strapi.cities c
    where not exists (select 1 from strapi.venues where place_id = c.id) and exists (select 1 from strapi.cities o where o.id <> c.id and strapi.place_key(o.name) = strapi.place_key(c.name))`);
  for (const c of left) { say(`✓  remove unused city ${c.label}`); if (apply) await db.execute(sql`delete from strapi.cities where id = ${c.id}`); }

  const notes = await all<{ slug: string; concert_id: string; user_id: string; event_notes: string }>(sql`
    select c.slug, a.concert_id, a.user_id, c.event_notes from concerts c join concert_attendees a on a.concert_id = c.id
    where nullif(trim(c.event_notes), '') is not null and position(c.event_notes in coalesce(a.personal_notes, '')) = 0`);
  for (const n of notes) {
    say(`✓  ${n.slug}: copy "${n.event_notes}" to your notes`);
    if (apply) await db.execute(sql`update concert_attendees set personal_notes = concat_ws(E'\n', nullif(personal_notes, ''), ${n.event_notes}::text) where concert_id = ${n.concert_id} and user_id = ${n.user_id}`);
  }
  say(`\n${apply ? "Done" : "Nothing changed yet; add --apply to do it"}: ${totals.filled} filled in, ${totals.merged} merged, ${totals.renamed} renamed, ${totals.names} other names.`);
}

main().then(() => process.exit(0), (err) => { console.error(err); process.exit(1); });
