# Stack

## Summary

TypeScript: Strapi 5 as the backend (database, admin and the app's API) and a BullMQ worker on Node 22, React 19 + Vite 5 + Tailwind 4 web on jimbo-ui 0.19.0 (shadcn/ui primitives) (nginx in production), Postgres 16, Redis 7, MinIO, Docker Compose on the Mac mini; a Capacitor 8 iOS shell.

## Runtime and hosting

- Docker Compose on the Mac mini with `docker-compose.yml` + `docker-compose.tailscale.yml`; web on 4444 (which passes `/api` and `/admin` to Strapi), MinIO 9000 / 9001, ntfy 8090, Postgres 5432, Redis 6379 (all published on the host), Mailpit 1025 / 8025 in dev.
- Volumes: `db_data`, `redis_data`, `minio_data`, `ntfy_cache`, a node_modules volume for the worker.

## Languages and frameworks

| What | Version | Used for |
|-|-|-|
| TypeScript | 5.6 | everything |
| Node | 22 | Strapi, worker |
| Strapi | 5.68 | the backend: owns the tables, `/admin`, `/api` |
| Drizzle ORM | 0.36 | DB access in the API and worker |
| BullMQ | 5 | jobs |
| React | 19.3 | web |
| Vite | 5.4 | build |
| Tailwind CSS | 4.3 | styling |
| Postgres | 16 | data |
| Redis | 7 | cached pages, queues |
| MinIO | latest | media (S3) |
| Capacitor | 8 | iOS shell |

## Data and storage

Postgres (shows, festivals, artists, venues, lineups, attendance, photos metadata, setlist cache, settings, notifications sent), MinIO bucket `tagg-media` (photos, videos, flyers, artist and venue images), Redis (cached pages, queues, channel status). Postgres and MinIO are precious.

## Dependencies

### `apps/worker`

| Package | Version | Why it's here |
|-|-|-|
| sharp | ^0.34.5 | image variants |
| heic-convert | ^2.1.0 | HEIC |
| nodemailer | ^6.9.16 | email |
| bullmq, ioredis, drizzle-orm, postgres, @aws-sdk/client-s3, zod | as `cms` | jobs and data |

ffmpeg comes from the worker image (video).

### `apps/web`

| Package | Version | Why it's here |
|-|-|-|
| react, react-dom, react-router-dom | ^18.3.1, ^6.28.0 | UI |
| @tanstack/react-query | ^5.62.0 | data |
| @vis.gl/react-google-maps | ^1.8.3 | maps |
| swiper | ^12.2.0 | photo viewer |
| lucide-react | ^0.460.0 | icons |
| clsx, tailwind-merge | ^2.1.1, ^3.7.0 | class names |
| zod | ^3.23.8 | shared schemas |
| tailwindcss, @tailwindcss/vite, vite, sharp (icons) | 4, ^5.4.11, ^0.34.5 | build |

### `packages/shared`

| Package | Version | Why it's here |
|-|-|-|
| zod | ^3.23.8 | schemas shared by API and web |
| csv-parse | ^5.5.6 | CSV import |
| drizzle-orm, postgres | ^0.36.4, ^3.4.5 | the tables, for the API and worker |

### `cms`

Its own npm lockfile, outside the pnpm workspace (Strapi needs React 18).

| Package | Version | Why it's here |
|-|-|-|
| @strapi/strapi | 5.68.0 | Strapi |
| pg | ^8.13.1 | Strapi's database driver |
| drizzle-orm, postgres | ^0.36.4, ^3.4.5 | the API's queries |
| bullmq, ioredis | ^5.34.1, ^5.4.1 | queues, cached pages |
| @aws-sdk/client-s3 | ^3.700.0 | MinIO |
| zod, csv-parse | ^3.23.8, ^5.5.6 | validation, CSV import |
| @strapi/provider-upload-aws-s3 | 5.68.0 | Strapi's uploads in MinIO |
| esbuild, typescript (dev) | ^0.28.0, ^5.6.3 | bundling and checking the API |
| react | ^18.3.1 | Strapi admin UI |
| react-dom | ^18.3.1 | Strapi admin UI |
| react-router-dom | ^6.30.3 | Strapi admin UI |
| styled-components | ^6.1.13 | Strapi admin UI |

### `native`

Capacitor core, iOS, CLI ^8.0.0; @capacitor/assets ^3.0.0.

## Tooling

`pnpm dev`, `pnpm test` (Vitest: units and the web ↔ API contract), `pnpm test:smoke` (live API), `pnpm typecheck`, `pnpm build`, `npm run import-csv` and `npm run seed` (in the cms container; the seed: 50 famous concerts for local development, refuses to run in production), `scripts/backup.sh`. No CI.

## Upgrade watch

- MinIO, Mailpit and ntfy images are `latest`; MinIO changed licensing and features in 2025, so pin it.
- Drizzle 0.x moves fast.
- Strapi 5 releases often; `cms/src/storage/relations.js` works around its handling of plain foreign keys, so rerun an edit of a show's lineup in `/admin` after an upgrade.
- React 19 arrived with jimbo-ui 0.18; Vite 6 is next.
