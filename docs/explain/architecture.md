# Architecture

## Shape

    browser ──Tailscale──► caddy (https://tinnitus.self.ryanjpeterson.dev) ──┐
    phone / iOS shell ──Tailscale──► web :4444 (nginx, React) ──/api, /admin──► cms :1337 (Strapi) ──► Postgres
                                                     └─/tagg-media──► MinIO                         ├──► Redis (cached pages)
                                                                                                    ├──► MinIO
                                                                                                    └──► BullMQ (Redis) ──► worker
    worker: media-processing (sharp, ffmpeg), csv-import, artist-enrich(-scheduler), setlist-enrich, notify (15-min tick)
           ──► MinIO, Postgres, ntfy :8090, Gmail SMTP

Strapi is the backend: it owns the tables, in Postgres schema `strapi`, and serves the admin and the app's API (`cms/app`, bundled into `cms/dist-app` and registered as Strapi routes). The API and worker use views in `public` with the old table names; triggers write through to Strapi's tables, and the show rules run there, so `/admin` and the app share one copy of the data and the same rules.

## Data flow

1. Upload: web queue → Strapi stores the original in MinIO → job → worker makes WebP / H.264 variants, strips GPS → rows updated.
2. Add show: optional ticket link parsed safely → lineup rules checked by the database → follow-up prompt after the date.
3. Enrichment: jobs fetch artist data (every 5 minutes, 50 at a time) and setlists (hourly) within rate limits.
4. Edit in `/admin`: Strapi writes its table → `forms.js` carries artists, pictures and status over to the app's tables → rules run → the cache clears → the app sees it on its next read. App and worker changes go the other way through triggers (`forms.sql`).
5. Read: `/api` route → Redis, or the database and then Redis. Triggers on the tables announce every change (`tagg_changed`) and Strapi raises the cache's version, which clears it all.
6. Notifications: worker tick → due reminders and recap → ntfy and email → `notifications_sent`.

## Where data lives

| Where | What | Rebuildable? |
|-|-|-|
| Postgres `db_data` | the whole log (schema `strapi`; the tables from before the move in `legacy`) and Strapi's admin logins | no: precious |
| MinIO `minio_data` | photos, videos, flyers, images | no: precious |
| Redis | cached pages, queues, setlist.fm call count | yes |
| Backups | `scripts/backup.sh` (pg_dump and `mc mirror` to `TAGG_BACKUP_DIR`) | — |

## Jobs and schedules

Artist enrichment every 5 minutes (50 artists), setlist finder hourly, notifications every 15 minutes, orphaned storage cleanup hourly, backups by `scripts/backup.sh` (scheduled outside the app).

## Deploy

jimbo-deploy Termius snippet: pull, `docker compose -f docker-compose.yml -f docker-compose.tailscale.yml up -d --build --remove-orphans`, `ps`. `cms` starts before the worker and applies database changes itself. The iOS shell picks up deploys on next open.
