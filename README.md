# tinnitus a-go-go

A personal concert log for people who still believe the next show is worth the ringing.
Self-hosted with a single account, served from a personal Mac over Tailscale. To use it yourself, clone it and run your own.

How and why it works: `Apps/tinnitus-a-go-go.md` in the Obsidian vault (`/Volumes/jimbos-sloppydrive/obsidian/vaults/jimbo`).

> **Current status:** Phase 14 complete — PWA support for iOS/desktop (installable, splash screens), Last.fm artist enrichment (auto-fetch bio, genre, MusicBrainz ID; scheduled worker enriches 50 artists/hour), URL import for venue/artist photos.

---

## Prerequisites

Everything runs inside Docker, so the only hard requirements are **Docker** and **Git**. `Node` + `pnpm` are only needed if you want to run scripts outside the containers.

| Tool | Required for | Min version |
|---|---|---|
| [Docker Desktop](https://www.docker.com/products/docker-desktop) (Mac/Win) or [Docker Engine](https://docs.docker.com/engine/install/) + Compose plugin (Linux) | Running the stack | Docker 24, Compose v2 |
| [Git](https://git-scm.com) | Cloning the repo | any |
| [Node.js](https://nodejs.org) | Running scripts outside Docker | 22 LTS |
| [pnpm](https://pnpm.io) | Package management outside Docker | 9 |
| [mc (MinIO Client)](https://min.io/docs/minio/linux/reference/minio-mc.html) | `scripts/backup.sh` media backup | any |

---

## Installation

### macOS

```bash
# 1. Homebrew (if not already installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# 2. Core tools
brew install git node pnpm

# 3. Docker Desktop
brew install --cask docker
open /Applications/Docker.app   # start Docker, wait for the whale in the menu bar

# 4. mc — only needed on the machine running backups
brew install minio/stable/mc

# 5. Clone and set up
git clone https://github.com/ryanjpeterson/tinnitus-a-go-go.git
cd tinnitus-a-go-go
cp .env.example .env
# edit .env — at minimum set SESSION_SECRET (openssl rand -base64 32)
```

### Linux (Debian / Ubuntu)

```bash
# 1. Git + Node (via nvm is cleanest)
sudo apt update && sudo apt install -y git curl
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.0/install.sh | bash
source ~/.bashrc
nvm install 22 && nvm use 22

# 2. pnpm
npm install -g pnpm

# 3. Docker Engine + Compose plugin
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER   # allow running docker without sudo
newgrp docker

# 4. mc — only needed on the machine running backups
curl -O https://dl.min.io/client/mc/release/linux-amd64/mc
chmod +x mc && sudo mv mc /usr/local/bin/

# 5. Clone and set up
git clone https://github.com/ryanjpeterson/tinnitus-a-go-go.git
cd tinnitus-a-go-go
cp .env.example .env
# edit .env — at minimum set SESSION_SECRET (openssl rand -base64 32)
```

### Windows (WSL 2 — recommended)

Docker Desktop on Windows works best with the WSL 2 backend.

```powershell
# 1. Enable WSL 2 (run in PowerShell as Administrator)
wsl --install
# Restart, then open the Ubuntu app that was installed

# 2. Inside the Ubuntu WSL shell — follow the Linux steps above
```

If you prefer native Windows without WSL:

```powershell
# Install Chocolatey (PowerShell as Administrator)
Set-ExecutionPolicy Bypass -Scope Process -Force
[System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072
iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))

# Install tools
choco install git nodejs-lts docker-desktop

# Install pnpm
npm install -g pnpm

# mc (MinIO client) — only needed on the machine running backups
choco install minio-client

# Clone (in Git Bash or PowerShell)
git clone https://github.com/ryanjpeterson/tinnitus-a-go-go.git
cd tinnitus-a-go-go
copy .env.example .env
# edit .env
```

> ⚠️ **Windows note:** The `scripts/backup.sh` backup script requires a bash shell. Run it inside WSL or Git Bash. Native Windows cron equivalents (Task Scheduler) are untested.

---

## Quick start

```bash
# 1. clone, then from the repo root:
cp .env.example .env
# edit .env: at minimum replace SESSION_SECRET with `openssl rand -base64 32`

# 2. bring up the stack
docker compose up -d

# 3. open http://localhost:4444/admin and register the first Strapi admin: it's
#    the login for the app too, and becomes the app's one account

# 4. import your concert CSV via the admin UI or CLI (see below)

# 5. optional: show reminders and a weekly recap by ntfy and email — see Notifications
```

Then visit:

| URL                            | What                            |
| ------------------------------ | ------------------------------- |
| <http://localhost:4444>        | Web app                         |
| <http://localhost:4444/admin>  | Strapi: sign in, browse and edit the data |
| <http://localhost:4444/api/health> | API health                  |
| <http://localhost:9001>        | MinIO console                   |
| <http://localhost:8025>        | Mailpit (catches dev email)     |
| <http://localhost:8090>        | ntfy (push notifications)       |

Credentials for everything: see [Dev logins](#dev-logins) below.

---

## Dev logins

> ⚠️ **Dev only.** These values come from `.env.example` and are checked into git. **Never** ship a deployed instance with any of them unchanged — rotate every secret (Postgres password, MinIO creds, `SESSION_SECRET`, SMTP) before sharing access beyond your own machine.

### Web app and Strapi — <http://localhost:4444/admin>

One login, Strapi's. The app has no login page: anyone who can reach it can look around, and its **Admin** button opens Strapi. Signing in there also signs that browser in to the app (adding, editing, Account); *Open the app* in Strapi's menu goes back. Logging out of Strapi signs out of both.

The first visit to `/admin` asks you to register the admin; **do that right after the first start**, because until then anyone who can open the page can. On a fresh install that also creates the app's account. Only Strapi *Super Admins* get into the app.

Forgot the password? Set a new one from the server (it prompts):

```bash
docker compose exec cms npx strapi admin:reset-user-password
```

### MinIO console — <http://localhost:9001>

| Field    | Value                     |
| -------- | ------------------------- |
| Username | `tagg_minio`              |
| Password | `tagg_minio_dev_password` |

S3 API on `:9000` (same credentials). Default bucket: `tagg-media`.

### Mailpit — <http://localhost:8025>

No login. Dev only: catches every email the worker sends (reminders, recaps, tests) so nothing reaches a real inbox. SMTP on `:1025`. It runs when `COMPOSE_PROFILES=mailpit` (set in `.env.example`); production leaves that out and sends through Gmail.

### ntfy — <http://localhost:8090>

No login. The push server the worker posts reminders to; subscribe to `NTFY_PUBLIC_URL/NTFY_TOPIC` in the ntfy app or the web UI here.

### Postgres — `localhost:5432`

| Field    | Value               |
| -------- | ------------------- |
| User     | `tagg`              |
| Password | `tagg_dev_password` |
| Database | `tagg`              |

```bash
# psql shell
docker compose exec db psql -U tagg -d tagg

# or with a GUI (TablePlus, DBeaver, etc.) at localhost:5432 using the above creds
```

### Redis — `localhost:6379`

No auth in dev. Holds cached pages, the BullMQ queues and the setlist.fm call count. Nothing in it is precious: `redis-cli flushall` only costs a slower first page and any queued jobs.

```bash
docker compose exec redis redis-cli
```

### API — <http://localhost:4444/api>

Served by Strapi (`cms/app`). Reading is open; changing anything needs the `tagg_session` cookie, set when you sign in to Strapi. An `X-Cache: HIT` header means the answer came from Redis.

```bash
curl http://localhost:4444/api/health
curl -H "Cookie: tagg_session=<value>" http://localhost:4444/api/auth/me
```

---

## Stack

| Layer          | Choice                                                               |
| -------------- | -------------------------------------------------------------------- |
| Backend        | Strapi 5: owns the Postgres tables, admin at `/admin`, the app's API at `/api` (TypeScript, `cms/app`) |
| DB access      | Drizzle ORM (the API and worker)                                     |
| Database       | Postgres 16                                                          |
| Cache / queue  | Redis 7: page data, cleared on every change; BullMQ jobs              |
| Object store   | MinIO (S3-compatible, swappable for real S3)                         |
| Auth           | Strapi's admin login, which starts the app's own session              |
| Validation     | Zod (shared between API and web)                                     |
| Frontend       | React 19 + Vite + Tailwind CSS 4 + shadcn/ui (via jimbo-ui) + TanStack Query |
| Routing        | React Router v6                                                      |
| Home screen    | Web app manifest + iOS meta tags (no service worker)                 |
| Photo viewer   | Swiper                                                               |
| Maps           | `@vis.gl/react-google-maps` v1 (dark-styled, custom pin; OSM fallback) |
| Image proc.    | Sharp (WebP variants at 200/800/1600 px, EXIF GPS strip) via BullMQ worker |
| Video proc.    | ffmpeg (H.264 MP4 transcode + WebP poster frame) via BullMQ worker   |
| Artist data    | Last.fm API — bio, genre, MusicBrainz ID (optional); photos from Deezer / Wikidata (no key) |
| Setlists       | setlist.fm API (optional) — linking, song cache, automatic finder    |
| Fonts          | Archivo 800 (headings, `font-display`) · Inter (everything else, tabular figures) |
| Notifications  | ntfy (self-hosted push) and email via Nodemailer — Gmail SMTP in production, Mailpit in dev |
| Tests          | Vitest — unit, web ↔ API contract, and a live API smoke test          |
| Dev orchestr.  | Docker Compose                                                        |

---

## Project structure

```
.
├── apps/
│   ├── web/                      Vite + React 19 + Tailwind, add to Home Screen
│   │   ├── nginx.conf            production web server (the Dockerfile's prod stage): SPA, /api and
│   │   │                         /tagg-media proxies, large uploads, no-cache app shell
│   │   ├── public/               favicon, logo, app icons + iPhone splash screens, manifest.webmanifest,
│   │   │                         sw.js (retires the old offline service worker on devices that had it)
│   │   └── src/
│   │       ├── App.tsx           query client, auth, routes; starts the offline-edit outbox and upload queue
│   │       ├── routes/
│   │       │   ├── AppShell.tsx          top bar (search, + add show, account), tab dock
│   │       │   │                         (Home · Shows · Artists · Festivals · Venues), pull to refresh,
│   │       │   │                         offline banner, upload indicator, all in-app routes
│   │       │   ├── StatsPage.tsx         Home: on this day, totals, year in review link, charts, top
│   │       │   │                         artists/venues, milestones, ticket stubs link
│   │       │   ├── YearReviewPage.tsx    one year's recap, with a share image
│   │       │   ├── ConcertsPage.tsx      Shows: Past / Upcoming tabs, month-grouped ticket rows
│   │       │   ├── ConcertDetailPage.tsx one show: banner, festival days, map, share; its sections are in
│   │       │   │                         concert/: FlyerControls, ConcertMetaEditor, AttendanceEditor,
│   │       │   │                         LineupEditor, SetlistSection, PhotoGallery (tagging, tickets, reorder)
│   │       │   ├── CreatePage.tsx        /create, add a show: date, venue, festival, lineup, status
│   │       │   ├── ArtistsPage.tsx / ArtistPage.tsx       artist list and detail
│   │       │   ├── VenuesPage.tsx / VenuePage.tsx         venue list (List | Map) and detail
│   │       │   ├── MapPage.tsx           full-screen venue map with a by-city panel
│   │       │   ├── FestivalsPage.tsx / FestivalDetailPage.tsx  festivals and their days, other years
│   │       │   ├── AddFestivalModal.tsx  new festival with its lineup
│   │       │   ├── Spotlight.tsx         ⌘K search: shows, artists, festivals, venues, songs; filters, pages, actions
│   │       │   ├── TicketsPage.tsx       ticket stub wall
│   │       │   ├── FollowUpPrompt.tsx    daily prompt to resolve past shows still marked attending/interested
│   │       │   ├── AccountPage.tsx       profile, calendar feed, admin links (Notifications, jimbo-ui config)
│   │       │   ├── NotificationsPage.tsx /notifications: channels, reminders, weekly recap, send time, tests
│   │       │   ├── ImportsPage.tsx       admin: CSV import + CSV / JSON / Markdown export
│   │       │   ├── DataCleanupPage.tsx   admin: duplicates, festival suggestions, merges + undo, data health, setlist finder
│   │       │   ├── JimboConfigPage.tsx   admin: jimbo-ui config (/jimbo-ui) — Looks, Colours, Type, Backdrop,
│   │       │   │                         Brand (logo, favicon), Style guide and About tabs
│   │       │   ├── config/ThemePanel.tsx       its Looks, Colours, Type and Backdrop tabs (one draft, one save bar)
│   │       │   ├── config/StyleGuidePanel.tsx  its Style guide tab: every component, live in the current theme
│   │       │   └── RequireAuth, RequireAdmin     route guards
│   │       ├── components/
│   │       │   ├── ui/kit.tsx        the UI kit every page is built from: PageHeader, Hero/Banner,
│   │       │   │                     Section, List, EventRow, EntityRow, MediaCard, LinkCard, StatTile,
│   │       │   │                     RankedList, SearchField, SelectField, Tabs, PillTabs, Pager, Sheet,
│   │       │   │                     ImageViewer, VenueViewSwitch, ShareButton, Loading (skeleton),
│   │       │   │                     EmptyState, StatusBadge
│   │       │   ├── ui/button, card, input, label   primitives
│   │       │   ├── PhotoCarousel.tsx full-screen photo/video viewer (swipe, swipe down to close)
│   │       │   ├── FestivalPicker.tsx  put shows in a festival: pick one or start a new one
│   │       │   ├── VenueAutocomplete.tsx / ArtistAutocomplete.tsx  name inputs that suggest existing ones
│   │       │   ├── UploadIndicator.tsx corner progress ring for background uploads
│   │       │   ├── MapView.tsx       jimbo.ui's themed map (Google Maps; a themed preview without a key)
│   │       │   ├── ServicesPanel.tsx admin: service health links
│   │       │   └── Wordmark.tsx      SVG logo
│   │       ├── lib/
│   │       │   ├── api.ts            typed fetch wrapper + all request/response types
│   │       │   ├── auth-context.tsx  signed-in user
│   │       │   ├── showTitle.ts      one way to name a show (whole bill, festival day)
│   │       │   ├── format.ts         dates and counts
│   │       │   ├── fuzzy.ts          "did you mean …?" (edit distance) for name inputs
│   │       │   ├── useListParams.ts  list state kept in the URL
│   │       │   ├── uploads.ts        background upload queue (pause, resume, retry)
│   │       │   ├── gestures.ts       pull to refresh, horizontal swipes
│   │       │   ├── shareCard.ts      story-sized share images
│   │       │   ├── theme.ts          theme engine: four brand colours → every colour token
│   │       │   ├── useBrand.ts       loads, applies and caches the brand theme
│   │       │   ├── outbox.ts         attendance edits made offline, synced later
│   │       │   └── cn.ts             class-name helper
│   │       └── styles/globals.css   Tailwind 4 import, theme (@theme), type and component classes
│   │
│   └── worker/                   BullMQ worker
│       └── src/jobs/
│           ├── media-processing.ts   photos → WebP variants (EXIF GPS stripped); videos → H.264 + poster;
│           │                         HEIC via ffmpeg
│           ├── csv-import.ts         admin CSV import
│           ├── artist-enrich*.ts     every 5 minutes: Last.fm and MusicBrainz data + automatic photos, stored locally
│           └── setlist-enrich.ts     hourly setlist.fm finder (rate limited, daily budget)
│       └── src/notify/
│           ├── run.ts                show reminders and the weekly recap (every 15 min), tests
│           ├── channels.ts           SMTP (Nodemailer) and ntfy
│           ├── templates.ts          the branded HTML + text emails
│           ├── data.ts, theme.ts     what they're made of; brand colours for email
│           └── preview.ts            pnpm --filter @tagg/worker preview-emails: render them to files
│
├── cms/                          the backend: Strapi 5 (own npm lockfile, not in the pnpm workspace)
│   ├── app/                      the app's API, served by Strapi under /api (TypeScript, bundled into dist-app/)
│   │   ├── index.ts              registers the routes; errors (DB rule → 4xx), rate limit, who's asking
│   │   ├── http.ts               the small helpers the routes are written with
│   │   ├── auth/                 checks sessions (Strapi starts and ends them), auth middleware
│   │   ├── db/                   client.ts (the tables are in packages/shared/src/db)
│   │   ├── routes/
│   │   │   ├── health.ts         /health (process up), /health/deep (database reachable)
│   │   │   ├── auth.ts           me (signing in and out is Strapi's)
│   │   │   ├── notifications.ts  notification settings, send a test (the worker sends)
│   │   │   ├── concerts.ts       shows, split by group into concerts/: read.ts (list, detail by id or
│   │   │   │                     readable slug, follow-up list), write.ts (create, edit, delete),
│   │   │   │                     flyer.ts, lineup.ts (lineup, saved setlists)
│   │   │   ├── festivals.ts      festivals as containers of day shows: list, detail, create, edit,
│   │   │   │                     lineup across days, every-day attendance, flyer, delete
│   │   │   ├── photos.ts         upload, list, reorder, delete, artist tags, ticket stubs
│   │   │   ├── artists.ts        list, detail (times seen, longest gap, top songs), edit, image,
│   │   │   │                     enrichment, tagged photos, setlists
│   │   │   ├── venues.ts         list, map pins, detail (artists seen here), edit, photo, aliases
│   │   │   ├── stats.ts          /concerts/deep-stats (Home) and /concerts/year-review[/:year]
│   │   │   ├── search.ts         /search/index — compact index searched on the device
│   │   │   ├── calendar.ts       private .ics calendar feed + its token
│   │   │   ├── theme.ts          brand theme: colours, logo and favicon uploads
│   │   │   ├── export.ts         your log as CSV, JSON or Markdown
│   │   │   ├── setlistfm.ts      setlist.fm proxy (search, by artist, by id/URL)
│   │   │   ├── parseurl.ts       POST /concerts/parse-url — Add show's "paste a ticket link"
│   │   │   └── admin/
│   │   │       ├── imports.ts    CSV import queue
│   │   │       └── data.ts       data cleanup: duplicates, merge + undo, health checks, setlist finder
│   │   ├── lib/
│   │   │   ├── cache.ts          page data cached in Redis, cleared on every change
│   │   │   ├── rate-limit.ts     requests per caller
│   │   │   ├── show-info.ts      whole-bill lineups and festival day numbers for naming shows
│   │   │   ├── festival-days.ts  festival shows by day, attendance summary, day numbers and length
│   │   │   ├── festival-suggestions.ts  shows that look like a festival (Data cleanup)
│   │   │   ├── storage-orphans.ts  hourly delete of storage files nothing references any more
│   │   │   ├── lineup.ts         billing rules (one headliner, no headliner + co-headliner mix)
│   │   │   ├── setlist-cache.ts  setlist.fm song cache in the database
│   │   │   ├── lastfm.ts         Last.fm bio / genre / MusicBrainz id
│   │   │   ├── event-page.ts     JSON-LD / Open Graph parsing for parse-url
│   │   │   ├── duplicates.ts     likely duplicate venues and artists
│   │   │   ├── merge.ts          merge a duplicate (with an undo snapshot) and undo it
│   │   │   ├── data-health.ts    data health checks and their fixes
│   │   │   ├── safe-fetch.ts     fetch user-supplied URLs without reaching the private network
│   │   │   └── env, queues, redis, s3 (+ mediaUrl, the public URL of a stored file)
│   │   └── scripts/              import-csv (direct to DB), cache-setlists (backfill),
│   │                             requeue-stuck-photos, seed-dev (+ seed/: the concerts, the posters)
│   ├── src/api/                  one content type per table; five show in the admin, the rest are hidden
│   ├── src/storage/              model.js (table map), sql.js (views the app reads and writes), rules.sql
│   │                             (show rules), install.js (the one-time move, view updates), relations.js,
│   │                             forms.js + forms.sql (artists, flyers, photos, status on the forms), layouts.js
│   ├── src/middlewares/          app-session.js: signing in to Strapi signs in to the app; app-api.js: runs app/
│   ├── config/plugins.js         uploads go to MinIO, under strapi/ in the app's bucket
│   ├── drizzle/                  SQL migrations from before Strapi (history — see Schema changes)
│   └── scripts/                  undo-move.sql (puts the original tables back), undo-forms.sql
├── packages/shared/              shared by cms, web and worker: Zod schemas and types (attendance
│                                 statuses, roles), CSV parsing, slugify, queue names; for cms and worker,
│                                 the tables (db/schema.ts, db/upsert.ts), setlist.fm, Last.fm and artist photos
├── docs/
│   └── brand.md                  Tinnitus's brand on jimbo-ui (what's ours vs shared)
├── scripts/
│   ├── backup.sh                 Postgres dump + MinIO mirror with rotation (TAGG_BACKUP_DIR)
│   ├── setup-tailscale.sh        Tailscale overlay setup helper
│   └── venue-coords.sql          one-off venue coordinate fill
├── docker-compose.yml            db, redis, minio (+ minio-init), ntfy, mailpit (dev profile), cms (Strapi: admin and API), worker, web
├── docker-compose.tailscale.yml  overlay: bind ports for the tailnet, Tailscale URLs
├── tests/                        live API smoke test and the web ↔ API contract test (unit tests sit
│                                 in each package's test/)
├── .env.example                  every variable, with safe dev defaults
├── .npmrc                        shamefully-hoist=true so Docker bind mounts resolve workspace deps
├── CHANGELOG.md                  Keep a Changelog, CalVer
└── README.md
```

---

## Design system

The look comes from **[jimbo-ui](https://github.com/ryanjpeterson/jimbo-ui)**,
Ryan's shared brand and UI system, which grew out of this app. Its guide holds
the full rules (brand, colour tokens, templates, type, layout, components,
patterns); **[docs/brand.md](./docs/brand.md)** says which parts are Tinnitus's
own, and `jimbo-ui.json` records the version this app is on. Files marked
"Part of jimbo-ui (foundation)" are copied from jimbo-ui — change them there.
Admins change the look in **Account → jimbo-ui config** (`/jimbo-ui`); its
**Style guide** tab shows every component live in the current theme.

In short: four brand colours (accent, highlight, background and support;
defaults `#A8FF3E`, `#FF3D6E`, `#141416`, `#2EC5FF`), picked from the
templates (each look in light, mid and dark) or fine-tuned in
**Account → jimbo-ui config**,
feed `src/lib/theme.ts`, which derives every colour token (surfaces, borders,
text, tints — light backgrounds flip to dark text) as CSS variables. Tailwind
(v4, themed in `globals.css`'s `@theme`, built by `@tailwindcss/vite`) colours point at those variables, so components never use raw hex. The logo (TINNITUS in the
accent, a-go-go in the highlight) follows the theme unless an uploaded logo replaces it; the favicon is the theme's motif in the accent on the page colour unless one is uploaded.
Archivo 800 for headings, Inter for everything else by default; the theme can change the fonts, weights, spacing and sizes.

---

## Environment variables

All defined in [.env.example](./.env.example). Highlights:

| Variable                   | Purpose                                                           |
| -------------------------- | ----------------------------------------------------------------- |
| `DATABASE_URL`             | Postgres connection string                                        |
| `REDIS_URL`                | Redis connection string                                           |
| `MINIO_ENDPOINT`           | MinIO host (default `minio` inside Docker)                        |
| `MINIO_PORT`               | MinIO port (default `9000`)                                       |
| `MINIO_ROOT_USER`          | MinIO access key                                                  |
| `MINIO_ROOT_PASSWORD`      | MinIO secret key — **rotate before sharing access**               |
| `MINIO_BUCKET`             | Object storage bucket (default `tagg-media`)                      |
| `MINIO_PUBLIC_URL`         | Base for media links; empty = same-origin `/tagg-media/...` (any address) |
| `TIMEZONE`                 | Time zone notifications are scheduled in (default `America/Toronto`) |
| `SMTP_HOST/PORT/USER/PASS/FROM` | Worker email: Gmail (`smtp.gmail.com`, 587, address + app password) in production, Mailpit in dev; blank host turns email off |
| `NTFY_TOPIC`               | ntfy topic for pushes — long and random, it's the password; blank turns ntfy off |
| `NTFY_PUBLIC_URL`          | How your phone reaches ntfy (`http://100.x.x.x:8090`); also the server's base URL |
| `NTFY_URL` / `NTFY_TOKEN`  | How the worker reaches ntfy (default `http://ntfy`) / an access token if you turned on ntfy auth |
| `COMPOSE_PROFILES`         | `mailpit` in dev to run Mailpit; leave out in production          |
| `SESSION_SECRET`           | 32+ byte secret — **regenerate per environment**. Strapi's own secrets are derived from it, so changing it signs `/admin` out |
| `SESSION_COOKIE_NAME`      | Cookie key for session ID                                         |
| `SESSION_TTL_DAYS`         | Session lifetime (default 30)                                     |
| `CORS_ORIGINS`             | Comma-separated allowed web origins                               |
| `RATE_LIMIT_MAX`           | Max requests per window per IP (default 200)                      |
| `RATE_LIMIT_WINDOW`        | Rate-limit window (default `1 minute`)                            |
| `SETLISTFM_API_KEY`        | Optional — setlist.fm lookups in the app, and the worker's hourly automatic setlist finder (passed to cms and worker) |
| `TRAQFREQ_URL`             | Optional — traqfreq's address; adds "Your listening" to the artist, show and year pages |
| `TRAQFREQ_LINK`            | Optional — the address you open traqfreq at, if it isn't `TRAQFREQ_URL` |
| `LASTFM_API_KEY`           | Optional — enables Last.fm artist enrichment (bio, genre, MBID)   |
| `GOOGLE_MAPS_API_KEY`      | Optional — enables embedded maps; OSM link shown when absent      |
| `VITE_GOOGLE_MAPS_API_KEY` | Frontend Maps key (passed to `@vis.gl/react-google-maps`)         |
| `APP_URL`                  | Public app base URL (links in emails, ntfy pushes and the calendar feed) |
| `TAGG_BACKUP_DIR`          | Backup destination path for `scripts/backup.sh` (prod only)      |

---

## Common commands

From the repo root:

```bash
pnpm dev                  # docker compose up (foreground)
pnpm dev:detached         # docker compose up -d
pnpm dev:tailscale        # start with Tailscale overlay (see docker-compose.tailscale.yml)
pnpm setup:tailscale      # one-time script: auto-detects Tailscale IP and patches .env
pnpm down                 # docker compose down (preserves volumes)
pnpm logs                 # follow all logs

docker compose watch cms  # rebuild Strapi and the API when cms/ changes (seconds for the API)

pnpm test                 # unit + web ↔ API contract tests (no stack needed)
pnpm test:smoke           # live API smoke test against the running dev stack (see below)

npm --prefix cms ci       # once: cms has its own dependencies, needed by the next two and pnpm test
pnpm typecheck            # typecheck everything
pnpm build                # build everything

# Dev seed: 50 famous concerts with posters (local only; see Dev seed below)
docker compose exec cms npm run seed -- --wipe
```

### Tests

`pnpm test` runs without the stack: unit tests for the shared helpers (dates, "did you mean", CSV import, Last.fm and event-page parsing, media URLs) and a contract test that every URL `apps/web/src/lib/api.ts` calls is a route the API has.

`pnpm test:smoke` checks the running dev stack: it signs in as the first admin with a short-lived session row (deleted afterwards) and requests every read endpoint the web app uses, expecting 200. It's skipped unless `SMOKE_DATABASE_URL` is set. With `SMOKE_SNAPSHOT_DIR` it also records each response on the first run and fails if a later run differs — run it before and after a refactor. Snapshots hold your data, so keep that folder outside the repo.

```bash
SMOKE_DATABASE_URL=postgres://tagg:<POSTGRES_PASSWORD>@localhost:5432/tagg SMOKE_SNAPSHOT_DIR=/tmp/tagg-smoke pnpm test:smoke
```

---

## API reference

All routes require a valid session cookie (`tagg_session`) unless noted.

### Auth

| Method | Path                  | Description                                              |
| ------ | --------------------- | -------------------------------------------------------- |
| `GET`  | `/health`             | Health check (open, no auth required)                    |
| `GET`  | `/health/deep`        | Database reachability check; 503 if the database is down |
| `GET`  | `/auth/me`            | Returns current user object                              |
| `GET`  | `/notifications`      | Signed in. Notification settings, account email, which channels the worker has set up |
| `PATCH` | `/notifications`     | Signed in. Change settings (reminder days, channels, recap day, send hour, email address) |
| `POST` | `/notifications/test` | Signed in. Send a reminder or recap now (`{ what }`); answers with each channel's result |

### Public (unauthenticated)

| Method | Path                    | Description                                                        |
| ------ | ----------------------- | ------------------------------------------------------------------ |
| `GET`  | `/public/theme`         | Brand theme: the four colours (null = default; support is optional) plus uploaded logo / favicon URLs |

### Concerts

| Method   | Path                          | Description                                                         |
| -------- | ----------------------------- | ------------------------------------------------------------------- |
| `GET`    | `/concerts`                   | Paginated list. Query: `status`, `year`, `q`, `sort`, `page`, `limit` |
| `GET`    | `/concerts/deep-stats`        | Home's data: totals, shows by year / month / day of week, top artists and venues, on this day (with flyers, falling back to the surrounding week; `?localDate=`), milestones, first and latest show (with flyers), top artists with photos, ticket prices |
| `GET`    | `/concerts/year-review`       | Every year with attended shows and its count, newest first (public)  |
| `GET`    | `/concerts/year-review/:year` | One year's recap: totals (vs previous year), new artists/venues, cities, top artists/venues, festivals, most-heard songs, photo/video counts, every show with flyer (public, attended only) |
| `GET`    | `/concerts/followup`          | Past shows still marked attending or interested (the daily follow-up prompt) |
| `GET`    | `/concerts/:idOrSlug`         | Single concert with artists, venue (incl. lat/lng), series, and attendance. Accepts the id, the readable `slug`, or an older `venue-slug-YYYY-MM-DD` / `festival-slug-YYYY-MM-DD` link |
| `POST`   | `/concerts`                   | Create concert + attendee record                                    |
| `PATCH`  | `/concerts/:id`               | Update attendance fields and/or shared concert fields               |
| `DELETE` | `/concerts/:id`               | Remove calling user from the concert's attendee list                |
| `PUT`    | `/concerts/:id/artists`       | Atomically replace the full lineup; accepts `artistId` or `artistName`; rejects 422 if lineup mixes `headliner` + `co_headliner` roles |
| `POST`   | `/concerts/:id/flyer`         | Upload / replace concert flyer (JPEG/PNG/WebP ≤10 MB); SHA-256 dedup |
| `POST`   | `/concerts/:id/flyer/url`     | Import the concert flyer from an image URL (fetched safely server-side) |
| `DELETE` | `/concerts/:id/flyer`         | Remove the concert flyer                                            |
| `POST`   | `/concerts/parse-url`         | Parse an event URL; returns date, venue, artists. Pipeline: JSON-LD → Open Graph meta. Used by Add show's ticket-link import |
| `PUT`    | `/concerts/:id/setlists/:artistId` | Save a setlist.fm link for an artist on this concert           |
| `DELETE` | `/concerts/:id/setlists/:artistId` | Remove a setlist link for an artist                             |

### Photos

| Method   | Path                           | Description                                                  |
| -------- | ------------------------------ | ------------------------------------------------------------ |
| `GET`    | `/concerts/:id/photos`         | List all photos for a concert                                |
| `POST`   | `/concerts/:id/photos`         | Upload photo (JPEG/PNG/WebP ≤30 MB) or video (MP4/MOV/WebM ≤500 MB); queues processing; SHA-256 dedup |
| `PUT`    | `/concerts/:id/photos/order`   | Reorder photos by providing a full ordered array of IDs      |
| `DELETE` | `/photos/:id`                  | Delete photo from MinIO and DB (uploader or admin only)      |
| `PUT`    | `/photos/:id/artists`          | Replace all artist tags on a photo. Body: `{ artistIds: string[] }` |
| `GET`    | `/photos/:id/artists`          | List artists currently tagged in a photo                     |
| `PATCH`  | `/photos/:id`                  | Mark a photo as a ticket stub or back. Body: `{ kind: "ticket" \| "photo" }` |
| `GET`    | `/photos/tickets`              | Every ticket stub with its show (the ticket wall)             |

### Artists

| Method   | Path                      | Description                                                        |
| -------- | ------------------------- | ------------------------------------------------------------------ |
| `GET`    | `/artists`                | Paginated artist list. Query: `q`, `page`, `limit`                 |
| `GET`    | `/artists/:slug`          | Artist detail with concert history and stats                       |
| `PATCH`  | `/artists/:slug`          | Update name, genre, bio, MusicBrainz ID. Slug regenerates on name change |
| `POST`   | `/artists/:slug/image`    | Upload / replace artist image (JPEG/PNG/WebP ≤10 MB)              |
| `POST`   | `/artists/:slug/image/url`| Import artist image from URL                                      |
| `DELETE` | `/artists/:slug/image`    | Remove artist image                                               |
| `POST`   | `/artists/:slug/enrich`   | Fetch bio, genre, MBID from Last.fm immediately                   |
| `POST`   | `/artists/:slug/enrich/queue` | Queue artist for background Last.fm enrichment                |
| `POST`   | `/artists/enrich/bulk`    | Queue all artists missing bio/image for enrichment                |
| `GET`    | `/artists/:slug/photos`   | All photos tagged with this artist (user's concerts only), newest concert first |
| `GET`    | `/artists/:slug/setlists` | All saved setlists for this artist from user's attended concerts   |

### Venues

| Method   | Path                              | Description                                                   |
| -------- | --------------------------------- | ------------------------------------------------------------- |
| `GET`    | `/venues`                         | Paginated venue list. Query: `q`, `page`, `limit`             |
| `GET`    | `/venues/map`                     | Every venue with coordinates, with its show count — the map's pins |
| `GET`    | `/venues/:slug`                   | Venue detail with concert history, stats, artists seen there, and aliases. An alias slug serves the canonical venue (the page then switches to the canonical URL) |
| `PATCH`  | `/venues/:slug`                   | Update name, city, region, country, lat, lng, capacity, address, history. Slug regenerates on name change |
| `POST`   | `/venues/:slug/photo`             | Upload / replace venue cover photo                            |
| `POST`   | `/venues/:slug/photo/url`         | Import venue cover photo from URL                             |
| `DELETE` | `/venues/:slug/photo`             | Remove venue cover photo                                      |
| `POST`   | `/venues/:slug/aliases`           | Add a historical name alias (with optional date range + notes)|
| `DELETE` | `/venues/:slug/aliases/:aliasId`  | Remove a venue alias                                          |

### Festivals

| Method | Path              | Description                                                    |
| ------ | ----------------- | -------------------------------------------------------------- |
| `GET`    | `/festivals`                   | Festival list with day and artist counts and your attendance (summarised from the days) |
| `GET`    | `/festivals/:slug`             | Festival detail built from its shows: lineup (`sets`, `setsByDate`), `days` (each date with its shows — a date can have several sets), each date's first show (`concertsByDate`), attendance summary, stats (`totalDays`, `loggedDays`, `shows`) |
| `POST`   | `/festivals`                   | Create a festival and its day shows (one per lineup date, or per festival date when no lineup is given). With `concertIds`: group those existing shows into it instead — dates and venue come from the shows, and an existing festival of the same name is joined |
| `POST`   | `/festivals/:slug/shows`       | Add existing shows (`concertIds`). They take the festival's name, flyer, and venue if they have none |
| `DELETE` | `/festivals/:slug/shows/:concertId` | Take a show out; it goes back to its own name and URL. Returns `festivalRemoved` — a festival left with no shows is removed |
| `PATCH`  | `/festivals/:slug`             | Edit name, brand, dates, venue, notes, source URL. Dates must still cover the festival's days; a venue change moves the days that were at the old venue |
| `POST`   | `/festivals/:slug/flyer`       | Upload / replace the festival flyer (days without their own flyer show it) |
| `POST`   | `/festivals/:slug/flyer/url`   | Import the festival flyer from an image URL |
| `DELETE` | `/festivals/:slug/flyer`       | Remove the festival flyer |
| `PUT`    | `/festivals/:slug/sets`        | Replace the lineup across the days: dates pick the day, new dates add days, emptied days are removed unless they hold photos or setlists |
| `PATCH`  | `/festivals/:slug/attendance`  | Set your attendance on every day at once. Body: `status` |
| `DELETE` | `/festivals/:slug`             | Ungroup: the festival goes, its shows stay as ordinary shows; each show without a flyer gets its own copy of the festival's |

A festival is a container of day shows (`concerts.type = 'festival_day'`). Each day holds its own lineup and attendance; nothing about lineup or attendance is stored on the festival itself.

### Search & calendar

| Method | Path | Description |
| ------ | ---- | ----------- |
| `GET`  | `/search/index` | Everything searchable in one compact response — artists, venues, festivals (with flyers), shows (with your status and flyer), and setlist songs (as `[song, artist, show index]`). The app filters it on the device in Spotlight (⌘K): `year:`, `status:` and `city:` filters |
| `GET`  | `/calendar/token` | Signed in. Your private calendar-feed token (created on first request) |
| `POST` | `/calendar/token/reset` | Signed in. New token; the old feed link stops working |
| `GET`  | `/calendar/:token.ics` | The feed (no sign-in; the token is the key): shows you're attending or interested in, plus the last year attended, as all-day events |

### Integrations & export

| Method | Path                          | Description                                                        |
| ------ | ----------------------------- | ------------------------------------------------------------------ |
| `GET`  | `/setlistfm/search`           | Proxy to setlist.fm API. Query: `artist`, `date`. Returns empty results gracefully when key absent |
| `GET`  | `/setlistfm/artist/:mbidOrName` | Search setlist.fm for an artist's recent setlists by MBID or name |
| `GET`  | `/setlistfm/setlist/:id`      | Fetch a specific setlist by ID or full setlist.fm URL              |
| `GET`  | `/users/me/export.csv`        | Full CSV export in the original import format, plus a `setlist` column (that artist's setlist for the show as JSON) |
| `GET`  | `/users/me/export.json` · `/users/me/export.md` | The same log as JSON (every show with venue, status, notes, ticket, lineup and setlists) or as a readable Markdown log grouped by year |

### Admin (requires `is_admin = true`)

Data cleanup (`/account/data` in the app):

| Method | Path | Description |
| ------ | ---- | ----------- |
| `GET`  | `/admin/data/duplicates?type=venue\|artist` | Suggested duplicate groups: same name (ignoring case, accents, punctuation, a leading "The"), same name apart from generic venue words, or similar spelling; venues must share a city |
| `GET`  | `/admin/data/merge-preview?type&keepId&removeId` | What a merge would move and which blank fields it would fill |
| `POST` | `/admin/data/merge` | `{ type, keepId, removeIds[] }` — move every reference onto `keepId`, keep old venue names as aliases, delete the duplicates; logged with an undo snapshot |
| `POST` | `/admin/data/dismiss` | `{ type, ids[] }` — mark records as not duplicates |
| `GET`  | `/admin/data/merges` · `POST /admin/data/merges/:id/undo` | Merge history; undo the most recent merge |
| `GET`  | `/admin/data/health` · `POST /admin/data/health/fix` | Health checks (city spellings, untidy names, records with no shows, shows with no status/lineup, venues without a location) and their one-tap fixes |
| `GET`  | `/admin/data/similar?type&name&city` | Existing records a new name would duplicate (used by Add show) |
| `GET`  | `/admin/data/setlist-finder` | Automatic setlist finder progress: found, no match, still to check, shows with setlists |
| `POST` | `/admin/data/setlist-finder/run` | Queue a setlist finder scan now instead of waiting for the hourly one |
| `GET`  | `/admin/data/festival-suggestions` | Standalone shows that look like a festival: at a festival's venue within a week of its dates (`join`), or a run of 3+ shows with different headliners at one venue on nearby dates (`new`) |
| `POST` | `/admin/data/festival-suggestions/dismiss` | Hide a suggestion. Body: `{ key }` (its first two show ids) |

| Method  | Path                    | Description                                                        |
| ------- | ----------------------- | ------------------------------------------------------------------ |
| `POST`  | `/admin/imports`        | Upload a CSV file for async import; returns `importId`             |
| `GET`   | `/admin/imports`        | List all import jobs with status and row counts                    |
| `GET`   | `/admin/imports/:id`    | Get full status, row counts, and error samples for one import job  |
| `PUT`    | `/admin/theme`         | Set the theme: the whole theme object `{ accent, background, highlight?, support?, … }` (colours #RRGGBB), stored as sent — fonts, backdrop and its motion, motif and any newer jimbo.ui option save without an API change |
| `DELETE` | `/admin/theme`         | Back to the default colours                                       |
| `POST`   | `/admin/theme/:asset`  | Upload a `logo` or `favicon` (SVG/PNG/WebP/JPEG ≤ 1 MB; SVGs with scripts or embedded content are refused) |
| `DELETE` | `/admin/theme/:asset`  | Remove it (back to the built-in, theme-coloured one)              |

---

## CSV import

**Admin UI** (recommended): log in as admin → Account → **Import & export** (`/account/imports`) → upload the CSV. The BullMQ worker processes it asynchronously and the page shows live status (queued → running → completed/failed) with row counts and any error samples.

**CLI** (useful for bootstrapping): runs the same upsert logic directly against the DB.

```bash
docker compose cp shows.csv cms:/tmp/shows.csv
docker compose exec cms npm run import-csv -- --username YOUR_USERNAME --file /tmp/shows.csv
```

The script is **idempotent** — safe to re-run. Duplicate concerts (same date + venue) are skipped; past dates → `attended`, future → `attending`.

### Dev seed (50 famous concerts)

Fills a local database with 50 real concerts from 1962 to 2025, from James Brown at the Apollo to Black Sabbath's farewell, with 9 festivals, 19 setlists, venue coordinates, stage photos and ticket stubs. It's shaped like the real log but shares no artist, venue or festival with it, so you can always tell which data you're looking at. Posters, photos and stubs are drawn as SVG in the style of each era; no real artwork is used. Bills are partial, and who went, prices and notes are made up.

```bash
docker compose exec cms npm run seed                # an empty log
docker compose exec cms npm run seed -- --wipe      # replaces every show, artist and venue already there
docker compose exec cms npm run seed -- --seed=7    # other posters, prices and missed shows
```

- **Local only:** it refuses when `NODE_ENV` is `production` or `APP_URL` isn't localhost, so it can't run on the mini.
- `--wipe` deletes the log for good but keeps your account, sessions and theme. With no account yet it makes one called `admin`; sign in through Strapi.
- The concerts are in `cms/app/scripts/seed/concerts.ts`, the drawing in `posters.ts`.

### Clearing and reseeding with real data

```bash
# Wipe the music data only (the account survives). The names are views over
# Strapi's tables, so delete, don't truncate; linked rows go with their parents:
docker compose exec db psql -U tagg -d tagg -c "
  DELETE FROM concerts; DELETE FROM event_series; DELETE FROM venues;
  DELETE FROM artists; DELETE FROM site_copy;
"
# then import again, as above

# Full reset (destroys all data including users):
docker compose down -v && docker compose up -d
# then re-run quick-start steps
```

---

## Auth & security

- **One login, Strapi's.** When its panel opens for a signed-in Super Admin, `cms/src/middlewares/app-session.js` gives the browser an app session too; logging out of Strapi ends it. The app has no passwords
- **Server-side sessions** stored in Postgres; only the SHA-256 of the token is stored
- Session cookies: `HttpOnly`, `SameSite=Lax`, `Secure` in production
- Sessions auto-renew when more than halfway elapsed; explicit logout invalidates server-side
- Rate limits: Strapi's own on login; the API's via `RATE_LIMIT_*` env vars
- One account: made from the first Strapi admin on a fresh install; there's no signup
- Strapi's security headers; CORS locked to `CORS_ORIGINS`
- Strapi's own REST API is off the web: `/api` is only what `cms/app` serves

---

## Caching

Strapi keeps the answers to page reads (lists, details, stats, search) in Redis for up to 10 minutes. Any change to the data clears them all at once, wherever it's made: the app, `/admin`, the worker or plain SQL, because the triggers that announce it sit on the tables themselves (`cms/src/storage/rules.sql`). Signed-in and signed-out answers are kept apart. If Redis is down, pages come straight from the database. To cache another route, give it `{ cache: true }`; the code is `cms/app/lib/cache.ts`.

---

## Schema overview

**Strapi owns the tables** (Postgres schema `strapi`). The names below are views in `public` that read and write those tables, so the app's API and the worker use ordinary SQL and there is one copy of the data: an edit in `/admin` shows in the app at once, and the other way round. The rules below are enforced on Strapi's tables, so both sides follow them. The tables as they were before the move are in the `legacy` schema.

| Table | Purpose |
| ----- | ------- |
| `users` | The account: username, email, `is_admin`, an unused `password_hash` (from when the app had its own login), `calendar_token` (private feed URL), `notify_prefs` (notification settings; missing keys use the defaults in code) |
| `sessions` | Server-side sessions; stores SHA-256 of token |
| `auth_events` | Audit log from when the app had its own login; no longer written |
| `concerts` | Canonical show record: date, venue FK, series FK, flyer, flyer hash. Maintained by the database: `type` (`festival_day` exactly when it belongs to a festival), `headliner_hint` (from the lineup), and a unique readable `slug` (festival or headliner + date; a second set on a festival date adds its headliner). A festival can have several shows on one date. A show joining a festival takes its venue if it has none; a festival whose last show leaves is removed |
| `concert_attendees` | Per-user junction: status (`interested` / `attending` / `attended` / `missed` / `cancelled`), notes, ticket price, timestamps |
| `concert_artists` | Lineup: artist FK, role (`headliner` / `co_headliner` / `support`, default `support`), set_order, appearance_notes, stage_name (festival days). At most one headliner, never alongside co-headliners (enforced by the database). `headliner` and `co_headliner` are mutually exclusive in any one lineup |
| `artists` | Canonical artist: name, slug, genre, bio, MusicBrainz ID, image key |
| `venues` | Canonical venue: name, slug, city, region, country, address, lat/lng, capacity, history, image key. In Strapi it also has `place_id`, its city; the database keeps the text columns the same (`cms/src/storage/places.sql`) |
| `cities`, `regions` | Only in the `strapi` schema. A city belongs to a region (province or state). A venue saved by the app or an import finds its city, or adds it; renaming one renames it on its venues; one still in use can't be deleted |
| `venue_aliases` | Historical names for a venue (Air Canada Centre → Scotiabank Arena). Linked to `canonical_venue_id`; alias slugs redirect to canonical at the API level, and adding or importing a show under an old name uses the current venue |
| `event_series` | Festival: name, slug, year, `brand` (the festival across years, e.g. "Bluesfest" — filled from the name when empty), venue, dates, flyer. A container — its lineup and attendance live on its day shows (`concerts` with `type = 'festival_day'`) |
| `photos` | Concert photos/videos: MinIO key, kind (`photo`, `ticket`, `video`, …), dimensions, set_order, content_hash, processing variants |
| `photo_artists` | Junction: which artists appear in which photos (`photo_id`, `artist_id`) |
| `site_copy` | Key/value settings (key PK, value, description, section, updated_at). Section `theme` holds the theme as one JSON value (`theme.json`; older per-field keys are read until the next save) and the uploaded logo/favicon storage keys |
| `setlists` | Saved setlist.fm links per artist per concert: concert FK, artist FK, setlistfm_id (full URL or ID) |
| `setlist_songs` | Individual songs in a setlist: position, song_name, is_cover, cover_artist, notes |
| `imports` | CSV import job queue: status, row counts, error samples |
| `notifications_sent` | Each reminder (`remind:<show>:<days>`) and weekly recap (`recap:<date>`) sent, so it goes out once; pruned after a year |
| `storage_orphans` | Storage files nothing references any more (queued by triggers); the API deletes them hourly |

---

## Adding things in Strapi

Shows, artists, venues, festivals and photos can be added in the app or at `/admin`; both edit the same rows. Strapi's sidebar has just those five types, plus City and Region. The other tables (lineups, attendance, setlists, sessions, logs…) are hidden there and work as before.

- **Show:** date, your status (blank means attended for a past date, interested for a future one), artists, venue, festival, flyer, photos and videos, ticket, notes. Pick artists by name or create one from the same list. They're in billing order: the first one headlines. Co-headliners are set in the app.
- **Venue:** pick its city, which brings the province or state and country, or create one from the same list. Address, capacity, map location, photo and history. Other names are shown there but edited on the venue's page in the app.
- **City and Region:** the lists venues pick from. They fill themselves in from venues.
- **Flyer, artist and venue photo:** a picture from your device, a URL or the media library. JPEG, PNG, WebP or GIF.
- **Photos and videos:** add as many as you like on the show. The worker makes the smaller versions, HEIC included. To say who's in one, mark it as a ticket or delete it, open it under **Photo**. A show won't save with one of its photos missing from the list, so an old browser tab can't delete anything.
- One stored file belongs to one place; upload it again to use it twice. Deleting a file in the media library also takes it off the show.

How it stays in step: `cms/src/storage/forms.sql` has triggers that copy flyers, photos and status from the app's tables into Strapi's form fields, and `forms.js` carries a saved form over to the app's tables, in the same transaction. The app's keys (`flyer_key`, `photos.object_key`…) stay what the API reads. Form layouts are in `layouts.js`, applied once per `VERSION`, so changes made in the admin's own *Configure the view* stay.

---

## Venue facts

`cms/app/scripts/venue-facts.ts` holds looked-up addresses, map locations, capacities, histories and former names for the venues in the log. This fills them in, and merges entries that are the same place under different names (Air Canada Centre into Scotiabank Arena). Back up first.

```bash
docker compose exec cms npm run fill-venues
```

shows what it would do; add `-- --apply` to do it. It can be run again: a venue that already has a history is left alone.

## Schema changes

Strapi creates and alters the tables. To add a field, change these together:

1. `cms/src/api/<type>/content-types/<type>/schema.json`: the attribute (what `/admin` shows)
2. `cms/src/storage/model.js`: the column the view exposes, after the existing ones
3. `packages/shared/src/db/schema.ts`: the same column for Drizzle

then `docker compose up -d --build`. On start Strapi alters its table and rebuilds the views. Content types can't be edited in `/admin` itself (it runs in production mode). Removing or renaming an attribute makes Strapi **drop the old column and its data**, so back up first.

**Going back to an earlier version of the forms** (`f9bd2db` or older): the newer database rules have to go first, or Strapi won't start or save setlists.

```bash
docker compose stop cms worker && docker compose exec -T db psql -U "$(grep ^POSTGRES_USER= .env | cut -d= -f2)" -d tagg -v ON_ERROR_STOP=1 < cms/scripts/undo-forms.sql
```

Then check out the older version and deploy. Shows, artists and photos are untouched and the newer version sets the rules up again, but Strapi drops what the older version doesn't have: the City and Region lists (venues keep the text), addresses and venue histories. Back up first.

### The move into Strapi

The first start of `cms` on a database that still has the original tables moves everything, in one transaction: it copies every row, compares old and new row by row, and puts it all back if anything differs (`docker compose logs cms` shows each table). The original tables are kept in the `legacy` schema. It needs every migration below applied first.

Files uploaded in Strapi go to the app's MinIO bucket under `strapi/`, served from `/tagg-media/strapi/…` and covered by `scripts/backup.sh`.

See [First deploy with Strapi](#first-deploy-with-strapi) for the steps on the mini, and how to go back.

### Migrations before Strapi

History, and what an older database needs before the move. A new install doesn't run them.

Applied migrations:

| File | Description |
| ---- | ----------- |
| `0000_damp_timeslip.sql` | Initial schema: all core tables |
| `0001_classy_albert_cleary.sql` | Email verification: `email_verified_at`, `email_verification_tokens` |
| `0002_brown_pretty_boy.sql` | Imports queue table; `flyer_key` on concerts; `image_key` on venues |
| `0003_photo_management.sql` | Photos: `set_order`, `content_hash` columns |
| `0004_flyer_hash.sql` | Concerts: `flyer_hash` column for upload deduplication |
| `0005_simplify_roles.sql` | Migrate `opener` + `festival_set` rows → `support`; recreate `concert_artist_role` enum with 3 values |
| `0006_venue_aliases.sql` | Add `venue_aliases` table with canonical FK, slug, date range, notes |
| `0007_photo_artists.sql` | Add `photo_artists` junction table (photo_id, artist_id PK + indexes) |
| `0008_site_copy.sql` | Add `site_copy` CMS table; seed default landing-page copy keys |
| `0009_festivals_refactor.sql` | Festivals as first-class entities: venue, dates, flyer on `event_series`; `festival_sets`, `festival_attendees` |
| `0010_setlist_song_sets.sql` | `set_name` on `setlist_songs` (main set / "Encore" / named set) for the setlist.fm song cache |
| `0011_data_cleanup.sql` | `merge_log` (each duplicate merge with an undo snapshot) and `duplicate_dismissals` ("not a duplicate" pairs) |
| `0012_setlist_lookups.sql` | `setlist_lookups`: which (show, artist) pairs the automatic setlist finder has searched, with attempts and result |
| `0013_artist_photos.sql` | `enriched_at` and `image_source` on artists (automatic photos; hourly enrichment moves through the list) |
| `0020_single_account_notifications.sql` | One account: drops `invites`, `email_verification_tokens` and the invite / verification columns on `users`; adds `users.notify_prefs` and `notifications_sent`; drops the Web Push leftovers (`push_subscriptions`, `push_sent`, `app_secrets`, `users.push_prefs`) |
| `0019_brand_theme.sql` | Creates `site_copy` if it's missing (0008 never ran on some installs) — the brand theme lives there |
| `0018_couple_decouple_festivals.sql` | Shows join and leave festivals freely: several shows per festival date allowed, venue inherited on joining, a festival whose last show leaves is removed (its flyer moves to that show or is queued in `storage_orphans`), festival suggestions can be dismissed |
| `0017_notification_prefs.sql` | `users.push_prefs`: which push notifications each user wants (tonight, how was it, anniversaries — all on by default) |
| `0016_brands_calendar_push_cleanup.sql` | `event_series.brand` (+ trigger) and consistent festival names (Ottawa Bluesfest → Bluesfest, year added where missing); `users.calendar_token`; `push_subscriptions`, `push_sent`, `app_secrets`; removes unused `event_series.image_key`, `concert_attendees.rating` / `rsvp_at`, `tags` / `concert_tags`, and the `dismissed` status (any rows become `missed`) |
| `0015_show_integrity_and_slugs.sql` | Database-enforced show rules: `type` derived from the festival link (+ check), one show per festival per date, festival dates/venue/year widened to cover its days, one headliner per lineup (no headliner + co-headliner mix), `headliner_hint` maintained from the lineup, readable unique `slug` on every show |
| `0014_festival_days_single_source.sql` | Festival days become the only source for festival lineups and attendance: `stage_name` on `concert_artists`; anything only `festival_sets` / `festival_attendees` held is copied onto the days, then both tables are dropped |

0005–0020 are not in the Drizzle journal; apply them by hand, then backfill the setlist cache once:

```bash
docker compose exec -T db psql -U tagg -d tagg -f - < cms/drizzle/0010_setlist_song_sets.sql
docker compose exec -T db psql -U tagg -d tagg -f - < cms/drizzle/0011_data_cleanup.sql
docker compose exec -T db psql -U tagg -d tagg -f - < cms/drizzle/0012_setlist_lookups.sql
docker compose exec -T db psql -U tagg -d tagg -f - < cms/drizzle/0013_artist_photos.sql
docker compose exec -T db psql -U tagg -d tagg -v ON_ERROR_STOP=1 -f - < cms/drizzle/0014_festival_days_single_source.sql
docker compose exec -T db psql -U tagg -d tagg -v ON_ERROR_STOP=1 -f - < cms/drizzle/0015_show_integrity_and_slugs.sql
docker compose exec -T db psql -U tagg -d tagg -v ON_ERROR_STOP=1 -f - < cms/drizzle/0016_brands_calendar_push_cleanup.sql
docker compose exec -T db psql -U tagg -d tagg -v ON_ERROR_STOP=1 -f - < cms/drizzle/0017_notification_prefs.sql
docker compose exec -T db psql -U tagg -d tagg -v ON_ERROR_STOP=1 -f - < cms/drizzle/0018_couple_decouple_festivals.sql
docker compose exec -T db psql -U tagg -d tagg -v ON_ERROR_STOP=1 -f - < cms/drizzle/0019_brand_theme.sql
docker compose exec -T db psql -U tagg -d tagg -v ON_ERROR_STOP=1 -f - < cms/drizzle/0020_single_account_notifications.sql
docker compose exec cms npm run cache-setlists
```

---

## Deployment (Tailscale, self-hosted from Mac)

This is a personal tool served from a personal Mac — no VPS. Tailscale handles access control. All Docker services run with `restart: always` so they survive reboots automatically.

1. Install [Tailscale](https://tailscale.com) on the host Mac and each of your devices
2. Use **Tailscale Funnel** for public HTTPS, or share via Tailnet for Tailscale-only access
3. `docker compose up -d` keeps the stack running; `restart: always` handles reboots
4. Rotate all secrets from `.env.example` before sharing access (see [Dev logins](#dev-logins) warning)
5. Set `CORS_ORIGINS` to the Tailscale hostname
6. Set `MINIO_PUBLIC_URL` to the externally-reachable MinIO address (used in media URLs)
7. Optionally add `GOOGLE_MAPS_API_KEY` / `VITE_GOOGLE_MAPS_API_KEY`, `SETLISTFM_API_KEY`, `LASTFM_API_KEY` in `.env`

### Deploy

Deploys follow the jimbo-deploy standard ([`deploy.json`](./deploy.json)): edit on the laptop, `git push` (it goes to GitHub and the Forgejo mirror at `http://macmini:4470`), then run this on the Mac mini, where the checkout lives on the shared drive. Save it as a Termius snippet named **deploy tinnitus-a-go-go**:

```bash
cd /Volumes/jimbos-sloppydrive/tinnitus-a-go-go && git pull --ff-only && docker compose -f docker-compose.yml -f docker-compose.tailscale.yml up -d --build --remove-orphans && docker compose -f docker-compose.yml -f docker-compose.tailscale.yml ps
```

`--remove-orphans` drops containers of services that no longer exist (the old `api`). Database changes apply themselves when `cms` starts (see [Schema changes](#schema-changes)). The app is at `http://macmini:4444` and <https://tinnitus.self.ryanjpeterson.dev>, with Strapi at `/admin` on both.

### First deploy with Strapi

Once only, on the mini. `.env` needs no changes. Expect the app to be down for a few minutes while Strapi's image builds.

**1. Stop the app and back up** (a separate copy, because `backup.sh` only keeps the last three). Leave the database running:

```bash
cd /Volumes/jimbos-sloppydrive/tinnitus-a-go-go && docker compose stop web api worker && set -o pipefail && mkdir -p ~/tagg-before-strapi && docker compose exec -T db pg_dump -U "$(grep ^POSTGRES_USER= .env | cut -d= -f2)" -Fc tagg > ~/tagg-before-strapi/tagg.dump && docker compose exec -T db pg_restore -l < ~/tagg-before-strapi/tagg.dump | grep -c "TABLE DATA" && git rev-parse HEAD | tee ~/tagg-before-strapi/commit
```

It should print the number of tables (22 or more) and a commit. If not, stop here and `docker compose start api worker web`.

**2. Deploy** with the snippet above. If the move fails, Strapi rolls it back and the app doesn't start; `docker compose logs cms` says why.

**3. Register the admin straight away** at <https://tinnitus.self.ryanjpeterson.dev/admin>. It's the only login, and the page is open to the tailnet until you do.

**4. Check:** `docker compose logs cms | grep moved` lists each table as "all identical"; the app shows your shows and, once you've signed in, **Add show**; an image added in Strapi's Media Library shows up.

**To go back** (run the undo before checking out the old version, which doesn't have the script):

```bash
cd /Volumes/jimbos-sloppydrive/tinnitus-a-go-go && docker compose stop web worker cms && docker compose exec -T db psql -U "$(grep ^POSTGRES_USER= .env | cut -d= -f2)" -d tagg -v ON_ERROR_STOP=1 < cms/scripts/undo-move.sql && git checkout "$(cat ~/tagg-before-strapi/commit)" && docker compose -f docker-compose.yml -f docker-compose.tailscale.yml up -d --build --remove-orphans
```

That restores the original tables as they were at the move, and the old login. Anything changed since stays in the `strapi_undone` schema and isn't copied back. `git checkout main` returns to the current version later.

### Notifications (ntfy + Gmail)

Reminders and the weekly recap are sent by the worker. Each channel is off until its variables are set in `.env` on the Mac mini; after changing them, `docker compose -f docker-compose.yml -f docker-compose.tailscale.yml up -d` recreates the worker and ntfy.

**ntfy** (the `ntfy` service in compose, port 8090):

1. In `.env`: `NTFY_TOPIC=tinnitus-<openssl rand -hex 12>` (the topic is the password — anyone on the tailnet who knows it can read it) and `NTFY_PUBLIC_URL=http://100.123.243.36:8090`.
2. In the ntfy app on the iPhone (on Tailscale): **Settings → Default server** → `http://100.123.243.36:8090` exactly as in `NTFY_PUBLIC_URL` (instant iOS pushes go through ntfy.sh, which only gets a message id, and it matches on that URL). Then **+** → the topic name → **Subscribe**. Allow notifications when asked.
3. The Notifications page (`/notifications`) shows the link to subscribe to; **Send a test reminder** should buzz the phone.

**Gmail** (sending to yourself through your own account):

1. Turn on 2-Step Verification for the Google account, then make an app password at <https://myaccount.google.com/apppasswords> (name it "tinnitus a-go-go"); Google shows a 16-letter code once.
2. In `.env`: delete `COMPOSE_PROFILES=mailpit`, and set
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=you@gmail.com
   SMTP_PASS=the16lettercode
   SMTP_FROM="tinnitus a-go-go <you@gmail.com>"
   ```
3. Emails go to the account's email unless the Notifications page says otherwise. **Send a test recap** to check; Gmail's free limit (500 a day) is far beyond what this sends.

Stop the old Mailpit container once: `docker compose stop mailpit && docker compose rm -f mailpit`.

### iOS app

`native/` is an iOS app (a Capacitor wrapper made with the jimbo-deploy iOS shell). It doesn't contain the app itself: it opens `http://macmini:4444`, so **every deploy reaches the phone the next time the app opens** and there's nothing to rebuild for web changes. Settings live in the `ios` block of [`deploy.json`](./deploy.json): name "tinnitus a-go-go", bundle id `com.ryanjpeterson.tinnitusagogo` (Capacitor doesn't allow dashes), live updates, free Apple ID. The phone needs Tailscale on. If the mini can't be reached, the app shows an offline page with **Try again**.

```bash
npm --prefix native install && npm --prefix native run sync   # after a fresh clone
npm --prefix native run build:sim                             # simulator build (no signing needed)
npm --prefix native run open                                  # Xcode: pick the iPhone, Run (⌘R)
```

- **Signing (one time):** in Xcode → target **App** → **Signing & Capabilities**, tick *Automatically manage signing* and set Team to your Apple ID's Personal Team, then commit the project change. On the phone, the first time: Settings → General → VPN & Device Management → trust the developer.
- **Free Apple ID:** the install expires after 7 days (the app stops opening). Run it from Xcode again to fix that; nothing else changes.
- **Rebuild only for shell changes:** the name, icon (`native/assets/icon.png`, 1024 px with no transparency, then `npm --prefix native run icons`), bundle id, URL or native plugins.

### HTTPS on the tailnet (Caddy)

The mini's Caddy (`/Volumes/jimbos-sloppydrive/caddy`) serves the app at `https://tinnitus.self.ryanjpeterson.dev`, Tailscale only, with a Let's Encrypt certificate. `http://macmini:4444` keeps working. The app needs, in `.env` on the mini:

```env
MINIO_PUBLIC_URL=
CORS_ORIGINS=...,https://tinnitus.self.ryanjpeterson.dev
```

Empty `MINIO_PUBLIC_URL` makes media links same-origin, so they load on both addresses. `APP_URL` stays `http://...`: an `https://` one makes the session cookie secure-only, which would sign out the HTTP address and the iOS app.

### Tailscale Funnel (public internet access)

> Caddy now uses the mini's Tailscale port 443 (`tailscale serve --tcp 443`), so the Funnel setup below would replace it. Not in use.

Funnel exposes the app at `https://macmini.stingray-octatonic.ts.net` on the public internet. Media is proxied through the Vite dev server (`/tagg-media/` path), so only port 4444 needs to be tunnelled — MinIO port 9000 stays private. Strapi's `/admin` login page would be public too.

**1 — Update `.env` on the Mac mini before enabling Funnel:**

```env
APP_URL=https://macmini.stingray-octatonic.ts.net
MINIO_PUBLIC_URL=https://macmini.stingray-octatonic.ts.net
CORS_ORIGINS=https://macmini.stingray-octatonic.ts.net,http://100.123.243.36:4444
```

`SESSION_COOKIE_OPTS.secure` is automatically set to `true` when `APP_URL` starts with `https://`, so cookies are hardened without any extra config.

**2 — Pull the latest changes and restart the stack:**

```bash
git pull
docker compose down && docker compose up -d
```

**3 — Enable Funnel:**

```bash
# Route HTTPS traffic at your Tailscale domain to the local Vite server
tailscale serve --bg https / http://localhost:4444

# Open port 443 to the public internet
tailscale funnel --bg 443

# Confirm both are active
tailscale serve status
tailscale funnel status
```

The app will be reachable at `https://macmini.stingray-octatonic.ts.net` for anyone on the internet.

**4 — To turn Funnel off:**

```bash
tailscale funnel --bg off
# Optionally remove the serve rule too:
tailscale serve --bg https / off
```

> **Note:** HMR (hot-module reload) WebSocket connections from external users will silently fail — this has no effect on app functionality, only on live code reloading. For a fully hardened public deployment, build the frontend (`docker compose exec web pnpm build`) and serve it via an nginx container on port 80 instead of the Vite dev server.

---

### Automated backups

`scripts/backup.sh` dumps Postgres (Strapi's tables and admin logins included) and mirrors all MinIO media to a local directory, then rotates to keep the last 3 of each. It reads credentials from `.env` automatically.

**Setup (macOS/Linux):**

```bash
# 1. Install mc if not already (see Prerequisites)
brew install minio/stable/mc   # macOS
# or: curl -O https://dl.min.io/client/mc/release/linux-amd64/mc && chmod +x mc && sudo mv mc /usr/local/bin/

# 2. Set your backup destination in .env
echo 'TAGG_BACKUP_DIR=/Volumes/YourDrive/Backups/tinnitus-a-go-go' >> .env

# 3. Test manually
bash /path/to/tinnitus-a-go-go/scripts/backup.sh

# 4. Create the log directory
mkdir -p /path/to/tinnitus-a-go-go/logs

# 5. Add to crontab — runs every hour on the hour
crontab -e
# Add this line (adjust path to match your clone location):
# 0 * * * * bash /path/to/tinnitus-a-go-go/scripts/backup.sh >> /path/to/tinnitus-a-go-go/logs/backup.log 2>&1
```

> **macOS note:** Cron jobs won't fire if the machine is asleep or the external drive isn't mounted — the script exits cleanly with an error in the log if `TAGG_BACKUP_DIR` is unset or unreachable.

---

## Feature overview

An installable web app (add it to your phone's Home Screen). Phone-first layout: a top bar with **search** and **+ add show**, and a floating tab dock — **Home · Shows · Artists · Festivals · Venues**.

### Shows
- **Past / Upcoming** tabs (Past by default): Past is attended, missed and cancelled; Upcoming is attending and interested. Ticket-style rows grouped by month, named by the whole bill ("Foo Fighters / Against Me!") or, for festival days, the festival and day ("Bluesfest 2025 · Day 3 of 11"). Filters, sort and page live in the URL.
- **Readable links** — `/shows/foo-fighters-2011-09-10`, `/shows/bluesfest-2025-2025-07-12`; ids and older links still open and switch to the readable one.
- **Show page** — a full-width banner with the flyer (tap for full size), status and share; the lineup in billing order with roles (one headliner, or co-headliners) and stages on festival days; your attendance (status, notes, ticket price); setlists per artist; photos and videos; the venue map. Festival days list the festival's other days, and you can swipe between them.
- **Media and setlists only for attended shows.** Missed and cancelled shows stay on the Shows page only.
- **Daily follow-up** — a prompt to resolve past shows still marked attending or interested.
- Statuses: `attended`, `attending`, `interested`, `missed`, `cancelled`.

### Festivals
- A festival is a **container of shows**: each show keeps its own lineup, attendance, photos and setlists, and the festival groups them by date into days — a day can hold several separately logged sets.
- **Couple and decouple freely** — on Shows, **Select** a few shows and **Add to festival…** (an existing one, or a new one named for you); on a show, **Add to festival** / **Remove from festival**; on a festival, **+ Add shows** (standalone shows from around its dates), **Remove** on any set, and **Ungroup festival**. Shows in a festival take its name, flyer and (if they have none) venue, and get it back when they leave. A festival whose last show leaves is removed, its flyer moving to that show if it has none.
- **Suggestions** — Data cleanup → Festivals lists standalone shows that look like part of a festival, to add or group in one tap.
- **Full lineup / All days / Day N** views; days are numbered from the festival's dates ("Day 5 of 5"); **Days attended** (e.g. 1/5); set every day's attendance at once.
- Editing the lineup edits the shows (a new date adds a show; a show left with no artists is removed unless it has photos or setlists).
- **Brands across years** — "More Bluesfest" shows the other years' flyers. Festivals have no ratings.

### Home and Year in review
- **The hero** — Home opens with a full-screen carousel: shows from today's date in earlier years (otherwise that week), each with its flyer large and blurred behind, then the headline facts — totals, busiest year, most-seen artist, most-visited venue, first and latest show.
- Totals, shows by year, day of week, month, most-seen artists, most-visited venues, milestones, first and latest show, and a link to the **ticket stub wall**.
- **Year in review** for every year: headline numbers vs the previous year, months, repeat and first-time artists, venues, festivals, songs heard live, and every show with its flyer.

### Artists and venues
- **Artists** — counted by attended shows only ("Seen 3×"; "Coming up" or "Not seen yet" otherwise); photo (found automatically from Deezer or Wikimedia Commons and stored locally), bio and genre from Last.fm, times seen and the longest gap between sightings, upcoming shows and seen shows listed separately, songs heard most, every show, tagged photos, saved setlists. Admins edit name, genre, bio, MusicBrainz id and image.
- **Venues** — **List | Map** switch. The map is full screen with a searchable by-city panel (tap a city to zoom to it); venues on the same spot share one pin. Venue pages show the photo, artists seen there, shows, location and **aliases** (former names — old links open the current venue).

### Search
- One search (magnifier or `/`) across shows, artists, festivals, venues and every song in your setlists ("All My Life — heard 3×"). It filters a compact index on the device, so results are instant.

### Media
- **Photos** (JPEG / PNG / WebP / HEIC) → WebP variants with location data stripped; **videos** (MP4 / MOV / WebM) → H.264 with a poster frame.
- **Background uploads** — files queue and upload one at a time while you use the app; a progress ring in the corner with Pause / Resume, Cancel and Retry. Files already on the show are skipped.
- **Photo viewer** — swipe between photos; swipe down or tap around a photo to close.
- Tag artists on photos; mark photos as **ticket stubs**; reorder; delete.
- **Share images** — story-sized (1080×1920) cards for shows, festivals and years.

### Setlists
- Link a setlist.fm setlist per artist per show (search or paste a URL); songs are cached in the database. An hourly **setlist finder** fills in the rest automatically, within setlist.fm's rate limits. Strapi shows each show's setlists as a read-only field.

### Calendar feed
- A private subscribe link (Account → Calendar) that keeps Apple / Google / Outlook calendars up to date with shows you're attending or interested in.

### Admin
- **Import & export** — CSV import (queued in the worker); export your log as CSV (with setlists), JSON or Markdown.
- **Data cleanup** — suggested duplicate venues and artists with merge preview, merge history with undo, data health checks with one-tap fixes, setlist finder progress; similar names flagged when adding a show.
- **jimbo-ui config** (Account → jimbo-ui config, `/jimbo-ui`) — **Looks**: templates by category, each in light, mid and dark, with a search box and *Share this look*; **Colours**: a picker for the accent, highlight, support and background colours (the logo uses the accent and highlight) with readability checks; **Type**: fonts, weight, spacing and size for headings and body; **Backdrop**: one of 48 patterns behind every page, still or slowly moving. All four preview live across the app and share one save bar; everything else is derived from them (a light background switches to dark text). **Brand**: the motif (circles, or a shape such as a triforce, stars or hearts — it's also the favicon) and logo or favicon uploads; the built-in ones recolour with the theme. Tabs, sub-tabs and filters stay in the URL, so a refresh or link lands on the same view. **Style guide**: every component in the current colours. **About**: the jimbo.ui version, registry status and any newer jimbo.ui release, with what updating would change.
- Service health links.

### Notifications
- **Show reminders** before each show you're attending (7, 3 and 1 days out by default; interested shows optional) and a **weekly recap** on the day you pick: anniversaries of shows you attended that week in past years, what's coming up in the next 60 days and a few numbers. By **ntfy** push, **email**, or both, at the hour you pick (**/notifications**, linked from Account next to jimbo-ui config, with *Send a test*). Built to the [jimbo-notify](https://github.com/ryanjpeterson/jimbo-notify) standard — `jimbo-notify.json` records how. The worker checks every 15 minutes, sends each once, and catches up later the same day if it was down.
- Emails are branded from the current theme's colours (tinnitus a-go-go wordmark, calendar-ticket dates, countdown pills), with a plain-text version; no images, since Gmail can't load anything from a Tailscale address. `pnpm --filter @tagg/worker preview-emails <dir>` renders every email from sample data.

### Offline edits
- **Attendance edits made without a connection** (status, notes, ticket price) are kept on the device and sent when it's back; a banner shows while they wait. This works over plain http. (The old Web Push notifications and offline page cache needed HTTPS and were removed; see the CHANGELOG.)

### Maps
- Google Maps with a style and pins generated from the brand theme when `VITE_GOOGLE_MAPS_API_KEY` is set; an OpenStreetMap link otherwise.

---

## Roadmap

### ✅ Shipped
Summarised by area — [CHANGELOG.md](./CHANGELOG.md) has the detail.

- **Foundation** — Docker Compose stack, Postgres + Drizzle, a single account, self-hosting on a Mac mini over Tailscale, automated backups
- **The log** — shows with whole-bill names and readable links; Past / Upcoming; lineups with database-enforced billing rules; attendance with notes and ticket price; daily follow-up prompt
- **Festivals** — festivals as containers of day shows; day numbers from the festival's dates; days attended; brands linking years
- **Media** — photos and videos with WebP / H.264 processing, HEIC support, artist tagging, ticket stubs, background upload queue, full-screen viewer, share images
- **Setlists** — per-artist setlist.fm links with a song cache and an automatic hourly finder
- **Artists and venues** — automatic artist photos (stored locally), Last.fm bios, venue aliases, full-screen venue map, artists-seen and songs-heard stats
- **Home and Year in review** — on this day, totals, charts, milestones, a recap for every year
- **App** — phone-first UI kit, tab dock, search across everything (including songs), pull to refresh, skeleton loaders, calendar feed, ntfy + email reminders and weekly recap
- **Admin** — CSV import, CSV / JSON / Markdown export, data cleanup (duplicates, merge + undo, health checks)
- **Code health** — unit, contract and live smoke tests (`pnpm test`, `pnpm test:smoke`); the show page and concert routes split into one file per section; unused endpoints and the HTTPS-only push / offline code removed

### ⏳ Open
- **Photo captions** — a caption per photo
- **Code health** — the web bundle has a chunk over 500 KB; tests cover helpers, the web ↔ API contract and read endpoints, not writes or the UI
- **Multi-user social** — "shows we both went to", shared activity within the instance

### 💡 Wishlist
- **YouTube embeds** — a live recording or video on a show or artist page
- **Flyer finder** — find posters for historical shows from public sources and approve or skip them in a batch (without an AI key)

See [CHANGELOG.md](./CHANGELOG.md) for full change history.
