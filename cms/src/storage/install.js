/**
 * Connects the app to Strapi's tables. Runs when Strapi starts, after Strapi has
 * created or updated its own tables, in one transaction:
 *
 *   1. First start only: if `public` still holds the app's original tables, copy
 *      every row into Strapi's, move the originals to the `legacy` schema (kept,
 *      not deleted), and compare the two row by row. Any difference stops
 *      everything and puts it all back.
 *   2. Create the views, keys and show rules (again only when they changed).
 */
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { Client } = require("pg");
const { SCHEMA, LEGACY, TABLES } = require("./model");
const { tables, viewsSql, constraintsSql, dropViewsSql } = require("./sql");

const read = (name) => fs.readFileSync(path.join(__dirname, name), "utf8");
const rulesSql = () => read("rules.sql");
const placesSql = () => read("places.sql");
const formsSql = () => read("forms.sql").replaceAll("/tagg-media/", `/${process.env.MINIO_BUCKET || "tagg-media"}/`);

/** Changes whenever a content type or this folder does. */
function fingerprint() {
  const hash = createHash("sha256").update(viewsSql()).update(constraintsSql()).update(rulesSql()).update(placesSql()).update(formsSql());
  const api = path.join(__dirname, "..", "api");
  for (const name of fs.readdirSync(api).sort()) {
    hash.update(fs.readFileSync(path.join(api, name, "content-types", name, "schema.json")));
  }
  return hash.digest("hex");
}

async function connect() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  return client;
}

async function installed(client) {
  const { rows } = await client.query(`select to_regclass('${SCHEMA}.tagg_storage') is not null as has`);
  if (!rows[0].has) return null;
  const r = await client.query(`select fingerprint from ${SCHEMA}.tagg_storage`);
  return r.rows[0]?.fingerprint ?? null;
}

/** Which of the app's names in `public` are still real tables. */
async function originalTables(client) {
  const { rows } = await client.query(
    `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and c.relname = any($1)`,
    [tables],
  );
  return rows.map((r) => r.relname);
}

async function moveOriginals(client, log) {
  // Nothing may write while the rows move.
  await client.query(`lock table ${tables.map((t) => `public.${t}`).join(", ")} in access exclusive mode`);
  const columns = {};
  for (const t of tables) {
    const { rows } = await client.query(`select count(*)::int n from ${SCHEMA}.${t}`);
    if (rows[0].n > 0) throw new Error(`${SCHEMA}.${t} already has rows, but public.${t} is still an original table. Nothing was changed.`);
    const { rows: actual } = await client.query(
      `select column_name from information_schema.columns where table_schema = 'public' and table_name = $1 order by ordinal_position`, [t]);
    // Columns added since the move come last and start empty.
    const got = actual.map((r) => r.column_name).join(",");
    const want = Object.keys(TABLES[t].columns).slice(0, actual.length).join(",");
    columns[t] = got;
    if (want !== got) throw new Error(`public.${t} has columns ${got}, expected ${want}. Apply cms/drizzle/*.sql first.`);
  }

  await client.query(`create schema if not exists ${LEGACY}`);
  // The old rules move with the old tables, so the new ones are the only ones in use.
  const { rows: fns } = await client.query(
    `select p.oid::regprocedure::text as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = any($1)`,
    [["tagg_slugify", "concert_headliner_hint", "event_series_fill_brand", "festival_brand", "artists_rename_refresh_hint", "concert_artists_check_billing",
      "concert_artists_refresh_hint", "event_series_reslug_days", "venues_reslug_shows", "concerts_widen_festival", "concerts_derive", "concerts_remove_empty_festival"]],
  );
  for (const f of fns) await client.query(`alter function ${f.sig} set schema ${LEGACY}`);
  for (const t of [...tables, "password_reset_tokens"]) await client.query(`alter table if exists public.${t} set schema ${LEGACY}`);

  await client.query(viewsSql());
  for (const t of tables) {
    const cols = columns[t];
    await client.query(`insert into public.${t} (${cols}) select ${cols} from ${LEGACY}.${t} order by ctid`);
    const { rows } = await client.query(`select
      (select count(*) from ${LEGACY}.${t})::int as was,
      (select count(*) from public.${t})::int as now,
      (select count(*) from (select ${cols} from ${LEGACY}.${t} except select ${cols} from public.${t}) d)::int as lost,
      (select count(*) from (select ${cols} from public.${t} except select ${cols} from ${LEGACY}.${t}) d)::int as extra`);
    const { was, now, lost, extra } = rows[0];
    if (was !== now || lost || extra) throw new Error(`${t}: ${was} rows became ${now} (${lost} missing or changed, ${extra} unexpected).`);
    log(`moved ${t}: ${now} rows, all identical`);
  }
}

async function install(log = console.log) {
  const client = await connect();
  try {
    const want = fingerprint();
    await client.query("begin");
    await client.query("select pg_advisory_xact_lock(hashtext('tagg:storage'))");
    const originals = await originalTables(client);
    if (originals.length === 0 && (await installed(client)) === want) {
      await client.query("rollback");
      return;
    }
    if (originals.length > 0) {
      if (originals.length !== tables.length) {
        throw new Error(`Only some original tables are in public (${originals.join(", ")}). Apply cms/drizzle/*.sql first.`);
      }
      log("moving the app's data into Strapi");
      await moveOriginals(client, log);
    } else {
      await client.query(viewsSql());
    }
    await client.query(constraintsSql());
    await client.query(rulesSql());
    await client.query(placesSql());
    await client.query(`update ${SCHEMA}.concert_artists set label = null; update ${SCHEMA}.concert_attendees set label = null;
      update ${SCHEMA}.photos set label = null; update ${SCHEMA}.photo_artists set label = null;
      update ${SCHEMA}.setlists set label = null; update ${SCHEMA}.setlist_lookups set label = null;`);
    await client.query(formsSql());
    await client.query(`create table if not exists ${SCHEMA}.tagg_storage (id boolean primary key default true check (id), fingerprint text not null, installed_at timestamptz not null default now())`);
    await client.query(`insert into ${SCHEMA}.tagg_storage (fingerprint) values ($1) on conflict (id) do update set fingerprint = excluded.fingerprint, installed_at = now()`, [want]);
    await client.query("commit");
    log("views, keys and show rules are up to date");
  } catch (err) {
    await client.query("rollback").catch(() => {});
    throw err;
  } finally {
    await client.end();
  }
}

/**
 * Before Strapi starts: make its schema, and if a content type changed, take the
 * views down first, because Postgres won't alter a column a view uses.
 */
async function prepare(log = console.log) {
  const client = await connect();
  try {
    await client.query(`create schema if not exists ${SCHEMA}`);
    const have = await installed(client);
    if (have && have !== fingerprint() && (await originalTables(client)).length === 0) {
      log("content types changed: rebuilding the app's views");
      await client.query(dropViewsSql());
      await client.query(`delete from ${SCHEMA}.tagg_storage`);
    }
  } finally {
    await client.end();
  }
}

module.exports = { install, prepare };
