/**
 * The other half of forms.sql: once a Strapi form is saved, carry its artists,
 * flyer, photos and status over to the app's tables, in the same transaction.
 */
const { errors } = require("@strapi/utils");

const IMAGES = {
  "api::show.show": { field: "flyer", table: "concerts", column: "flyer_key", hash: true },
  "api::festival.festival": { field: "flyer", table: "event_series", column: "flyer_key", hash: true },
  "api::artist.artist": { field: "image", table: "artists", column: "image_key" },
  "api::venue.venue": { field: "image", table: "venues", column: "image_key" },
  "api::photo.photo": { field: "image", table: "photos", column: "object_key" },
};
// What browsers show without a converted copy; photos get one from the worker.
const SHOWABLE = /^image\/(jpeg|jpg|png|webp|gif|svg\+xml|avif)$/;
const PHOTO = /^(image|video)\//;

const fail = (message) => { throw new errors.ValidationError(message); };
const fileId = (v) => { const one = Array.isArray(v) ? v[0] : v; return one == null ? null : Number(one.id ?? one); };

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: process.env.TIMEZONE || "America/Toronto" });

/** Before Strapi saves: fill in what the form leaves blank. */
async function prepare(ctx, data, sql) {
  // Written by the database from the setlists (forms.sql), never by a form.
  if (ctx.uid === "api::show.show") delete data.setlistfm;
  // Likewise from the aliases, and the label from the name (places.sql).
  if (ctx.uid === "api::venue.venue") delete data.formerNames;
  if (["api::city.city", "api::region.region"].includes(ctx.uid)) delete data.label;
  if (ctx.action === "clone") {
    // The picture belongs to the original: a copy starts without one.
    if (ctx.uid === "api::photo.photo") fail("Upload the picture again to add another photo.");
    if (ctx.uid in IMAGES) data[IMAGES[ctx.uid].field] = null;
    if (ctx.uid === "api::show.show") Object.assign(data, { gallery: null, flyerKey: null, flyerHash: null, setlistfm: null });
    if (ctx.uid === "api::festival.festival") Object.assign(data, { flyerKey: null, flyerHash: null });
    if (["api::artist.artist", "api::venue.venue"].includes(ctx.uid)) data.imageKey = null;
    if (ctx.uid === "api::venue.venue") data.formerNames = null;
  }
  if (ctx.uid === "api::show.show" && !data.myStatus && (ctx.action === "create" || data.myStatus === null)) {
    let date = data.date;
    if (!date && ctx.params.documentId) [{ date }] = await sql("select date::text from strapi.concerts where document_id = ?", [ctx.params.documentId]);
    data.myStatus = String(date ?? "").slice(0, 10) < today() ? "attended" : "interested";
  }
  if (ctx.uid === "api::photo.photo" && (ctx.action === "create" || "image" in data)) {
    const id = fileId(data.image);
    if (!id) fail("Add the picture first.");
    const file = await fileById(sql, id);
    if (!PHOTO.test(file.mime)) fail("Photos can be images or videos.");
    const old = ctx.action === "create" ? null : (await photoFiles(sql, ctx.params.documentId))[0];
    if (file.key !== old) {
      // A different picture: the worker makes its small versions, and the old one's files go.
      Object.assign(data, { objectKey: file.key, variants: null, contentHash: null, width: file.width, height: file.height });
      if (old) await discard(sql, await photoFiles(sql, ctx.params.documentId));
    }
    if (file.mime.startsWith("video/")) data.kind = "video";
  }
}

async function fileById(sql, id) {
  const [file] = await sql("select id, mime, width, height, strapi.media_key(url) as key from strapi.files where id = ?", [id]);
  if (!file?.key) fail("That file isn't in the app's storage. Upload it again.");
  return file;
}

/** After Strapi has saved: `id` is the row, `given` the form's own values. */
async function carryOver(ctx, id, given, sql) {
  const image = IMAGES[ctx.uid];
  if (image && image.field in given) await saveImage(ctx.uid, image, id, sql);
  if (ctx.uid === "api::show.show" && "gallery" in given) await saveGallery(id, sql);
}

const linked = (sql, uid, id, field) => sql(
  `select f.id, f.mime, f.width, f.height, strapi.media_key(f.url) as key from strapi.files_related_mph l join strapi.files f on f.id = l.file_id
   where l.related_type = ? and l.related_id = ? and l.field = ? order by l."order", l.id`, [uid, id, field]);

/** One stored file belongs to one place, so deleting it there can't break another. */
async function refuseShared(sql, key, table, id) {
  const uses = Object.values(IMAGES).map((i) => `select '${i.table}' as t, id from strapi.${i.table} where ${i.column} = :key`).join(" union all ");
  const [other] = await sql(`select * from (${uses}) u where not (t = :table and id = :id) limit 1`, { key, table, id });
  if (other) fail("That picture is already used somewhere else. Upload it again to use it here too.");
}

async function saveImage(uid, { field, table, column, hash }, id, sql) {
  const [file] = await linked(sql, uid, id, field);
  const [row] = await sql(`select ${column} as key from strapi.${table} where id = ?`, [id]);
  const key = file?.key ?? null;
  if (file && !key) fail("That file isn't in the app's storage. Upload it again.");
  if (key) await refuseShared(sql, key, table, id);
  if (uid === "api::photo.photo") return; // its key went in with the form
  if (row.key === key) return;
  if (file && !SHOWABLE.test(file.mime)) fail("Use a JPEG, PNG or WebP image here: browsers can't show this kind.");
  await sql(`update strapi.${table} set ${column} = ?${hash ? ", flyer_hash = null" : ""} where id = ?`, [key, id]);
}

/** The show's pictures → its photos. New ones are added in place; none are ever deleted from here. */
async function saveGallery(id, sql) {
  const files = await linked(sql, "api::show.show", id, "gallery");
  const photos = await sql("select id, object_key as key, set_order from strapi.photos where concert_id = ? order by set_order nulls last, created_at, id", [id]);
  const keys = new Set(files.map((f) => f.key));
  if (photos.some((p) => !keys.has(p.key))) {
    fail("This show has photos that aren't in the list any more. To delete a photo, open it under Photo. If you didn't take one off, reload this page: it was added in the meantime.");
  }
  const have = new Map(photos.map((p) => [p.key, p]));
  for (const file of files.filter((f) => !have.has(f.key))) {
    if (!file.key) fail("That file isn't in the app's storage. Upload it again.");
    if (!PHOTO.test(file.mime)) fail("Photos can be images or videos.");
    await refuseShared(sql, file.key, "photos", 0);
    const [{ id: photo }] = await sql(`insert into public.photos (concert_id, uploaded_by_user_id, kind, object_key, width, height)
      select c.document_id::uuid, (select document_id::uuid from strapi.users where id = strapi.account_id()), ?::public.photo_kind, ?, ?, ?
      from strapi.concerts c where c.id = ? returning id`, [file.mime.startsWith("video/") ? "video" : "photo", file.key, file.width, file.height, id]);
    have.set(file.key, await sql("select id, object_key as key, set_order from strapi.photos where document_id = ?", [photo]).then((r) => r[0]));
  }
  // Keep the order they were put in, only when it changed.
  const before = photos.map((p) => p.key).join("\n");
  const now = files.map((f) => f.key);
  if (now.slice(0, photos.length).join("\n") === before && photos.every((p) => p.set_order === null)) return;
  for (const [i, key] of now.entries()) if (have.get(key).set_order !== i) await sql("update strapi.photos set set_order = ? where id = ?", [i, have.get(key).id]);
}

/** Artists on a show (first is the headliner) or in a photo, picked in Strapi's own relation field. */
async function saveArtists(uid, id, change, resolve, sql) {
  const show = uid === "api::show.show";
  const [table, key] = show ? ["concert_artists", "concert_id"] : ["photo_artists", "photo_id"];
  const rows = await sql(`select id, artist_id${show ? ", role, set_order" : ""} from strapi.${table} where ${key} = ? order by ${show ? "set_order nulls last, " : ""}id`, [id]);
  let order = rows.map((r) => r.artist_id);
  const before = [...order];
  if (change?.set) order = [];
  for (const ref of change?.disconnect ?? []) { const x = await resolve(ref); order = order.filter((a) => a !== x); }

  const waiting = [];
  for (const ref of change?.set ?? change?.connect ?? []) {
    const at = typeof ref === "object" ? ref.position ?? {} : {};
    waiting.push({ artist: await resolve(ref), before: at.before ? await resolve(at.before) : null, after: at.after ? await resolve(at.after) : null, start: at.start });
  }
  while (waiting.length > 0) {
    // One placed next to another that isn't in yet waits for it.
    let i = waiting.findIndex((w) => (!w.before || order.includes(w.before)) && (!w.after || order.includes(w.after)));
    if (i < 0) i = 0;
    const [w] = waiting.splice(i, 1);
    order = order.filter((a) => a !== w.artist);
    const spot = w.before && order.includes(w.before) ? order.indexOf(w.before) : w.after && order.includes(w.after) ? order.indexOf(w.after) + 1 : w.start ? 0 : order.length;
    order.splice(spot, 0, w.artist);
  }

  const gone = before.filter((a) => !order.includes(a));
  const added = order.filter((a) => !before.includes(a));
  if (gone.length > 0) await sql(`delete from strapi.${table} where ${key} = ? and artist_id = any(?)`, [id, gone]);
  for (const artist of added) await sql(`insert into strapi.${table} (${key}, artist_id) values (?, ?)`, [id, artist]);
  if (!show) return;

  const roles = new Map(rows.map((r) => [r.artist_id, r.role ?? "support"]));
  const top = order.filter((a) => ["headliner", "co_headliner"].includes(roles.get(a)));
  const wasFirst = before[0] !== undefined && roles.get(before[0]) === "headliner";
  // No headliner yet, or the one at the top was moved off it: the first artist headlines.
  const headliner = order.length > 0 && (top.length === 0 || (wasFirst && order[0] !== before[0])) ? order[0] : null;
  if (headliner !== null) {
    await sql("update strapi.concert_artists set role = 'support' where concert_id = ? and artist_id <> ? and role <> 'support'", [id, headliner]);
    await sql("update strapi.concert_artists set role = 'headliner' where concert_id = ? and artist_id = ? and role <> 'headliner'", [id, headliner]);
  }
  if (order.join() !== before.join()) {
    for (const [i, artist] of order.entries()) await sql("update strapi.concert_artists set set_order = ? where concert_id = ? and artist_id = ? and set_order is distinct from ?", [i, id, artist, i]);
  }
}

/** A duplicated show keeps its bill. (Photos aren't duplicated: see prepare.) */
const copyArtists = (from, id, sql) => sql(
  `insert into strapi.concert_artists (concert_id, artist_id, role, set_order, stage_name, appearance_notes)
   select ?, a.artist_id, a.role, a.set_order, a.stage_name, a.appearance_notes
   from strapi.concert_artists a join strapi.concerts c on c.id = a.concert_id where c.document_id = ?`, [id, from]);

/** A photo deleted in Strapi: its files go too, as when it's deleted in the app (app/lib/storage-orphans.ts). */
async function photoFiles(sql, documentId) {
  const [photo] = await sql("select object_key, variants from strapi.photos where document_id = ?", [documentId]);
  return photo ? [photo.object_key, ...Object.values(photo.variants ?? {})] : [];
}
async function discard(sql, keys) {
  for (const key of new Set(keys)) await sql("insert into public.storage_orphans (key) select ? where not exists (select 1 from public.storage_orphans where key = ?)", [key, key]);
}

module.exports = { prepare, carryOver, saveArtists, copyArtists, photoFiles, discard };
