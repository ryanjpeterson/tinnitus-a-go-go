/**
 * Relations here are plain foreign keys (`useJoinTable: false`), which is what
 * lets the app's views and the show rules read them. Strapi's document service
 * skips those, and its database layer replaces the whole list when saving one
 * from the "many" side: saving a show would empty its lineup. So this middleware
 * takes relations out of what Strapi saves and applies them itself:
 *
 *   - the side with the key (a lineup entry's artist) is resolved to the row's id;
 *   - the list side (a show's lineup) only changes the entries added or taken off;
 *   - a show's or photo's artists, read through the same link tables, are saved by forms.js.
 */
const { errors } = require("@strapi/utils");
const { TABLES } = require("./model");
const forms = require("./forms");

const isOurs = (uid) => uid.startsWith("api::");
const list = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);

/** Every shape Strapi accepts → { set } or { connect, disconnect }. */
function changes(value) {
  if (value === null) return { set: [] };
  if (typeof value === "object" && !Array.isArray(value) && !("id" in value) && !("documentId" in value)) {
    if (value.set !== undefined) return { set: list(value.set) };
    return { connect: list(value.connect), disconnect: list(value.disconnect) };
  }
  return { set: list(value) };
}

async function rowId(strapi, uid, ref) {
  const byDocument = typeof ref === "object" ? ref.documentId : /^\d+$/.test(String(ref)) ? undefined : ref;
  const where = byDocument ? { documentId: byDocument } : { id: typeof ref === "object" ? ref.id : Number(ref) };
  const row = await strapi.db.query(uid).findOne({ where, select: ["id"] });
  if (!row) throw new errors.ValidationError(`That ${strapi.contentType(uid).info.displayName.toLowerCase()} no longer exists.`);
  return row.id;
}

const label = (strapi, uid) => strapi.contentType(uid).info.displayName;

/** One at a time: they share a transaction's connection. */
async function rowIds(strapi, uid, refs) {
  const ids = [];
  for (const ref of refs) ids.push(await rowId(strapi, uid, ref));
  return ids;
}

/** What the database refused, in words, instead of "Internal Server Error". */
function readable(err) {
  if (err.constraint === "concert_artists_one_headliner_uq") {
    return "A lineup can have only one headliner. Use co-headliners for equal billing.";
  }
  if (err.constraint === "tagg_place_in_use") return err.detail;
  if (err.constraint === "cities_name_uq") return "That city is already in the list.";
  if (err.constraint === "regions_name_uq") return "That region is already in the list.";
  if (err.code === "23505") return `That already exists (${/\((.+?)\)=/.exec(err.detail ?? "")?.[1] ?? err.constraint}).`;
  if (err.code === "23514" && /headliner/.test(err.message)) return "A lineup can't mix a headliner and co-headliners.";
  if (err.code === "23514" || err.code === "23502") return err.message;
  return null;
}

const SECRETS = ["passwordHash", "totpSecret", "calendarToken", "tokenHash"];

/** Sign-in secrets never leave the server, not even for the admin's own screens. */
function withoutSecrets(value) {
  if (Array.isArray(value)) value.forEach(withoutSecrets);
  else if (value && typeof value === "object" && !(value instanceof Date)) {
    for (const key of SECRETS) delete value[key];
    Object.values(value).forEach(withoutSecrets);
  }
  return value;
}

function relationMiddleware(strapi) {
  return async (ctx, next) => {
    if (!isOurs(ctx.uid)) return next();
    return withoutSecrets(await handle(strapi, ctx, next));
  };
}

async function handle(strapi, ctx, next) {
  if (!["create", "update", "clone", "delete"].includes(ctx.action)) return next();
  try {
    if (ctx.action === "delete") return await (ctx.uid === "api::photo.photo" ? remove(strapi, ctx, next) : next());
    const saved = await save(strapi, ctx, next);
    if (["api::show.show", "api::photo.photo"].includes(ctx.uid)) await require("../../dist-app/index.cjs").processNewPhotos();
    return saved;
  } catch (err) {
    const message = readable(err);
    throw message ? new errors.ValidationError(message) : err;
  }
}

/** Queries in the current transaction. */
const within = (strapi, trx) => async (text, values) => (await strapi.db.connection.raw(text, values).transacting(trx)).rows;

function remove(strapi, ctx, next) {
  return strapi.db.transaction(async ({ trx }) => {
    const sql = within(strapi, trx);
    const files = await forms.photoFiles(sql, ctx.params.documentId);
    const result = await next();
    await forms.discard(sql, files);
    return result;
  });
}

function save(strapi, ctx, next) {
  const { attributes } = strapi.contentType(ctx.uid);

  return strapi.db.transaction(async ({ trx }) => {
    const sql = within(strapi, trx);
    const data = { ...ctx.params.data };
    await forms.prepare(ctx, data, sql);
    const given = { ...data };
    const lists = [];
    let artists = null;
    for (const [name, attr] of Object.entries(attributes)) {
      if (attr.type !== "relation" || !isOurs(attr.target)) continue;
      const given = data[name];
      const change = given === undefined ? null : changes(given);
      delete data[name];

      if (attr.useJoinTable === false) {
        const added = change ? (change.set ?? change.connect) : [];
        if (added.length > 0) data[name] = await rowId(strapi, attr.target, added.at(-1));
        else if (change && (change.set || change.disconnect.length > 0)) data[name] = null;
        const missing = data[name] === null || (data[name] === undefined && ctx.action === "create");
        if (attr.required && missing) throw new errors.ValidationError(`${label(strapi, attr.target)} is missing (${name}).`);
      } else if (attr.joinTable) {
        artists = { target: attr.target, change };
        // Strapi would copy a duplicated show's artists itself, without their billing.
        if (ctx.action === "clone") data[name] = null;
      } else if (change) {
        lists.push({ name, attr, change });
      }
    }

    ctx.params = { ...ctx.params, data };
    const result = await next();
    const parentId = result?.id ?? result?.entries?.[0]?.id;

    for (const { name, attr, change } of lists) {
      const children = strapi.db.query(attr.target);
      const key = attr.mappedBy;
      const current = change.set ? await children.findMany({ where: { [key]: parentId }, select: ["id"] }) : [];
      const add = await rowIds(strapi, attr.target, change.set ?? change.connect);
      const remove = change.set
        ? current.map((r) => r.id).filter((id) => !add.includes(id))
        : await rowIds(strapi, attr.target, change.disconnect);

      const target = strapi.contentType(attr.target);
      for (const id of remove.filter((x) => !add.includes(x))) {
        const where = { id, [key]: parentId };
        if (!target.attributes[key].required) await children.updateMany({ where, data: { [key]: null } });
        // A lineup entry, attendance or tag is only a link: taking it off the list removes it.
        else if (TABLES[target.collectionName].link) await children.deleteMany({ where });
        else throw new errors.ValidationError(`Something in ${name} can't be taken off here. Open that ${target.info.displayName.toLowerCase()} and delete it, or move it to another entry.`);
      }
      for (const id of add) await children.update({ where: { id }, data: { [key]: parentId } });
    }
    if (artists && ctx.action === "clone") await forms.copyArtists(ctx.params.documentId, parentId, sql);
    if (artists?.change) {
      await forms.saveArtists(ctx.uid, parentId, artists.change, (ref) => rowId(strapi, artists.target, ref), sql);
    }
    await forms.carryOver(ctx, parentId, given, sql);
    // Rules checked at commit, checked now so a refusal can be explained.
    await strapi.db.connection.raw("set constraints all immediate").transacting(trx);
    return result;
  });
}

module.exports = { relationMiddleware };
