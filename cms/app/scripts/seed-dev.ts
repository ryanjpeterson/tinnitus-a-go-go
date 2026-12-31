/**
 * seed-dev.ts — fill a dev database with 50 famous concerts, 1962 to 2025, with
 * drawn posters, festivals, setlists, stage photos and ticket stubs. Shaped like
 * a real log (a quarter festival days, a few missed shows), sharing nothing with it.
 *
 *   docker compose exec cms npm run seed             # an empty log
 *   docker compose exec cms npm run seed --wipe      # replaces the shows already there
 *   docker compose exec cms npm run seed --seed=7    # other posters, prices and missed shows
 *
 * Local only: it refuses when NODE_ENV is production or APP_URL isn't localhost.
 * --wipe keeps the account, its sessions and the theme.
 */
import { createHash, randomUUID } from "node:crypto";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { slugify } from "@tagg/shared";
import { env } from "../lib/env.js";
import { bucket, s3 } from "../lib/s3.js";
import * as s from "@tagg/shared/db/schema";
import { FESTIVALS, GENRE_OF, SETLISTS, SHOWS, VENUES } from "./seed/concerts.js";
import { pick, posterSvg, randFor, stagePhotoSvg, styleFor, ticketSvg, type PosterInfo } from "./seed/posters.js";

const args = process.argv.slice(2).filter((a) => a !== "--");
const wipe = args.includes("--wipe");
const seed = Number(args.find((a) => a.startsWith("--seed="))?.slice(7) ?? 50);

/** Shows (by date) with a gallery, and with a ticket stub. */
const PHOTOS = new Map([["1969-08-17", 6], ["1977-05-08", 4], ["1986-07-12", 5], ["1991-10-31", 5], ["1996-08-10", 6], ["2006-04-29", 5], ["2025-07-05", 6]]);
const TICKETS = new Set(["1965-08-15", "1973-07-03", "1979-09-21", "1983-06-05", "1991-10-31", "1997-07-24", "2007-12-10", "2016-08-20"]);
const MISSED = 4;

function refuseUnlessLocal(): void {
  const host = new URL(env.APP_URL).hostname;
  if (env.APP_ENV === "production" || !["localhost", "127.0.0.1", "[::1]"].includes(host)) {
    throw new Error(`The seed only runs on a local dev stack (NODE_ENV is ${env.APP_ENV}, APP_URL's host is ${host}). Nothing was changed.`);
  }
  if (!Number.isInteger(seed)) throw new Error("--seed needs a whole number.");
}

/** What a ticket cost that year, in cents, roughly. */
const priceIn = (year: number, r: () => number): number =>
  Math.round((year < 1970 ? 4 : year < 1980 ? 8 : year < 1990 ? 17 : year < 2000 ? 32 : 110) * (0.7 + r() * 0.7)) * 100;

async function main(): Promise<void> {
  refuseUnlessLocal();
  const client = postgres(env.DATABASE_URL, { max: 1 });
  try {
    const [had] = await client<{ shows: number }[]>`select count(*)::int as shows from concerts`;
    if (had!.shows > 0 && !wipe) {
      throw new Error(`This database already has ${had!.shows} shows. Run again with --wipe to replace them (the account and theme stay). Nothing was changed.`);
    }

    // Pictures first: they can be uploaded again, and nothing points at them yet.
    const files: { key: string; body: string }[] = [];
    const draw = (name: string, body: string) => {
      const key = `seed/${seed}/${name}.svg`;
      files.push({ key, body });
      return { key, hash: createHash("sha256").update(body).digest("hex") };
    };

    const dice = randFor(seed, "log");
    const concertDates = SHOWS.filter((x) => !x.festival && !PHOTOS.has(x.date) && !TICKETS.has(x.date) && !x.note).map((x) => x.date);
    const missed = new Set<string>();
    while (missed.size < MISSED) missed.add(pick(dice, concertDates));

    const venueIds = new Map(Object.keys(VENUES).map((k) => [k, randomUUID()]));
    const artistIds = new Map([...new Set(SHOWS.flatMap((x) => x.acts.map((a) => a.replace(/^\+/, ""))))].map((a) => [a, randomUUID()]));
    const festivalIds = new Map(Object.keys(FESTIVALS).map((k) => [k, randomUUID()]));

    const venues = Object.entries(VENUES).map(([k, v]) => ({ id: venueIds.get(k)!, slug: slugify(`${v.name} ${v.city}`), ...v }));
    const artists = [...artistIds].map(([name, id]) => ({ id, name, slug: slugify(name), genre: GENRE_OF.get(name) ?? null }));
    const festivals = Object.entries(FESTIVALS).map(([k, f]) => {
      const v = VENUES[f.venue]!;
      const acts = [...new Set(SHOWS.filter((x) => x.festival === k).flatMap((x) => x.acts.map((a) => a.replace(/^\+/, ""))))];
      const flyer = draw(`festival-${slugify(f.name)}`, posterSvg({ title: f.name, acts: acts.slice(0, 9), date: f.start, venue: v.name, city: v.city, style: f.style }, randFor(seed, k)));
      return { id: festivalIds.get(k)!, name: f.name, slug: slugify(f.name), brand: f.brand, year: f.year, venueId: venueIds.get(f.venue)!, startDate: f.start, endDate: f.end, flyerKey: flyer.key, flyerHash: flyer.hash };
    });

    const shows = SHOWS.map((x) => {
      const r = randFor(seed, x.date);
      const venueKey = x.venue ?? FESTIVALS[x.festival!]!.venue;
      const venue = VENUES[venueKey]!;
      const acts = x.acts.map((a) => a.replace(/^\+/, ""));
      const poster: PosterInfo = { acts, date: x.date, venue: venue.name, city: venue.city, style: x.style ?? styleFor(x.date) };
      const flyer = x.festival ? null : draw(`${slugify(acts[0]!)}-${x.date}`, posterSvg(poster, r));
      const cents = priceIn(Number(x.date.slice(0, 4)), r);
      const currency = venue.country === "GB" ? "GBP" : venue.country === "CA" ? "CAD" : venue.country === "FR" ? "EUR" : "USD";
      const id = randomUUID();
      const went = !missed.has(x.date);
      const coHeadlined = x.acts.some((a) => a.startsWith("+"));
      const files = went ? Array.from({ length: PHOTOS.get(x.date) ?? 0 }, (_, i) => ({ kind: "photo" as const, width: 1200, height: 800, ...draw(`photo-${x.date}-${i + 1}`, stagePhotoSvg(randFor(seed, `${x.date} photo ${i}`))) })) : [];
      const ticket = TICKETS.has(x.date)
        ? [{ kind: "ticket" as const, width: 1000, height: 420, ...draw(`ticket-${x.date}`, ticketSvg(poster, new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100), r)) }]
        : [];
      return {
        concert: { id, date: x.date, venueId: venueIds.get(venueKey)!, eventSeriesId: x.festival ? festivalIds.get(x.festival)! : null, type: x.festival ? "festival_day" as const : "concert" as const, flyerKey: flyer?.key ?? null, flyerHash: flyer?.hash ?? null },
        lineup: x.acts.map((a, i) => ({
          concertId: id, artistId: artistIds.get(a.replace(/^\+/, ""))!, setOrder: i,
          role: a.startsWith("+") || (coHeadlined && i === 0) ? "co_headliner" as const : i === 0 ? "headliner" as const : "support" as const,
        })),
        attendance: {
          concertId: id, status: went ? "attended" as const : "missed" as const, personalNotes: went ? x.note ?? null : null,
          attendedConfirmedAt: went ? new Date(`${x.date}T23:30:00Z`) : null,
          ...(ticket.length > 0 && { ticketPricePaid: cents, ticketPriceCurrency: currency }),
        },
        photos: [...files, ...ticket].map((p, i) => ({
          concertId: id, kind: p.kind, objectKey: p.key, contentHash: p.hash, width: p.width, height: p.height, setOrder: i,
          takenAt: new Date(`${x.date}T22:00:00Z`), variants: { thumb: p.key, medium: p.key, large: p.key },
        })),
      };
    });

    const setlists = SETLISTS.map((x) => {
      const show = shows[SHOWS.findIndex((y) => y.date === x.date)]!;
      const id = randomUUID();
      let position = 0;
      return {
        // The app only shows setlists that have a setlist.fm id. This one is made up, so its "view on setlist.fm" link is dead.
        setlist: { id, concertId: show.concert.id, setlistfmId: `seed${x.date.replaceAll("-", "")}`, artistId: artistIds.get(x.act)!, fetchedAt: new Date() },
        songs: x.songs.split("||").flatMap((part, encore) => part.split("|").map((song) => {
          const [songName, coverArtist] = song.split(" ~ ");
          return { setlistId: id, position: ++position, songName: songName!, isCover: Boolean(coverArtist), coverArtist: coverArtist ?? null, setName: encore ? "Encore" : null };
        })),
      };
    });

    for (let i = 0; i < files.length; i += 12) {
      await Promise.all(files.slice(i, i + 12).map((f) => s3.send(new PutObjectCommand({
        Bucket: bucket, Key: f.key, Body: f.body, ContentType: "image/svg+xml", CacheControl: "no-cache",
      }))));
    }
    console.log(`✓ ${files.length} pictures drawn`);

    // All or nothing, so a failure leaves the old data in place.
    await drizzle(client, { schema: s }).transaction(async (tx) => {
      if (wipe) {
        // Children first.
        for (const t of [
          s.setlistSongs, s.setlists, s.setlistLookups, s.photoArtists, s.photos, s.concertAttendees, s.concertArtists, s.concerts,
          s.venueAliases, s.eventSeries, s.venues, s.artists, s.imports, s.mergeLog, s.duplicateDismissals, s.notificationsSent,
        ]) await tx.delete(t);
        console.log(`✓ ${had!.shows} old shows cleared`);
      }

      let [user] = await tx.select({ id: s.users.id, username: s.users.username }).from(s.users).limit(1);
      if (!user) {
        [user] = await tx.insert(s.users).values({
          username: "admin", email: "admin@example.com", passwordHash: "!", displayName: "Admin", isAdmin: true,
        }).returning({ id: s.users.id, username: s.users.username });
        console.log("✓ Account: admin (sign in through Strapi at /admin)");
      } else {
        console.log(`✓ Kept the account "${user.username}"`);
      }
      const userId = user!.id;

      await tx.insert(s.venues).values(venues);
      await tx.insert(s.artists).values(artists);
      await tx.insert(s.eventSeries).values(festivals);
      await tx.insert(s.concerts).values(shows.map((x) => ({ ...x.concert, createdByUserId: userId })));
      await tx.insert(s.concertArtists).values(shows.flatMap((x) => x.lineup));
      await tx.insert(s.concertAttendees).values(shows.map((x) => ({ ...x.attendance, userId })));
      await tx.insert(s.photos).values(shows.flatMap((x) => x.photos.map((p) => ({ ...p, uploadedByUserId: userId }))));
      await tx.insert(s.setlists).values(setlists.map((x) => x.setlist));
      await tx.insert(s.setlistSongs).values(setlists.flatMap((x) => x.songs));
    });

    console.log(`✓ ${shows.length} concerts, ${festivals.length} festivals, ${artists.length} artists, ${venues.length} venues, ${setlists.length} setlists`);
    console.log(`\nDone. Same data again: --seed=${seed}`);
  } finally {
    await client.end();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
