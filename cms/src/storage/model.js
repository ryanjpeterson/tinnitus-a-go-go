/**
 * How the app's tables map onto Strapi's.
 *
 * Strapi stores everything in the `strapi` schema with integer ids. The app's API
 * (app/) and the worker keep using the names and uuids they always had, through views of the
 * same name in `public` (sql.js builds them from this file).
 *
 * Column kinds:
 *   uuid id    "doc"            Strapi's document_id, exposed as the uuid id
 *   relation   "->table"        an integer foreign key, exposed as that row's uuid;
 *                               "->table!" is required and deleted with its parent
 *   others     the Postgres type the view exposes; "!" = required, "=x" = default
 *
 * `link: true` marks rows that only join two others; see relations.js.
 *
 * Column order is the order the tables had, which `insert … select *` in merge.ts relies on.
 */
const SCHEMA = "strapi";
const LEGACY = "legacy";

const ENUMS = {
  concert_type: ["concert", "festival_day"],
  import_status: ["queued", "running", "completed", "failed"],
  attendance_status: ["interested", "attending", "attended", "missed", "cancelled"],
  concert_artist_role: ["headliner", "co_headliner", "support"],
  photo_kind: ["flyer", "ticket", "photo", "poster", "video"],
};

const now = "timestamptz!=now()";

// Parents before children: the import runs in this order.
const TABLES = {
  users: {
    key: ["id"],
    columns: {
      id: "doc", username: "text!", email: "text!", password_hash: "text!", display_name: "text", avatar_key: "text", bio: "text",
      is_admin: "bool!=false", totp_secret: "text", created_at: now, updated_at: now, calendar_token: "text", notify_prefs: "jsonb!='{}'::jsonb",
    },
    unique: { users_username_lower_uq: "lower(username)", users_email_lower_uq: "lower(email)", users_calendar_token_unique: "calendar_token" },
  },
  sessions: {
    key: ["id"],
    // The view's text id is the token's hash.
    physical: { id: "token_hash" },
    columns: { id: "text!", user_id: "->users!", expires_at: "timestamptz!", created_at: now, last_used_at: now, user_agent: "text", ip_address: "text" },
    unique: { sessions_token_hash_uq: "token_hash" },
  },
  auth_events: {
    key: ["id"],
    physical: { meta: "details" }, // "meta" is a reserved name in Strapi
    columns: { id: "doc", kind: "text!", user_id: "->users", ip_address: "text", user_agent: "text", meta: "jsonb", created_at: now },
  },
  artists: {
    key: ["id"],
    columns: {
      id: "doc", name: "text!", slug: "text!", mbid: "text", genre: "text", image_key: "text", bio: "text",
      created_at: now, enriched_at: "timestamptz", image_source: "text",
    },
    unique: { artists_slug_unique: "slug", artists_mbid_unique: "mbid" },
  },
  venues: {
    key: ["id"],
    columns: {
      id: "doc", name: "text!", slug: "text!", city: "text", region: "text", country: "text", lat: "float8", lng: "float8",
      capacity: "int4", created_at: now, image_key: "text",
      address: "text", history: "text",
    },
    unique: { venues_slug_unique: "slug" },
  },
  venue_aliases: {
    key: ["id"],
    columns: {
      id: "doc", canonical_venue_id: "->venues!", name: "text!", slug: "text!", active_from: "date", active_until: "date", notes: "text", created_at: now,
    },
    unique: { venue_aliases_slug_key: "slug" },
  },
  event_series: {
    key: ["id"],
    columns: {
      id: "doc", name: "text!", slug: "text!", year: "int4", created_at: now, venue_id: "->venues", start_date: "date", end_date: "date",
      flyer_key: "text", flyer_hash: "text", event_notes: "text", source_url: "text", updated_at: now, brand: "text",
    },
    unique: { event_series_slug_unique: "slug", event_series_name_year_uq: "name, year" },
  },
  concerts: {
    key: ["id"],
    columns: {
      id: "doc", date: "date!", date_is_approximate: "bool!=false", venue_id: "->venues", event_series_id: "->event_series",
      type: "concert_type!='concert'", headliner_hint: "text", event_notes: "text", source_url: "text", created_by_user_id: "->users",
      created_at: now, updated_at: now, flyer_key: "text", flyer_hash: "text",
      slug: "text", // filled in by concerts_derive
    },
    unique: { concerts_slug_uq: "slug" },
  },
  concert_artists: {
    key: ["concert_id", "artist_id"],
    columns: {
      concert_id: "->concerts!", artist_id: "->artists!", role: "concert_artist_role!='support'", set_order: "int4", appearance_notes: "text",
      created_at: now, stage_name: "text",
    },
    unique: { concert_artists_pk: "concert_id, artist_id", concert_artists_one_headliner_uq: "concert_id) where (role = 'headliner'" },
    link: true,
  },
  concert_attendees: {
    key: ["user_id", "concert_id"],
    columns: {
      user_id: "->users!", concert_id: "->concerts!", status: "attendance_status!='interested'", attended_confirmed_at: "timestamptz",
      personal_notes: "text", ticket_price_paid: "int4", ticket_price_currency: "text", created_at: now, updated_at: now,
    },
    unique: { concert_attendees_pk: "user_id, concert_id" },
    link: true,
  },
  photos: {
    key: ["id"],
    columns: {
      id: "doc", concert_id: "->concerts!", uploaded_by_user_id: "->users", kind: "photo_kind!='photo'", object_key: "text!", width: "int4",
      height: "int4", duration_sec: "int4", taken_at: "timestamptz", variants: "jsonb", created_at: now, set_order: "int4", content_hash: "text",
    },
  },
  photo_artists: {
    key: ["photo_id", "artist_id"],
    columns: { photo_id: "->photos!", artist_id: "->artists!", created_at: now },
    unique: { photo_artists_pk: "photo_id, artist_id" },
    link: true,
  },
  setlists: {
    key: ["id"],
    // artist_id is optional but still goes with its artist.
    cascade: ["artist_id"],
    columns: { id: "doc", concert_id: "->concerts!", artist_id: "->artists", setlistfm_id: "text", fetched_at: "timestamptz", created_at: now },
    unique: { setlists_setlistfm_id_unique: "setlistfm_id" },
  },
  setlist_songs: {
    key: ["id"],
    columns: {
      id: "doc", setlist_id: "->setlists!", position: "int4!", song_name: "text!", is_cover: "bool!=false", cover_artist: "text", notes: "text", set_name: "text",
    },
  },
  setlist_lookups: {
    key: ["concert_id", "artist_id"],
    columns: { concert_id: "->concerts!", artist_id: "->artists!", attempts: "int4!=0", last_result: "text", last_checked_at: "timestamptz" },
    unique: { setlist_lookups_pk: "concert_id, artist_id" },
    link: true,
  },
  imports: {
    key: ["id"],
    columns: {
      id: "doc", user_id: "->users!", object_key: "text!", original_filename: "text", status: "import_status!='queued'", total_rows: "int4!=0",
      processed_rows: "int4!=0", error_count: "int4!=0", errors_sample: "jsonb", summary: "jsonb", started_at: "timestamptz",
      finished_at: "timestamptz", created_at: now,
    },
  },
  merge_log: {
    key: ["id"],
    columns: {
      id: "doc", entity_type: "text!", kept_id: "uuid!", removed_id: "uuid!", kept_name: "text!", removed_name: "text!", snapshot: "jsonb!",
      user_id: "->users", created_at: now, undone_at: "timestamptz",
    },
  },
  duplicate_dismissals: {
    key: ["entity_type", "id_a", "id_b"],
    columns: { entity_type: "text!", id_a: "uuid!", id_b: "uuid!", created_at: now },
    unique: { duplicate_dismissals_pk: "entity_type, id_a, id_b" },
  },
  notifications_sent: {
    key: ["user_id", "key"],
    columns: { user_id: "->users!", key: "text!", sent_at: now },
    unique: { notifications_sent_pk: "user_id, key" },
    link: true,
  },
  storage_orphans: { key: ["key"], columns: { key: "text!", created_at: now }, unique: { storage_orphans_pk: "key" } },
  site_copy: {
    key: ["key"],
    columns: { key: "text!", value: "text!=''", description: "text", section: "text!='general'", updated_at: now },
    unique: { site_copy_pk: "key" },
  },
};

/** "->users!" / "text!='x'" → parts. */
function parseColumn(table, name, spec) {
  const def = TABLES[table];
  const column = def.physical?.[name] ?? name;
  if (spec === "doc") return { name, column: "document_id", kind: "doc", required: true, default: "gen_random_uuid()" };
  if (spec.startsWith("->")) {
    const required = spec.endsWith("!");
    const target = spec.slice(2).replace("!", "");
    return { name, column, kind: "rel", target, required, cascade: required || Boolean(def.cascade?.includes(name)) };
  }
  const [, type, bang, dflt] = /^(\w+)(!)?(?:=(.+))?$/.exec(spec);
  return { name, column, kind: "value", type, required: Boolean(bang), default: dflt };
}

const columnsOf = (table) => Object.entries(TABLES[table].columns).map(([n, s]) => parseColumn(table, n, s));

module.exports = { SCHEMA, LEGACY, ENUMS, TABLES, columnsOf };
