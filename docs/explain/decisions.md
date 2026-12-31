# Decisions

## Log

### 2026-12-31 — Five types in Strapi, with pictures on the forms

- **Decision:** show only Show, Artist, Venue, Festival and Photo in the admin and hide the other 15 types. Artists, status, flyer and photos are fields on the show, kept in step with the app's tables by triggers one way (`forms.sql`) and on save the other way (`forms.js`).
- **Why:** adding a show in Strapi took entries in four types and typing storage keys by hand.
- **Alternatives:** merging the tables into fewer (a risky move of the whole log and a rewrite of the API's queries, for the same forms); Strapi's media tables as the only record of pictures (every image query in the API would change).
- **Consequences:** each picture has an entry in Strapi's media library as well as its key in the app's table. Going back past this version needs `cms/scripts/undo-forms.sql` first.

### 2026-12-30 — Strapi is the backend; Redis caches pages

- **Decision:** the app's API runs inside Strapi (`cms/app`, served at `/api`) and the Fastify server is gone. Page reads are cached in Redis and cleared by triggers on the tables.
- **Why:** one backend to run and deploy instead of two; pages that rarely change shouldn't be worked out on every visit.
- **Alternatives:** Strapi's generated REST API (doesn't cover the stats, merges, uploads or festival logic, and every page would need rewriting); clearing the cache from the app's code only (would miss edits in `/admin` and by the worker).
- **Consequences:** if Strapi is down the app is down, not just `/admin`. An API change means rebuilding the `cms` image (seconds; `docker compose watch cms`). The API keeps using SQL views and Drizzle. Any change clears the whole cache, which is fine at this size.

### 2026-12-30 — Strapi's login is the only login

- **Decision:** remove the app's login, setup and password pages. Opening Strapi's panel signed in as a Super Admin starts the app's own session; logging out ends it. Supersedes `/setup` from "One account".
- **Why:** two logins for one person; Strapi already has one.
- **Alternatives:** the API checking Strapi's cookie on each request (it's rotated on use, so checking could sign Strapi out); no login at all (anyone on the tailnet could edit).
- **Consequences:** the app needs one visit to `/admin` to sign in.

### 2026-12-30 — Strapi owns the database, served at `/admin`

- **Decision:** Strapi 5 (`cms/`) owns every table; the API and worker read and write the same rows through SQL views with the old names. The app's own `/admin/*` pages moved to `/account/*`.
- **Why:** a ready-made admin for all the data, without rewriting the queries or keeping two copies in sync.
- **Alternatives:** the API calling Strapi's REST API (slower, a rewrite, no SQL for stats); copying data to Strapi on a schedule (two copies that drift); pointing Strapi at the old tables (it needs its own ids and would alter them).
- **Consequences:** views can't take `ON CONFLICT` or `TRUNCATE`, so `packages/shared/src/db/upsert.ts` does inserts-or-updates; a new field is added in three places (README → Schema changes); Strapi upgrades to keep up with. The original tables stay in `legacy` until dropped; `cms/scripts/undo-move.sql` goes back.

### 2026-12-20 — HTTPS through the mini's Caddy, same-origin media

- **Decision:** serve at `https://tinnitus.self.ryanjpeterson.dev` through Caddy; `MINIO_PUBLIC_URL` empty so media links are `/tagg-media/...`; `APP_URL` stays `http://`.
- **Why:** HTTPS without per-app `tailscale serve`; absolute `http://` media links are blocked on an HTTPS page; an `https://` `APP_URL` would make the session cookie secure-only and sign out the HTTP address and the iOS shell.
- **Alternatives:** keep `tailscale serve` on the `ts.net` name (Caddy now uses the mini's Tailscale port 443); move everything to HTTPS including the iOS shell.
- **Consequences:** both addresses work; email and ntfy links still use the HTTP address. Funnel (README) would now replace Caddy on 443.

### 2026-11-04 — iOS app as a live Capacitor shell

- **Decision:** `native/` loads `http://macmini:4444`; free Apple ID signing.
- **Why:** deploys reach the phone without rebuilding.
- **Alternatives:** the Home Screen web app only.
- **Consequences:** rebuild every 7 days on a free Apple ID.

### 2026-11 — One account

- **Decision:** remove signup, invites and email verification; `/setup` creates the only account.
- **Why:** it's a personal tool; less auth surface to keep.
- **Alternatives:** keep multi-user.
- **Consequences:** sharing means running another copy; "multi-user social" is effectively off the table.

### 2026-11-03 — Notifications by ntfy and Gmail from the worker

- **Decision:** the worker sends; ntfy self-hosted with ntfy.sh upstream; Gmail app password; Mailpit dev-only. Became the jimbo-notify standard.
- **Why:** instant iOS pushes and email with no paid service.
- **Alternatives:** Web Push (needs HTTPS), a paid email API.
- **Consequences:** the engine is inline, not jimbo-notify's verbatim copy.

### 2026-11-03 — CalVer releases

- **Decision:** versions like 2026.11.0.
- **Why:** an app, not a library; dates say more than numbers.
- **Consequences:** one tag so far.

### 2026-10-23 — Split jimbo.ui out of this app

- **Decision:** the look and kit became the shared jimbo.ui; this app is its pilot.
- **Why:** reuse across apps.
- **Consequences:** frequent jimbo.ui updates here; new patterns tried here first.

### 2026-05 — Hand-applied SQL migrations (replaced by Strapi, 2026-12-30)

- **Decision:** migrations 0005+ written and applied by hand with psql.
- **Why:** control over data changes on a precious database.
- **Alternatives:** drizzle-kit migrate.
- **Consequences:** a deploy step to remember.
