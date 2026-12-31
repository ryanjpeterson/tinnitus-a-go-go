/** Builds the views the API and worker use, and the triggers that write through them, from model.js. */
const { SCHEMA, ENUMS, TABLES, columnsOf } = require("./model");

const isEnum = (t) => t in ENUMS;
const viewType = (t) => (isEnum(t) ? `public.${t}` : t);
const indent = (lines, by = "  ") => lines.map((l) => by + l).join("\n");

/** View value → stored value. Strapi keeps timestamps as UTC without a zone, and enums and uuids as text. */
function toStored(c, value) {
  if (c.type === "timestamptz") return `(${value}) at time zone 'UTC'`;
  if (isEnum(c.type) || c.type === "uuid") return `(${value})::text`;
  return value;
}
function toView(c) {
  if (c.kind === "doc") return "t.document_id::uuid";
  if (c.type === "timestamptz") return `t.${c.column} at time zone 'UTC'`;
  if (c.type === "text") return `t.${c.column}::text`;
  if (isEnum(c.type) || c.type === "uuid") return `t.${c.column}::${viewType(c.type)}`;
  return `t.${c.column}`;
}
const withDefault = (c, value) =>
  c.default ? `coalesce(${value}, ${c.default}${isEnum(c.type) ? `::${viewType(c.type)}` : ""})` : value;

function enumsSql() {
  return Object.entries(ENUMS)
    .map(([name, values]) => `do $$ begin
  if to_regtype('public.${name}') is null then
    create type public.${name} as enum (${values.map((v) => `'${v}'`).join(", ")});
  end if;
end $$;`)
    .join("\n");
}

function viewSql(table) {
  const joins = [];
  const select = columnsOf(table).map((c) => {
    if (c.kind !== "rel") return `${toView(c)} as ${c.name}`;
    const alias = `r_${c.name}`;
    joins.push(`${c.required ? "join" : "left join"} ${SCHEMA}.${c.target} ${alias} on ${alias}.id = t.${c.column}`);
    return `${alias}.document_id::uuid as ${c.name}`;
  });
  return `create or replace view public.${table} as
select
${indent(select).replace(/\n/g, ",\n")}
from ${SCHEMA}.${table} t
${joins.join("\n")};`;
}

/** Finds the stored row a view row came from. */
function match(table, rec) {
  return TABLES[table].key
    .map((k) => {
      const c = columnsOf(table).find((x) => x.name === k);
      if (c.kind === "doc") return `t.document_id = ${rec}.${k}::text`;
      if (c.kind === "rel") return `t.${c.column} = (select id from ${SCHEMA}.${c.target} where document_id = ${rec}.${k}::text)`;
      return `t.${c.column} = ${toStored(c, `${rec}.${k}`)}`;
    })
    .join(" and ");
}

function writeSql(table) {
  const cols = columnsOf(table);
  const rels = cols.filter((c) => c.kind === "rel");
  const has = (n) => cols.some((c) => c.name === n);
  const viewMatch = TABLES[table].key.map((k) => `v.${k} = new.${k}`).join(" and ");
  const doc = cols.find((c) => c.kind === "doc");

  const checks = cols
    .filter((c) => c.required && c.kind !== "doc")
    .map((c) => `if new.${c.name} is null then raise not_null_violation using message = 'null value in column "${c.name}" of "${table}"', table = '${table}', column = '${c.name}'; end if;`);
  const defaults = cols.filter((c) => c.default).map((c) => `new.${c.name} := ${withDefault(c, `new.${c.name}`)};`);
  const lookups = rels.flatMap((c) => [
    `if new.${c.name} is not null then`,
    `  select id into f_${c.name} from ${SCHEMA}.${c.target} where document_id = new.${c.name}::text;`,
    `  if f_${c.name} is null then raise foreign_key_violation using message = format('%s %s is not in "${c.target}"', '${c.name}', new.${c.name}), table = '${table}', column = '${c.name}'; end if;`,
    `end if;`,
  ]);
  const declare = rels.map((c) => `f_${c.name} integer;`);

  const stored = cols.map((c) => [c.column, c.kind === "doc" ? `new.${c.name}::text` : c.kind === "rel" ? `f_${c.name}` : toStored(c, `new.${c.name}`)]);
  const utcNow = "now() at time zone 'UTC'";
  if (!doc) stored.push(["document_id", "gen_random_uuid()::text"]);
  if (!has("created_at")) stored.push(["created_at", utcNow]);
  if (!has("updated_at")) stored.push(["updated_at", has("created_at") ? "new.created_at at time zone 'UTC'" : utcNow]);
  stored.push(["published_at", utcNow]);

  // Only columns this statement changed: a rule may have updated the row since it was read.
  const set = cols
    .filter((c) => c.kind !== "doc")
    .map((c) => `${c.column} = case when new.${c.name} is distinct from old.${c.name} then ${c.kind === "rel" ? `f_${c.name}` : toStored(c, `new.${c.name}`)} else t.${c.column} end`);
  if (!has("updated_at")) set.push(`updated_at = ${utcNow}`);

  const fn = (op, decl, body) => `create or replace function ${SCHEMA}.${table}_view_${op}() returns trigger language plpgsql as $fn$
declare
${indent(decl)}
begin
${indent(body)}
end $fn$;
create or replace trigger ${table}_${op} instead of ${op} on public.${table}
  for each row execute function ${SCHEMA}.${table}_view_${op}();`;

  return [
    fn("insert", declare, [
      ...defaults, ...checks, ...lookups,
      `insert into ${SCHEMA}.${table} (${stored.map(([c]) => c).join(", ")})`,
      `values (${stored.map(([, v]) => v).join(", ")});`,
      `select v.* into new from public.${table} v where ${viewMatch};`,
      `return new;`,
    ]),
    fn("update", declare, [
      ...(doc ? [`if new.${doc.name} is distinct from old.${doc.name} then raise exception 'ids cannot change'; end if;`] : []),
      ...checks, ...lookups,
      `update ${SCHEMA}.${table} t set`,
      set.map((s) => "  " + s).join(",\n  "),
      `where ${match(table, "old")};`,
      `if not found then return null; end if;`,
      `select v.* into new from public.${table} v where ${viewMatch};`,
      `return new;`,
    ]),
    fn("delete", [], [
      `delete from ${SCHEMA}.${table} t where ${match(table, "old")};`,
      `if not found then return null; end if;`,
      `return old;`,
    ]),
  ].join("\n");
}

/** Keys the app has always relied on, plus an index per foreign key. */
function indexSql(table) {
  const cols = columnsOf(table);
  const out = [
    `create unique index if not exists ${table}_document_id_uq on ${SCHEMA}.${table} (document_id);`,
    // What `where id = $1` on the view compares.
    `create index if not exists ${table}_document_uuid_idx on ${SCHEMA}.${table} ((document_id::uuid));`,
    ...Object.entries(TABLES[table].unique ?? {}).map(([name, on]) => `create unique index if not exists ${name} on ${SCHEMA}.${table} (${on});`),
    ...cols.filter((c) => c.kind === "rel").map((c) => `create index if not exists ${table}_${c.column}_idx on ${SCHEMA}.${table} (${c.column});`),
  ];
  // A bad uuid would break every read of the view, so it can't be stored.
  for (const c of cols.filter((x) => x.kind === "doc" || x.type === "uuid")) {
    const name = `${table}_${c.column}_is_uuid`;
    out.push(`alter table ${SCHEMA}.${table} drop constraint if exists ${name};
alter table ${SCHEMA}.${table} add constraint ${name} check (${c.column} ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$');`);
  }
  return out.join("\n");
}

const LEAVING = { concerts: "tagg.deleting_show", venues: "tagg.deleting_venue" };

/** What the old foreign keys did: children go with their parent (Strapi's own keys only set null). */
function cascadeSql() {
  const children = {};
  for (const table of Object.keys(TABLES))
    for (const c of columnsOf(table)) if (c.kind === "rel" && c.cascade) (children[c.target] ??= []).push([table, c.column]);
  return Object.entries(children)
    .map(([parent, list]) => `create or replace function ${SCHEMA}.${parent}_cascade() returns trigger language plpgsql as $fn$
begin
${LEAVING[parent] ? `  -- The rules must not touch a row that is on its way out.\n  perform set_config('${LEAVING[parent]}', old.id::text, true);\n` : ""}${indent(list.map(([t, c]) => `delete from ${SCHEMA}.${t} where ${c} = old.id;`))}
  return old;
end $fn$;
create or replace trigger ${parent}_cascade before delete on ${SCHEMA}.${parent}
  for each row execute function ${SCHEMA}.${parent}_cascade();`)
    .join("\n");
}

/** A row that needs a parent (a lineup entry its show) can't be left without one. Checked at commit. */
function orphanSql(table) {
  const required = columnsOf(table).filter((c) => c.kind === "rel" && c.required);
  if (required.length === 0) return "";
  const missing = required.map((c) => `${c.column} is null`).join(" or ");
  const act = `if exists (select 1 from ${SCHEMA}.${table} where id = new.id and (${missing})) then
    raise not_null_violation using message = '"${table}" needs its ${required.map((c) => c.name).join(", ")}';
  end if;`;
  return `create or replace function ${SCHEMA}.${table}_no_orphans() returns trigger language plpgsql as $fn$
begin
  ${act}
  return null;
end $fn$;
drop trigger if exists ${table}_no_orphans on ${SCHEMA}.${table};
create constraint trigger ${table}_no_orphans after insert or update on ${SCHEMA}.${table}
  deferrable initially deferred for each row when (${required.map((c) => `new.${c.column} is null`).join(" or ")})
  execute function ${SCHEMA}.${table}_no_orphans();`;
}

const tables = Object.keys(TABLES);
module.exports = {
  tables,
  /** Safe to run again at any time. */
  viewsSql: () => [enumsSql(), ...tables.map(viewSql), ...tables.map(writeSql)].join("\n\n"),
  constraintsSql: () => [...tables.map(indexSql), cascadeSql(), ...tables.map(orphanSql)].join("\n\n"),
  dropViewsSql: () => tables.map((t) => `drop view if exists public.${t};`).join("\n"),
};
