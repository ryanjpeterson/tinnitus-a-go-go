# Changelog

All notable changes to Tinnitus A Go Go.

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Versioning: CalVer (`YYYY.MM.PATCH`). Dates are local to the maintainer.

## [Unreleased]

### Added

- **Your listening, from traqfreq** — an artist's page shows how much you play them, what the last show did to that and which songs you've heard live are in your library; a show's page shows your plays of the headliner in the 30 days before and after; the year review lists the shows that moved you most. Set `TRAQFREQ_URL` (and `TRAQFREQ_LINK`) to turn it on. When traqfreq is off or doesn't answer, the panels aren't there and nothing else changes. traqfreq reads your shows through the pages that were already open, so nothing new is exposed.
- **City and Region lists in Strapi.** A venue picks its city, which brings the province or state and country. They're filled in from the venues you have, and follow the app both ways.
- **Venue address and history**, on the venue's page and in Strapi, where its other names show too. `npm run fill-venues` fills in looked-up addresses, map locations, capacities, histories and former names, and merges venues that were renamed.
- **Former venue names work everywhere.** Search finds a venue by any name it has had, and a show added or imported under an old name goes to today's venue instead of making a new one.
- **Photos as a carousel on the show page** — under the lineup, over the grid of them all; swipe or use the arrows, tap for full screen. Photos added in Strapi show whatever the show's status.
- **Setlists on Strapi's show form** — what setlist.fm has for the show, as a read-only field that follows the app.
- **MusicBrainz ids found by name** when Last.fm has none, if only one artist fits.
- **Strapi at `/admin`** — every table (shows, lineups, artists, venues, festivals, photos, setlists, settings, logs) can be browsed, searched and edited there, linked from Account's services. Strapi now owns the database; the app reads and writes the same rows, so a change on either side shows on the other at once, and the show rules (one headliner, slugs, festival dates) apply to both. Its login is now the app's only one (below); register it on the first visit. Files uploaded there go to the app's MinIO bucket, under `strapi/`. The first start moves the existing data, checks it row by row, and keeps the original tables in the `legacy` schema. **Back up before deploying** (README → First deploy with Strapi).

- **HTTPS address: `https://tinnitus.self.ryanjpeterson.dev`** — through Caddy on the mini, over Tailscale. The web server accepts the name, and `MINIO_PUBLIC_URL` may now be empty so flyers and photos come from the address the app was opened at (`/tagg-media/...`), which works over HTTPS as well as `http://macmini:4444`. The old `ts.net` address no longer reaches the app.

- **Add show has a Past / Future toggle** — at the top of the sheet, on Future by default. Future offers Interested and Attending; Past offers Attended and Missed and keeps the date to today or earlier, so logging a show you've already been to is one tap. A pasted ticket link flips it to match the event's date.
- **Home opens with a hero carousel** — on this day's shows first, each with its flyer large beside the name and blurred behind the hero (or a solid tile with its initials in the slide's colour), ending in a **Go to event** button outlined in that colour. Then **the damage**: total shows with the small facts as cards on one slide — artists and venues, years, this year, busiest year, second home, most-seen artist, first and most recent show — each card linking where it says. The most-seen artist, first show and latest show get a slide of their own when they have a photo or flyer. Each slide has its own brand colour washed behind it; round arrows and pause sit top right with the timer as a bar along the top; it moves on every 10 s. It replaces the page title, the On this day card, the four stat cards and the first / most recent cards. It's jimbo-ui's `FeatureCarousel`.
- `/concerts/deep-stats` gives the first and latest show's flyer and each top artist's photo.
- **Spotlight search** — search is now jimbo.ui's app-wide palette: ⌘K / Ctrl+K or `/` anywhere, or the magnifier in the app bar. Results come as you type, grouped into Shows, Artists, Festivals, Venues and Songs heard live, with flyer and artist-photo thumbnails and, on wider screens, a preview of the highlighted result (flyer, date, lineup, venue, your status). **Filters** — `year:2019`, `status:attended`, `city:Toronto` — become chips and offer their values as you type; a filter on its own lists everything it matches ("year:2019" → that year's shows). Empty, it shows your recent picks, a few suggested searches (this year, Going, Missed, your busiest city) and the filters. **See all** jumps to the Shows, Artists or Venues page with the search filled in. It also goes to pages and runs actions (Add a show, Notifications, Imports, Data cleanup, jimbo-ui config). The search stays in the URL (`?find=`), so a refresh or a link reopens it.
- `/search/index` now gives each show its status and flyer, and each festival its flyer.
- **iOS app** — `native/` is a Capacitor shell (jimbo-deploy's iOS shell) that opens the app at `http://macmini:4444` full screen, with its own Home Screen icon (the lime circle on the dark page colour). Deploys reach it the next time it opens, with no rebuild. When the mini can't be reached it shows an offline page with Try again. The settings are in `deploy.json`'s `ios` block; README → Deployment → **iOS app** covers building, signing and installing it.
- **Notifications has its own page, `/notifications`** — linked from Account's admin group right before jimbo-ui config, with a line saying what's on ("Reminders and weekly recap by ntfy + email"). Channels, Show reminders, Weekly recap and When are separate cards; emails' footer links there. It follows the new private [jimbo-notify](https://github.com/ryanjpeterson/jimbo-notify) plugin — the opt-in notifications standard for future apps — and `jimbo-notify.json` records this app's setup.

- **Show reminders and a weekly recap, by ntfy and email** — the worker sends a reminder before each show you're attending (7, 3 and 1 days out by default; 2 weeks and interested shows optional) and, on the day you pick, a recap: shows you attended that week in past years ("15 years ago"), what's coming up in the next 60 days, and shows so far this year. Pick the channels, days, recap day and send hour on the Notifications page, which also has *Send a test reminder* / *Send a test recap* and the ntfy link to subscribe to. It checks every 15 minutes, sends each notification once (`notifications_sent`) and catches up later the same day if the worker was down; a show added inside a window gets that window's reminder. Times follow `TIMEZONE` (default `America/Toronto`).
- **Branded HTML emails** — reminder and recap emails in the current theme's colours: the TINNITUS / a Go Go wordmark, calendar-ticket dates, countdown and "years ago" pills, stat tiles, a button to the show; readable on phones, light themes and dark ones, with a plain-text version. No images (Gmail can't load from a Tailscale address). `pnpm --filter @tagg/worker preview-emails <dir>` renders them all from sample data.
- **ntfy push server** — a new `ntfy` service in `docker-compose.yml` (port 8090) with ntfy.sh as upstream, so the iPhone app gets instant pushes (ntfy.sh only sees a message id). Pushes open the show when tapped.

### Changed

- **Shows no longer have "Date is approximate", "About the show" or a link**, in the app or in Strapi. What was stored stays in the database. Festivals keep their notes and link.
- New artists get their details and photo within minutes rather than the hour, and a setlist not found the day after a show is looked for again after 3 days, a week and a month.
- **Add show is its own page, `/create`** — it was a popup. The **+** button, **N**, search and the Shows page all open it, and adding a show goes straight to the new show; Back from there skips the finished form.
- **Add shows, artists, flyers and photos from either side.** Strapi's sidebar went from 20 types to five: Show, Artist, Venue, Festival, Photo. A show is one form there: pick or create artists, set your status, upload the flyer and any number of photos. Pictures added in the app show in Strapi, and the other way round. Nothing was moved or deleted; the other tables are only hidden.
- **Strapi is the whole backend.** It now serves the app's API at `/api` too, and the separate Fastify server and its container (port 3000) are gone. Every address and answer the app uses is the same. The code moved from `apps/api` to `cms/app`; what it shared with the worker is in `packages/shared`. Deploys need `--remove-orphans` once, to drop the old container.
- **Strapi's Shows list opens with the latest dates first, 50 per page.** It was A to Z by slug, ten per page, so a show added in the app could land on the last page. Settings changed in the admin are kept.
- **Redis caches pages** — lists, details, stats and search come from Redis until something changes, then are read afresh. An edit in the app, in `/admin`, by the worker or in SQL clears them straight away. Before, Redis only held the job queues.
- **One login, Strapi's.** The app's login and setup pages, change-password card and `pnpm set-password` are gone. **Admin** in the top bar opens Strapi; signing in there signs you in to the app, and logging out there signs you out of both. Signed out, the app is read-only, as before. A fresh install's account is made from the first Strapi admin.

- **The dev seed is now 50 famous concerts, 1962 to 2025** — with posters drawn in each era's style, festivals, setlists, stage photos and ticket stubs, sharing nothing with the real log. It only runs on a local stack, asks for `--wipe` before replacing shows, and keeps the account and theme (`docker compose exec cms npm run seed`).
- **Data cleanup and Import & export moved** to `/account/data` and `/account/imports`, because `/admin` is Strapi's. Old bookmarks open Strapi instead.
- No more hand-applied SQL: a fresh install creates its tables by itself, and database changes apply when the `cms` container starts.
- **Updated to jimbo.ui 0.19.0: a neutral page** — every look's page is now a light, mid or dark neutral with a faint tint of its accent, at the same lightness, so the colours stay on the nav, buttons, badges, data and backdrop instead of the page itself. With the default Volt look that's a near-black with a hint of lime. `tokens.css` and the first-paint browser colour follow it. The Style guide shows `TrackRow` with a cover thumb.
- **Updated to jimbo.ui 0.18.3: shadcn/ui, flat, a hero on every page** — React 19, and every control is now jimbo.ui's shadcn-based `Button`, `Input`, `Textarea`, `Label` or dropdown (the old `.btn` / `.field` / `.label` classes are gone; native selects became themed dropdowns). Surfaces are flat and solid: no blur on the top bar or dock, no see-through panels, one hover colour. Each kind of page has its own header pattern and colour; the top bar has a ☰ menu to Year in review, Tickets and Map; Year in review picks its year from a menu; Back returns to a list as you left it. Toasts sit top right and are timed. The Home carousel is jimbo.ui's released `FeatureCarousel`, so the temporary copy is gone. Status colours everywhere come from the kit's `STATUS`, and the logo and charts use theme tokens.
- **Updated to jimbo.ui 0.14.4: Space, Halloween and Spotlight** — the Looks tab has **Space** (Nebulae, Stars, Planets, Deep sky, Aurora) and **Halloween** (Vampire, Haunted, Witching, Graveyard, Harvest) categories; the Backdrop tab has **Cosmos** and **Haunt** groups that keep moving on their own; the Brand tab has twelve new motifs (planets, comets, rockets, bats, pumpkins, ghosts…). Double-tap zoom is off, so taps are instant, and the installed app (Home Screen and the iOS shell) no longer pinch-zooms. The Style guide's CommandPalette block opens the new search.
- **The name is "tinnitus a-go-go" everywhere, all lower case** — the browser tab, home-screen name, header logo's label, Stats eyebrow, Account footer, share cards, the Looks tab tiles, the calendar feed, the Markdown export, and emails (the text wordmark, sign-off, "Open tinnitus a-go-go" button and the sender name). The drawn logo itself is unchanged.
- **One account** — the app is a personal tool now: no signup, invites or email verification. To share it, someone clones the repo and runs their own. Other accounts already in a database are left alone (migration 0020 shows how to delete them).
- **Email is sent by the worker, through Gmail in production** — `SMTP_USER` / `SMTP_PASS` (a Google app password) with STARTTLS on 587; the API no longer needs any `SMTP_*` variable. **Mailpit is dev-only**: it runs when `COMPOSE_PROFILES=mailpit` (in `.env.example`), which production leaves out. README → Deployment → **Notifications** has the ntfy and Gmail setup.
- **The worker installs its dependencies on every start** (like the web container), so new ones such as `nodemailer` reach its `node_modules` volume. `nodemailer` moved from the API to the worker.
- **Updated to jimbo.ui 0.14.2: the end of the world** — the Looks tab has an **Apocalypse** category (Nuclear, Undead, Wasteland, Cosmic, Collapse: fifteen looks, each with its own heading font, backdrop and motif); the Backdrop tab has a fifth group, **Ruin** (embers, ash, cracks, hazard stripes, a broken skyline, fallout, smog, barbed wire, static, shockwave); and the Brand tab has skulls, trefoils, flames and hazard-sign motifs.
- **Updated to jimbo.ui 0.14.1: console looks and heavier headings again** — page and section titles are back to the theme's heading weight, tracking and size (since the Tailwind 4 move they had fallen to a regular weight). The Looks tab has a **Consoles** sub-tab under Games with eleven retro console looks (PlayStation 1–3, Nintendo 64, Dreamcast, Xbox, GameCube, Game Boy Advance, PSP, Xbox 360, Wii); picking one also brings its menu font, backdrop and motif, and its tile shows them.

### Fixed

- **Artist photos and details stopped being fetched** for artists looked up before: finished jobs left in Redis blocked new ones for the same artist without a word.
- **Dependency changes now reach the web container on deploy** — `apps/web` is bind-mounted, so the container used whatever `node_modules` was installed last and skipped installing while `vite` existed (a Tailwind 4 deploy would have kept Tailwind 3). The entrypoint now runs `pnpm install` on every start; it takes a second or two when nothing changed.

### Removed

- **Signup, invites and email verification** — `/auth/signup`, `/auth/verify-email`, the `/invites` routes, the Signup and Verify email pages, `bootstrap-invite`, `INVITES_PER_USER` / `INVITE_TTL_DAYS`, the `invites` and `email_verification_tokens` tables and the users' invite and verification columns. Also dropped: the Web Push leftovers (`push_subscriptions`, `push_sent`, `app_secrets`, `users.push_prefs`). Requires migration `0020_single_account_notifications.sql`.

## [2026.11.0] — 2026-11-03

### Added

- **`deploy.json`** — the jimbo-deploy record for this app: laptop and Mac mini paths (the mini's checkout is on `jimbos-sloppydrive`), GitHub and Forgejo repos, both compose files, port 4444. The README's new **Deploy** section has the one-line deploy command for the mini.
- **Tests** (Vitest) — `pnpm test` runs unit tests for the shared helpers (dates and counts, "did you mean", CSV import, Last.fm and event-page parsing, media URLs) and a contract test that every URL the web client calls is a route the API serves. `pnpm test:smoke` requests every read endpoint the web app uses on the running dev stack and, with `SMOKE_SNAPSHOT_DIR`, fails if any response changed since the last run. See the README's **Tests** section.

### Changed

- **Updated to jimbo.ui 0.14.0: Tailwind 4 and new kit pieces** — the web app now builds with Tailwind CSS 4 through `@tailwindcss/vite`; `tailwind.config.js`, `postcss.config.js` and `autoprefixer` are gone, and the theme lives in `globals.css` (`@theme`). Utilities in the app's own code were renamed for Tailwind 4 (`shadow-sm` → `shadow-xs`, `outline-none` → `outline-hidden`, `bg-gradient-to-*` → `bg-linear-to-*` and so on), and the old colour names were replaced with theme ones (`accent-lime` → `accent`, `accent-pink` → `highlight`, `lime-*` → `accent-*`, `rose-*` → `highlight-*`). The kit gains forms (`TextField`, `TextArea`, `DateField`, `FileDrop`), overlays (`Menu`, `Popover`, `Tooltip`, `CommandPalette`), feedback (`toast()`, `ConfirmSheet`, `ProgressBar`, `Stepper`, banners) and data (`DataTable`, `Accordion`). The app shell renders the `Toaster`, and the Style guide shows all of these. The app looks the same otherwise.
- **Updated to jimbo.ui 0.13.0 (through 0.12.0): motifs, a moving backdrop and the view in the URL** — the jimbo-ui config section's **Brand** tab picks a **motif**: the theme's colours as circles (as before) or as triforces, sparkles, stars, hearts and more, and the favicon is now that motif in the accent on the page colour (until the theme loads, a lime circle on near-black). The **Backdrop** tab adds slow motion (Still, Alive, Pulse, Drift, Breathe, Sway; still for anyone set to reduce motion), the Looks tab has new game looks (Super Mario, Donkey Kong, more Nintendo, Sly Cooper, Tony Hawk's Underground) with series sub-tabs, there are new fonts, and the Style guide is split into sections. The dock's current tab is a solid accent fill. The config section's tabs, the map's search and chosen venue (`?q=`, `?venue=`) and Data cleanup's Venues/Artists tab (`?type=`) now stay in the URL, so a refresh or a shared link lands on the same view. The theme API now stores the whole theme object as sent (one `theme.json` value in `site_copy`), so the motif, backdrop motion and future jimbo.ui options save; a theme saved the old way still loads until it's next saved.
- **Code tidy-up, no visible change** — the show page is split into one file per section (`routes/concert/`: flyer, show info, attendance, lineup, setlists, media), and the concert API routes into read, write, flyer and lineup files. Copies of the same code are now one shared piece: the public media URL (`mediaUrl` in `lib/s3.ts`, was in nine route files), the Last.fm parsers (`lib/lastfm-core.ts`, was copied in the worker), `statusForDate` for CSV imports (`@tagg/shared/csv`), date and count formatting (five pages had their own), the "did you mean …?" matching (`lib/fuzzy.ts`) and the venue and artist name pickers (`components/VenueAutocomplete.tsx`, `components/ArtistAutocomplete.tsx`, were five copies). The festival page's artist picker now shows each artist's show count, like Add festival's. Unused code and imports are gone and TypeScript now rejects unused ones (`noUnusedLocals`).
- **Fresh installs create the schema with psql** — `pnpm db:migrate` is gone: it applied only migrations 0000–0004, while every later one is applied by hand. A new database now gets every file in `apps/api/drizzle/` in order (README → Quick start).

- **Updated to jimbo.ui 0.11.0: this app's details live only in `jimbo-ui.json`** — jimbo-ui no longer keeps a copy of Tinnitus's version or components, so updates and UI changes here no longer need a commit in jimbo-ui. `CLAUDE.md` now says to keep `components` in `jimbo-ui.json` current. No visible change.
- **Updated to jimbo.ui 0.10.0: text size, more fonts and backdrops, a themed iOS icon** — the Type tab has a **Size** slider for headings and for body, and every text size in the app follows it (the app's own `text-[15px]`-style sizes are now the named `text-15` sizes). There are nine fonts per group (Oswald, Pixel, Bungee, Neon and Script are gone; a theme that used one falls back to Archivo and Inter), twelve backdrops per group (48 in all) and a **Brands** category on the Looks tab. The iPhone home-screen icon is now drawn in the theme's colours. A phone that already added the app keeps its old icon until it's removed and added again. `index.html` keeps one `apple-touch-icon` (the one the theme redraws) instead of four. The theme API stores the sizes and the new backdrops.
- **Updated to jimbo.ui 0.9.0: the Theme tab is four tabs** — jimbo-ui config's long Theme page is now **Looks** (templates and *Share this look*), **Colours**, **Type** and **Backdrop**. They share one unsaved look and one save bar, so you can pick a look, adjust its colours and type, then save once. The section's tabs sit on one row that scrolls sideways on phones. The update check on the About tab is now part of a jimbo.ui release.
- **Updated to jimbo.ui 0.8.4 and its update check** — the photo or colour behind the top of show, artist, venue, festival and year pages now fades into the page instead of ending on a hard line, so the page backdrop shows through. Rows built as blocks (festival shows, setlists, cleanup tools) lose a stray divider line inside them. The jimbo-ui config section's **About** tab lists newer jimbo.ui releases and what updating would change, and its link on the Account page says when one is out (checked from GitHub at most once a day, for admins only). The Style guide shows the new charts (`TrendChart`, `BarChart`, `Sparkline`) and lists that switch between rows and tiles.
- **Updated to jimbo.ui 0.8.3: full screen on phones** — the installed app has a solid status bar in the theme's background instead of a translucent one, so iOS's blur at the top of the screen no longer covers the header (remove the app from the Home Screen and add it again to see it). The backdrop fills the whole screen and no longer scrolls or stops short of the bottom, and the top bar, dock, sheets, photo viewer, upload indicator, map and save bars all clear the status bar and home indicator the same way.
- **Updated to jimbo.ui 0.8.0: one jimbo-ui config section** — the Brand & theme and Style guide pages are now one section, **Account → jimbo-ui config** (`/jimbo-ui`, admins only), with **Theme**, **Brand** (logo and favicon), **Style guide** and **About** tabs. The old `/admin/brand` and `/admin/style` addresses are gone. On the Theme tab every look comes in **light, mid and dark** (a switch sets the tone every tile shows; sports teams' Home / Away switch is gone), there are twelve Legend of Zelda palettes under **Games**, and backdrops come in four groups (Abstract, Geo, Vintage, Texture — 21 patterns) with new **contrast** and **saturation** sliders, which the theme API now stores. The venue maps on show and venue pages use jimbo.ui's `MapView` (same look; without a Maps key they show a themed preview instead of an OpenStreetMap link). The Style guide shows the newly shared `KeyValue`, `SwitchRow`, `Autocomplete` and badge dots.
- **Updated to jimbo.ui's latest (unreleased, after 0.6.0): flat circles** — every colour circle is one flat fill at a fixed size, side by side: status dots on rows, the dots before stat labels and month headers, avatars and swatches lose their rings and shading, and the blurred colour blobs behind banners without a photo are gone. Inferred colours show faded instead of with a dashed ring. New **Pilot** template (lime, hot pink and cyan on near-black).
- **Updated to jimbo.ui's latest (unreleased, after 0.6.0): page backdrops** — the Brand page has a **Backdrop** section: an abstract pattern (ripples, waves, contours, geometry, light burst, dots, arrows or shapes) over a solid, gradient or glow base, with strength and size sliders. It shows behind every page from the first paint, travels with exported themes, and is saved by the theme API.
- **Updated to jimbo.ui's latest (unreleased, after 0.6.0): share a look** — the Brand page has **Share this look**: export the theme you're editing as a theme file, a `brand.config.ts` line or `tokens.css` (copy or download), and import a theme file to preview it before saving.
- **Updated to jimbo.ui's latest (unreleased, after 0.6.0): real team colours, fonts and sliders** — team, country and province themes now use only their own colours (no invented hues); every team has a **Home** and an **Away** look, and some Toronto and Ottawa teams a **Retro** one, for 363 templates in all. The Brand page adds a *Contrasting / Tonal* choice for colours it works out, **vibrancy** and **contrast** sliders, and 25 fonts (including blackletter) with weight and letter-spacing sliders. Page labels no longer have dots before them. The theme API stores the new settings.
- **Updated to jimbo.ui's latest (unreleased, after 0.6.0): themes for teams and places** — 218 templates in all, including every NHL, NBA, MLB and NFL team, Toronto, Ottawa and Chicago teams in other leagues, more countries and Canada's provinces and territories. The Brand page groups them as Everyday, Holidays, Countries, Provinces and Sports (with league and city tabs) and has a search box.
- **Updated to jimbo.ui 0.6.0 and its latest unreleased changes: a calmer, sharper look** — dates in lists are calendar tickets with the month on a coloured band; status dots are flat colour circles; page labels start with three small colour dots; buttons, tabs and pills are softly rounded rather than pill-shaped; cards, borders and row dividers are stronger, with etched lines between rows; the top bar, tab dock and sheets are near-solid instead of glassy. The Brand page has a **Type** section (sans, mono or serif for headings and body) and lets highlight and support be inferred from the other colours, with new Canada and Two-tone templates. The theme API accepts a theme with no highlight and stores the type styles. jimbo.ui's version numbers moved to 0.x (Tinnitus was on 0.5.0, formerly called 3.1.0).
- **Updated to jimbo.ui 0.5.0: a fourth colour and new templates** — a **support** colour (sky blue by default) now colours page labels above titles, avatar initials and third place in top lists; it's optional, and older saved themes get one worked out from their other colours. The Brand page has **Everyday**, **Flags** and **Holidays** template sets and four colour tabs, and warns if support text is hard to read. The theme API accepts and returns an optional `support`. Top lists' second place now uses the highlight instead of a fixed cyan.
- **Updated to jimbo.ui 0.4.0** — the shared system is now branded jimbo.ui and uses header text instead of a logo; Tinnitus keeps its own TINNITUS / a-go-go logo, so nothing changes on screen.
- **Updated to jimbo.ui 0.3.0** — jimbo-ui is now fully generic, so the shared files carry no Tinnitus names; the default theme's card on the Brand page is called **Volt** (same colours). Tinnitus keeps its own kit, shell, wordmark and favicon. No visible change otherwise.
- **Updated to jimbo.ui 0.2.0: stronger contrast on every theme** — cards, fields, borders and grey labels now step just far enough from the background to stay clearly visible, so mid and light themes (Denim, Slate, Daylight…) no longer look washed out; card borders are full strength; the Concrete template is a little darker. Sheets now cover the whole screen (a gap at the top on some pages is gone).
- **The brand system is now jimbo-ui** — the brand & UI standards moved to their own repo, [jimbo-ui](https://github.com/ryanjpeterson/jimbo-ui), so other apps can share them and pick up changes; it's also a Claude Code skill. Tinnitus is its first app and reference: `jimbo-ui.json` records the version, [docs/brand.md](docs/brand.md) (replacing `docs/brand-ui-standards.md`) lists what's Tinnitus's own. The app's own values moved out of the shared files into `src/lib/brand.config.ts` and `src/styles/tokens.css`, and the theme templates into `src/lib/themes.ts`; shared files are marked "Part of jimbo-ui (foundation)". No visible change.
- **Brand & theme page rebuilt** — instead of four native colour inputs and a static preview: a **Pick a look** gallery of ten bold templates (Tinnitus, Neon night, Acid, Sunset strip, Deep sea, Ultraviolet, Ember, Blackout, Daylight, Gig poster), each drawn as a miniature of the app in that theme — tap to try it across the whole app; and **Make it yours**, where you tap the colour to change (accent, highlight, background, logo) and drag in a touch-friendly picker (colour field, hue slider, quick swatches, hex). A save bar floats above the tab bar whenever there's something unsaved (*Undo* / *Save*).
- **More templates: mid and light** — 25 templates in **Dark**, **Mid** and **Light** groups: new mid tones (Slate, Denim, Forest, Burgundy, Dusk, Concrete, Fog, Sage, Clay) and light ones (Newsprint, Mint, Blush, Sky, Lemonade, Peach) join Daylight and Gig poster. Every template passes the readability checks.
- **The logo uses the theme's two colours** — TINNITUS is the accent (primary) and a-go-go the highlight (secondary); the separate Logo colour is gone, so the theme is three colours. TINNITUS's outline follows the text colour, so it reads on light themes; the favicon mark uses the accent. Count badges use the readable text colour for the highlight instead of fixed white.
- **Brand & UI standards guide rewritten as a full recipe** — the derivation formulas, every template's values, shell sizes, layers, surface recipes, motion and fonts, so another app can be built to look and behave the same.

### Removed

- **Web Push notifications and the offline page cache** — they needed HTTPS, so on the plain-http Tailscale address they were hidden and never ran. Gone: the push routes and reminder timer, `/offline/bundle`, the service worker (`vite-plugin-pwa`, `push-sw.js`), the Account page's Notifications and Save-for-offline cards, the launch-time cache warming, `docker-compose.https.yml`, `PUSH_TIMEZONE` and the `web-push` dependency. **Offline attendance edits stay** — they never needed a service worker. The Home Screen app keeps its name, icon and full-screen look from a plain `manifest.webmanifest`; a device that did install the old service worker gets a `sw.js` that clears its caches and removes itself. The `push_subscriptions`, `push_sent` and `app_secrets` tables and `users.push_prefs` are left in the database, unused.
- **Endpoints no screen used** — `GET /public/concerts` and `/public/concerts/:id`, `GET /public/copy`, `GET /admin/copy` and `PATCH /admin/copy/:key`, `PATCH /concerts/batch` and `GET /concerts/stats`, with their client methods (and `patchSeries`, which called a route that never existed). `site_copy` stays — the brand theme lives in it.
- **The Claude fallback in the ticket-link parser** — it ran only with an `ANTHROPIC_API_KEY`. Pasting a ticket link in Add show still reads the page's structured data and Open Graph tags. `ANTHROPIC_API_KEY` and `@anthropic-ai/sdk` are gone.

### Fixed

- **A changed theme showed up late** — the app trusted its saved copy of the theme for 5 minutes after opening, so a new look (or one changed on another device) could take that long to appear. It now shows the saved copy instantly and checks the server straight away.
- **Artist counts include only attended shows** — the Artists list counted every show an artist was on, including ones you missed or were only interested in, so an artist seen once could show "2 shows". The list now says **Seen once / Seen 3×**, or **Coming up** / **Not seen yet** for artists you haven't seen, and sorts by attended shows. The artist page header says **Seen N times** (with the longest gap), and its shows are split into **Coming up** (attending / interested) and **Seen** (attended, with that count). Search's "N shows" for artists counts attended shows too.

### Added — Brand theme and UI standards guide

- **Brand & theme** (Account → Brand & theme) — colour pickers for the **accent** (green), **highlight** (pink), **background** and **logo** colours. Changes preview live across the app and only stick when saved; theme templates, readability checks (WCAG contrast) and **Back to defaults**.
- **Everything follows the brand colours** — a new theme engine (`src/lib/theme.ts`) derives every colour token — surfaces, borders, text, tints, the "attended" style, button text — as CSS variables, and Tailwind's colours point at them. Light backgrounds work: surfaces step darker and text turns dark. The maps' style and pins, share images, charts and the browser's theme colour follow too. The last theme is applied before the page paints, so there's no flash of the default colours.
- **Logo and favicon** — the built-in wordmark and favicon recolour with the theme; either can be replaced by an upload (SVG, PNG, WebP or JPEG under 1 MB; SVGs with scripts are refused) and reset to the built-in one.
- **Style guide** (`/admin/style`) — every shared component, live in the current theme.
- **Brand & UI standards guide** — [docs/brand-ui-standards.md](docs/brand-ui-standards.md): voice, colour tokens, type, layout, components, patterns, accessibility, and a checklist for reusing this layout in other apps with different colours. Kept up to date with UI changes.
- Requires migration `0019_brand_theme.sql` (creates the settings table the theme is stored in, which was missing on some installs).

### Fixed

- `GET /public/copy` returned an error where the settings table had never been created.

### Changed

- **Upcoming opens on All** — the Upcoming tab now shows attending and interested shows together by default (Past still opens on Attended).

### Added — Couple and decouple festivals

- **Group shows into a festival** — on Shows, tap **Select**, tick shows, then **Add to festival…**: pick an existing festival, or create one (named from the venue and year to start with). Its dates and venue come from the shows. A show's page has **Add to festival** too.
- **Take shows out** — **Remove from festival** on a show's page, or **Remove** on any set on the festival page; the show goes back to its own name and link. **Ungroup festival** dissolves it entirely — every show stays, each keeping a copy of the flyer.
- **Empty festivals go away** — when a festival's last show leaves or is deleted, the festival is removed. If that last show has no flyer of its own it takes the festival's, so no poster is lost; otherwise the file is deleted from storage.
- **Several sets on one festival day** — shows you logged separately stay separate when grouped: the festival page shows each day with its sets, each with its own status, and the show page lists every set when switching days. A second set on a date gets the headliner in its link (`/shows/bluesfest-2025-pixies-2025-07-12`).
- **Inherit festival details** — a show in a festival is named for it, shows its flyer, and takes its venue if it has none; it gets its own back when it leaves.
- **Festival suggestions** — Data cleanup has a **Festivals** tab: standalone shows at a festival's venue within a week of its dates ("Add to Bluesfest 2025?"), and runs of 3+ shows with different headliners at one venue on nearby dates ("A festival?"). Add, group or dismiss each.
- **+ Add shows** on a festival page lists standalone shows from a week either side of its dates, its venue first.
- Requires migration `0018_couple_decouple_festivals.sql`.

### Changed

- The rule "one show per festival per date" is gone — a festival day can hold several shows.
- Four-option tab bars (like Data cleanup's) size each tab to its label on phones, so none get cut off.

### Documentation

- **README brought up to date with the app** — the project structure now lists every current file (about 50 were missing; `ConcertGridPage`, `PublicConcertPage`, `SeriesPage` and `useCopyValue` no longer exist); the feature overview describes the app as it is (tab dock, festivals as day containers, search, background uploads, what needs HTTPS) instead of the old grid editor, landing page and ratings; the roadmap is a short summary by area with the genuinely open items; the stack table drops AG-Grid and adds the PWA, viewer, setlist and push libraries.
- **API reference complete** — all 104 routes are documented (added `/health/deep`, `PATCH /auth/password`, invites list / issue / revoke, `/concerts/:id/flyer/url`, `/venues/map`, festival edit and flyer routes, setlist finder admin routes); endpoints no UI uses any more are marked as such.

### Changed — Background uploads, photo viewer on phones

- **Uploads run in the background** — adding photos or videos no longer covers the screen with a "please wait" box. Files go into a queue and upload one at a time while you keep using the app on any page. A spinning progress ring in the bottom-right corner (above the tab bar on phones) shows how many are left; tap it for the list, with **Pause** / **Resume**, **Cancel** and **Retry failed**. Pausing stops the file in flight, which starts over on resume. Files already on the show are skipped. The ring ticks and tidies itself away when everything's done. The per-artist drop zones use the same queue (and still tag the artist). Closing or reloading the app with uploads pending asks first — queued files can't survive a reload.
- **No more 20-file limit** per upload — the queue takes any number.

### Fixed

- **Photo viewer on phones** — the close button sat under the iPhone status bar (no safe-area padding), so the viewer could be impossible to leave; the page behind could scroll instead of the photos (iOS ignores the old scroll lock); and photos in off-screen slides could stay blank in Safari. Now: a solid black viewer with the close button clear of the notch, tap around the photo or **swipe down to close**, a scroll lock that works on iOS, videos that play inline, and neighbouring photos loaded up front.
- The photo delete button shows on touch screens (it only appeared on hover).
- **Account page on plain http** — the Notifications and Offline cards are hidden, since browsers only allow those over HTTPS.

### Added — Anniversary notifications and notification switches

- **Show anniversaries** — a notification on the anniversary of shows you attended: “15 years ago today · Foo Fighters / Against Me! · Air Canada Centre”. Several on the same day arrive as one (“On this day: 3 shows”). Sent once a year per show, from 10:00 local time. Shows on Feb 29 come round on Feb 28 in other years.
- **Choose which notifications you get** — Account → Notifications has a switch for each kind (Tonight, How was it?, Show anniversaries), saved to your account so every device follows it. All on by default. Requires migration `0017_notification_prefs.sql`.

### Added — Search, notifications, calendar feed, share images, ticket wall

- **Home tab, and Venues gets a map** — the tab bar is now Home · Shows · Artists · Festivals · Venues. The Map lives inside Venues behind a **List | Map** switch; both keep the Venues tab lit.
- **Search everything** — the magnifier in the top bar (or `/`) searches shows, artists, festivals, venues and every song in your setlists ("All My Life — heard 3×"). It filters a compact index on the device, so results are instant and it works offline. Recent searches are remembered.
- **Add a show from anywhere** — a lime **+** in the top bar (admins), on phones too.
- **On this day, with the flyer** — Home leads with the show's flyer card. When nothing happened on today's exact date it shows **This week, years ago** instead, so it appears most weeks.
- **Notifications** (Account → Notifications) — **Tonight: …** on the day of a show you're attending, and **How was …?** the morning after a show still marked attending, to mark it attended. Each is sent once. Uses Web Push with a key pair the server generates itself — no paid service or key. On iPhone it needs the Home Screen app over HTTPS (see below).
- **Calendar feed** (Account → Calendar) — a private subscribe link that keeps your Calendar app up to date with shows you're attending or interested in (and the last year attended). "New link" revokes the old one.
- **Share images** — **Share** on show, festival and Year in Review pages makes a story-sized (1080×1920) image from the flyer, title, date, venue and stats, and opens the share sheet (downloads on desktop).
- **Deeper stats** — artist pages show how many times you've seen them and the longest gap between sightings, plus **Songs heard most** from your setlists; venue pages list **Artists seen here**.
- **Ticket stubs** — tap 🎟 on a show's photo to mark it as a ticket stub; **Home → Ticket stubs** shows them all, oldest show first.
- **Native touches** — pull down at the top of any page to refresh; swipe left/right on a festival day to go to the next/previous day; pages load with content-shaped placeholders instead of "Loading…".
- **Edit while offline** — attendance changes (status, notes, ticket price, and the festival "every day" switch) made without a connection show straight away, wait on the device, and sync when you're back. The offline banner shows how many are waiting.
- **Festival brands** — each festival has a brand (e.g. "Bluesfest") linking its years: festival pages show **More Bluesfest** with the other years' flyers. The brand is filled from the name and editable on the festival.

### Fixed

- **Map pins were drawn about 10 px north of their venues** (marker images anchor at the bottom by default) — they're now centred on the venue. Venues at the same spot (renamed venues like Air Canada Centre / Scotiabank Arena) share one pin with a count, and the card lists every venue there. The map's zoom buttons moved clear of the tab bar.
- **Offline mode and notifications never reached the installed app** — the Mac mini serves the Vite dev server, which has no service worker, over plain HTTP, where browsers don't allow one. New `docker-compose.https.yml` serves the production build (nginx, now with large-upload support, gzip and correct service-worker caching), and the README's **Installed app: HTTPS and the production build** walks through turning on Tailscale HTTPS.
- Opening **/account** directly no longer bounces to sign-in while the session is still loading.
- The photo trash button only shows for admins.

### Changed

- **Festival names made consistent** — "Ottawa Bluesfest 2022/2023" are now "Bluesfest 2022/2023" like the later years; Punk in Drublic and Riot Fest get their years. URLs are unchanged.
- **Removed unused pieces** — the old `/series` API and the Festivals page's fallback to it, the never-used rating and RSVP-time fields, the empty tags tables, and the "dismissed" status (any such rows become "missed"). Requires migration `0016_brands_calendar_push_cleanup.sql`.
- New API dependency `web-push`.

### Changed — Floating tab bar, festival days counted from the dates

- **Phone tab bar is a floating dock** — a rounded, frosted bar lifted above the home indicator, with a soft shadow. The current tab gets a tinted pill and a filled icon, taps shrink slightly for feedback, and tapping the tab you're already on scrolls back to the top. Pages fade out beneath it; the follow-up count shows as a number badge on Shows. The map now runs to the bottom of the screen under the dock, with the venue card lifted above it.
- **Festival days count from the festival's dates** — a festival runs from its start to its end date, not just the days you logged. The 20th of a festival that starts on the 16th is **Day 5 of 5** everywhere (festival page, show page, Shows list), the **Days** stat is the festival's length, and **Days attended** shows on any multi-day festival (e.g. 1/5 when you went to one day of five). Festival links like `?day=5` use the real day number.

### Added — Readable show links

- **Shows have readable URLs** — the headliner (or festival) and date, e.g. `/shows/foo-fighters-2011-09-10` or `/shows/bluesfest-2025-2025-07-12`. Co-headliners are joined (`/shows/a-b-2019-05-01`); a second show with the same name and date gets `-2`. The slug follows the show: changing the lineup, date or festival, or renaming an artist, festival or venue updates it. Links by id and the older `venue-date` / `festival-date` links still open, and the address bar switches to the readable slug. Saved-for-offline shows are kept under both URLs.

### Changed — Show and festival rules enforced by the database

- **A show is a festival day exactly when it belongs to a festival.** The database sets the type from the festival link, so the two can't disagree. Adding a show with a festival makes it one of that festival's days; in the show editor, switching to "Concert" detaches it from its festival; a festival day without a festival is refused. Deleting a festival by any route leaves its days as ordinary shows.
- **Add show: "Tour name" is now "Festival"** — the optional field makes the show a day of that festival. (Tours had no separate meaning: they were stored as festivals.)
- **One show per festival per date** — a second one is refused ("That festival already has a show on that date").
- **Festival dates and venue keep up with the days** — a day outside the festival's dates widens them; a festival without a venue or year takes its first day's. Editing a festival's dates so they'd cut off one of its days is refused, and changing its venue moves the days that were at the old one.
- **Headliners** — a lineup has at most one headliner, and never a headliner alongside co-headliners (the database refuses both). New lineup rows default to *support*; when no billing is given, the last-listed act headlines. The show's headliner name (used for lists and search) is now maintained by the database from the lineup and artist renames, so it can't go stale; shows with no headliner use the top of the bill instead of the last-listed act.
- **CSV import (admin)** no longer marks every artist as headliner: the last-listed act headlines, and re-importing a show keeps its billing.
- **API errors** — the error handler is now registered before the routes, so it applies to them: database rule violations come back as clear 409/422 messages and unexpected errors as "Internal server error." without internal details.
- Requires migration `0015_show_integrity_and_slugs.sql`.

### Changed — Festivals are made of their days

- **One source for festival lineups and attendance.** A festival is now a container of day shows: each day is a show (like any multi-artist show) with its own lineup, attendance, photos and setlists, and the festival page is built from its days. Previously the lineup and attendance were stored twice — once on the festival (`festival_sets`, `festival_attendees`) and once on the day shows — and editing one never updated the other.
- **Festival page** — the full lineup, "All days" and "Day N" views now come from the day shows; each day shows your status for it (and links to that day's show); a **Days attended** stat (e.g. 2/3) appears on multi-day festivals; and artists show their stage when one is set. The admin **Attendance** card sets every day at once (open a day to change just that one) — it replaces the old festival attendance form, which never showed saved values.
- **Editing a festival lineup edits its days** — each artist's date picks the day; a new date adds that day as a show (starting with your attendance for the festival), and a day left with no artists is removed unless it has photos or setlists.
- **Creating a festival creates its days** — one per date in the lineup, or one per date of the festival when no lineup is given yet, each with the attendance you chose.
- **Deleting a festival keeps its days** as ordinary shows, with their attendance, photos and setlists.
- **Festivals list** — cards show the number of days and your attendance status, worked out from the days.
- Stage moves onto the day's lineup row (`concert_artists.stage_name`). Requires migration `0014_festival_days_single_source.sql`, which carries anything only the old tables held onto the days before dropping them.

### Fixed

- **Artist thumbnails on the Artists list didn't load** — the list sent the photo's storage key rather than its URL, so the image link was broken while the artist page (which gets the URL) showed the photo. `GET /artists` now includes `imageUrl` and the list uses it.

### Added — Offline app, artist photos, venue map panel

- **Works offline** — the installed app keeps every API response it loads for 60 days (network first, falling back to the saved copy after 4 s on a slow connection) and every flyer and photo for 180 days (shown instantly from the device, refreshed in the background). On launch it quietly pre-loads the main lists (Stats, Past and Upcoming shows, Artists, Venues, Festivals, Map, Year in review). **Account → Offline → Save everything for offline** stores every show, artist, venue and festival page with its images. A banner says when you're offline. Auth and admin responses are never cached, and signing out still clears the saved data.
- **Offline bundle API** — `GET /offline/bundle?part=…` returns all pages of one kind in a single request (four requests for the whole log instead of ~1,700, which the per-IP rate limit would have stretched to a quarter of an hour). Pages are produced by running the normal routes in-process, so they're identical to what the app fetches.
- **Artist photos fill in automatically** — the hourly enrichment job now finds a photo for every artist without one: Deezer (exact name match, the listing with the most fans) and, failing that, the Wikimedia Commons image linked from the artist's MusicBrainz id. Photos are downloaded into storage, never hot-linked; `image_source` keeps where each came from. Bios, genres and MusicBrainz ids from Last.fm were already stored on each artist.
- **Hourly enrichment moves through the list** — it used to re-queue the same 50 artists every hour (Last.fm never returns photos, so they always looked unfinished). Each artist now records `enriched_at` and is retried only after 30 days, never-tried artists first. Requires migration `0013_artist_photos.sql`.
- **Map is full screen** — edge to edge between the app bar and tab bar, with a **Venues panel** in place of the title box: venues grouped by city (busiest first), searchable by venue or city. Tapping a city zooms the map to fit just its venues and lists them; tapping a venue zooms in and opens its card; **All** zooms back out. On phones the panel starts as a small "Venues" button.

### Changed

- **Festivals have no rating** — removed from the festival page's stats and attendance editor.

### Changed — Full-width banners, tap-to-view flyers, nicer cards

- **Full-width banner** on show, artist, venue and festival pages (and Year in review): the blurred image now runs edge to edge with no frame or rounded corners and fades into the page, while its text lines up with the page column. A top bar holds the back button on the left and the **status flag on the right** (shown to everyone on show pages). Year in review uses the same banner over the year's first flyer, with the previous/next year arrows top-right.
- **Tap the banner image for full size** — the poster, artist image, venue photo or festival flyer opens full screen (tap or Escape to close).
- **No second poster on show pages** — the large flyer card below the banner is gone; admins upload, replace, import from a URL or remove the flyer from the banner's buttons. Show pages are one column, with the map in a Location section on every screen size.
- **Cards** — a soft top-to-bottom gradient, a faint top highlight and a gentle shadow everywhere; the Lineup shows each artist with an initials avatar, top-billed artists highlighted in lime with their billing.

### Fixed

- **Old venue links said "Venue not found"** — a venue's alias URL (for example one left by a merge) answered with an HTTP redirect, which the page's API request followed to the web route. The API now returns the venue for an alias and the page switches to its current URL.

### Changed — Export moved to admin, now CSV, JSON or Markdown

- **Import & export** — the admin Imports page (Account → Import & export) now has an **Export** section next to the CSV import, with three downloads: **CSV** (same columns as the import file plus `setlist`; can be imported again), **JSON** (every show with venue, status, rating, notes, ticket, lineup and setlists) and **Markdown** (a readable log grouped by year, newest first, with each setlist under its show). The Export button is gone from the Shows page.
- **API** — new `GET /users/me/export.json` and `GET /users/me/export.md` alongside `export.csv`; all three are built from one export model.

### Added — Automatic setlist finder

- **Worker finds setlists on its own**, like artist enrichment: every hour it takes up to 30 artists on attended, past shows that have no setlist (newest shows first), searches setlist.fm by artist and date, and links a result only when the artist name and the venue's city match and the setlist has songs. Songs are stored straight away, so they show on the show page, artist page, Year in review and the CSV export. A setlist already linked to another show is left alone.
- **Misses aren't searched every hour** — each search is recorded (`setlist_lookups`); a miss is retried at most twice more, 30 days apart, since setlists are often added after a show.
- **Rate limits** — calls are spaced 1.2 s apart; the finder counts its calls per UTC day in Redis and stops at 700 (about half of setlist.fm's free ~1,440/day, leaving the rest for searches made in the app); a 429 pauses the whole queue for 15 minutes and puts the lookup back in line instead of recording a miss.
- **Progress on Data cleanup → Health** — artists with a setlist out of all on attended shows, how many were found automatically, how many aren't on setlist.fm yet, how many are still to check, and calls used today; **Run now** queues a batch immediately.
- Setlist.fm parsing and matching moved to `lib/setlistfm-core.ts`, shared by the API and the worker. The worker now receives `SETLISTFM_API_KEY`. Requires migration `0012_setlist_lookups.sql`.

### Fixed — Loaded setlists now save; setlists in the CSV export

- **"Load" saves the setlist** — finding a setlist with **Load** on a show page now links it to the show and stores its songs, the same as pasting a setlist.fm URL. Before, Load only displayed the result, so it was gone after a refresh. Edit / Remove are available straight away.
- **CSV export has a `setlist` column** — each show × artist row carries that artist's setlist as a JSON string, `{"setlistfm":"<id>","sets":[{"name":"Set 1:","songs":[…]},{"name":"Encore","songs":[…]}]}`, or is empty. Re-importing an exported file still works: the importer reads columns by name and ignores the extra one.

### Added — Data cleanup (admin)

- **Data cleanup page** (`/admin/data`, linked from Account) with three tabs:
  - **Duplicates** — suggested duplicate venues and artists, grouped: same name ignoring case, accents, punctuation and a leading "The" ("The Bronson Centre" / "Bronson Centre"); same name apart from generic venue words ("Bronson Theatre"); or a similar spelling. Venues must share a city. Pick the record to keep (the one with the most shows is preselected), preview what moves ("Moves 9 shows, 2 photo tags. Fills in coordinates."), and merge: shows, festivals, festival sets, setlists and photo tags move to the kept record, blank details are filled in from the duplicate, and a merged venue's old name becomes an alias so imports keep matching and its old URL redirects. **Not duplicates** hides a group for good.
  - **Health** — city spelled more than one way (pick the spelling to use), names with stray spaces (tidy all), venues and artists with no shows (delete all), shows with no status or no artists, and venues missing a city or map location — each with links to fix.
  - **History** — every merge; the most recent one can be **undone**, restoring the removed record and everything that moved exactly.
- **Add show warns about likely duplicates** — before creating, it checks the venue and each artist against existing records; "Venue "Bronson Centre" looks like The Bronson Centre · Ottawa (17 shows)" offers **Use it**, or **They're different — add anyway**.
- Requires migration `0011_data_cleanup.sql` (apply by hand).

### Changed — Setlists cached locally, attended-and-upcoming pages, fuller show banner

- **setlist.fm songs are cached in the database** — linking a setlist now copies its songs (with set and encore boundaries) into `setlist_songs`; older links are filled in the first time a show or artist page reads them (a few per request). Show pages render setlists from the cache with no setlist.fm call, and **visitors now see setlists too** on attended shows (read-only; linking stays admin-only). The artist page's setlists and Year in review's "Songs heard live" now have data. Links are stored as the bare setlist.fm id, so the same setlist pasted as a URL and as an id is one link. `src/scripts/cache-setlists.ts` normalises existing links, removes the duplicates that reveals, and fills the cache. Requires migration `0010_setlist_song_sets.sql`.
- **Venue and artist pages show attended and upcoming shows only** — attended, attending and interested. Missed and cancelled shows stay on the Shows page (Past → All / Missed / Cancelled). Venue counts follow the same rule, "first visit" counts attended shows only, and venue rows now show their status dot.
- **Show banner** — the blurred flyer now fills the whole banner instead of sitting behind a heavy dark gradient; the bottom stays darker so the title reads.

### Changed — Upcoming / Past shows, media only for attended shows

- **Shows has two tabs** — **Past** (attended, missed and cancelled, newest first; the default) and **Upcoming** (interested and attending, soonest first). The status filter offers only that tab's statuses and opens on **Attended** (Past) or **Attending** (Upcoming) — "All" is one tap away; the sort is worded per tab ("Soonest first"). The tab lives in the URL (`?view=upcoming`), and old `?status=attending` links open on the right tab. An empty Upcoming tab offers "+ Add show" (admin) or "See past shows".
- **Setlists and media only for attended shows** — a show page shows the setlist section and the photo/video gallery only when the show is marked **Attended**; admins see a one-line note saying they open up once it is. Visitors see the same rule: the show detail API now returns `status` (the signed-in user's, otherwise the logged status) for everyone.
- **No more "Dismissed"** — it's no longer offered in the attendance picker or filters (shows that already have it keep it).
- **API** — `GET /concerts?status=` accepts a comma-separated list (`interested,attending`).

### Changed — Consistent type, controls and screens

- **One type system** — Archivo 800 for headings, Inter for everything else; the JetBrains Mono UI text (≈320 uses) and all 9–10px text are gone. Numbers use tabular figures app-wide. Small helper and error messages are 14px instead of 12px. Section and field labels are sentence case; all-caps is reserved for the small `.eyebrow` label.
- **Shared controls** — new `.btn` (pill buttons in primary / secondary / ghost / danger, with a small size), `.field`, `.label`, `.chip`, `.link-action` and `.meta` classes in `globals.css`. Every form input, select and textarea, every button and every inline action across the show, artist, venue and festival pages, the Add show / Add festival forms, the follow-up prompt and the account page now uses them. `Button`, `Input`, `Label` and `Card` wrap the same classes.
- **Sheets for every modal** — Add show, Add festival and the follow-up prompt open as a bottom sheet with a grab handle on phones and a centered dialog on desktop, with one header and close button.
- **Auth and admin screens** — sign-in, sign-up and email verification use the same card, larger logo and type as the rest of the app. CSV imports moved inside the app shell (header, tab bar) and use the shared page header, sections and list rows.
- **Less clutter** — show rows show status as a single coloured dot (label on hover and on the show page) and list titles cap at two artists ("Hatebreed / Terror +4"); the read-only lineup is a list of tappable artist rows, top-billed names larger, without stars or role tags; the Stats page drops the year × month heatmap (it repeated the year bars and month chart), year bars are a single bar and count, and the leaderboards show the top 10.

### Removed

- **Landing page and copy editor** — the public landing page had not been routed since the stats page became home, and the copy editor only edited that page's text. Both pages (and `useCopyValue`) are removed; the `site_copy` table and its API are left in place.

### Changed — Shows named by their whole bill; festivals grouped

- **Whole bill, not one headliner** — everywhere a show is named (Stats milestones, On this day, first/most recent show, Year in review, Shows list, show pages, venue history) it now reads as the full lineup in billing order, e.g. "Foo Fighters / Against Me!" (up to three names, then "+N"). Previously one artist was picked — for festival days often just the alphabetically first act.
- **Festival days read as the festival** — a festival day is titled with its festival ("Warped Tour", "Bluesfest 2025"), with "Day 3 of 7" and that day's lineup underneath. One-day festivals skip the day label.
- **Festival page: whole festival or one day** — the lineup has a view picker (a select on phones, pills on desktop): **Full lineup** (every artist once, tagged with their day), **All days** (day-by-day cards), or a single **Day N**. The choice is in the URL (`?day=all`, `?day=3`) so a day can be linked to.
- **Festival-day show pages** — eyebrow reads "Festival · Day 2 of 7"; a **Festival days** list under the lineup jumps between days (the current one marked) or out to the full festival lineup.
- **Year in review flyer wall** — a festival's days fold into one tile linking to the festival, labelled with how many days you went.
- **API** — new `lib/show-info.ts` (`loadShowInfo`) returns each show's lineup, festival and day number. Deep stats and year-review shows gain an `info` object; `GET /concerts` items gain `festivalDay: { number, count }`; `GET /concerts/:id` gains `festivalDays` (every day of the festival with its lineup); venue detail concerts gain `info`.

### Changed — App-style UI refresh

- **Shared UI kit** (`src/components/ui/kit.tsx`) — every page is now built from the same parts: page header, detail-page hero, section, list rows, media cards, link cards, stat tiles, ranked lists, search/select fields, pill tabs, pager, empty/loading states, and one attendance-status palette. Component classes in `globals.css` (`.card`, `.eyebrow`, `.h-page`, `.h-section`, `.field`) keep cards, headings and inputs identical everywhere. A `useListParams` hook replaces four copies of the URL page/search/filter logic, and `src/lib/format.ts` replaces per-page date helpers.
- **Bolder headings** — Archivo at weight 800 replaces Antonio, in sentence case rather than all caps. Antonio and Caveat Brush are no longer loaded.
- **Ticket-app layout** — shows are listed as rows with a date block (month in pink, big day, weekday/year), venue, supporting acts, status and a chevron; the Shows list is grouped under month headers. Artist, venue, show and festival pages open with a hero banner: the image blurred behind a dark gradient, a thumbnail, bold title, details and pill action buttons.
- **App-first on phones** — sticky app bar with an account avatar, a taller bottom tab bar with an active indicator, bigger text and 44px+ tap targets, full-width search and filter selects, larger Prev/Next pager buttons. Nothing scrolls sideways any more: the Year in review year strip is a select on phones (wrapped pills on desktop) and the Stats heatmap fits a phone screen.
- **Index pages** — Artists is a list of rows (show count first so it survives truncation); Venues and Festivals are photo/flyer cards with the same card style.
- **Detail pages** — sections in a consistent order with bold section headings; the artist bio moved below the show list and collapses to four lines; a show with no flyer no longer shows an empty flyer box to visitors; maps sit directly under a "Location" heading.
- **Account page** — admin tools shown as link cards; full-width sign-out button.

### Fixed

- **"+ Add festival" was shown to signed-out visitors** — the button now only appears for admins (the API already rejected non-admin requests).

### Added — Year in review

- **Year in review** (`/year/:year`, `/year` opens the latest year) — a recap page for every year with attended shows. A year strip and prev/next arrows step between years, skipping years with no shows; the current year is labelled "so far".
  - Headline numbers: shows (with change vs the previous year), artists seen and how many were first-timers, venues (and how many were new), cities, festivals.
  - Highlights: first and last show of the year, most-seen artist, busiest month and favourite night.
  - Month-by-month and day-of-week bars, artists seen more than once, every first-time artist, top venues (first visits marked), festivals with day counts.
  - **Songs heard live** — total songs from saved setlists and the songs heard at more than one show (hidden when no setlists were saved that year).
  - **Flyer wall** — every show of the year in date order, with photo/video counts.
  - Reached from a new "Year in review" card on the Stats page; the year labels in "Activity by year" now link to their review.
- **New public API endpoints** — `GET /concerts/year-review` (years with attended shows) and `GET /concerts/year-review/:year` (one year's recap). Attended shows only; no personal notes or prices.

### Fixed — Attendance, Shows list, hardening

- **Attendance picker showed "Interested" on every show** — `GET /concerts/:id` never returned attendance, so the editor always fell back to its default. The endpoint now returns the signed-in user's own attendance (omitted for anonymous visitors, so notes and ticket prices stay private). The picker opens on the saved status; a show with nothing logged shows "Not logged — pick a status", and **Save changes** stays disabled until a value actually differs from what's saved.
- **Search could yank you back to the list** — the 300 ms search debounce is cancelled when leaving the Shows page, and it now merges into the current URL params so a status/sort change made while typing isn't lost.
- **CSV export** — available on mobile too, shows "Exporting…" and an error message on failure, and no longer revokes the download URL before Safari has started the download.
- **Past the last page** — `?page=` beyond the end now says how many pages there are with a link back to page 1, instead of "No shows yet. Import your CSV…".
- **Zoom and rotation** — removed `user-scalable=no` (pinch-zoom works on photos and flyers again) and the portrait-only manifest lock (landscape video in the installed app). Form fields are 16px on phones so iOS doesn't auto-zoom when you tap into them.
- **Service worker** — direct navigations to `/api/*` and `/tagg-media/*` now go to the server instead of being answered with the app shell.
- **URL parser hardening** — `POST /concerts/parse-url` is admin-only and goes through a new `safeFetchText` helper (`apps/api/src/lib/safe-fetch.ts`) that refuses loopback, private, link-local and CGNAT/Tailscale addresses (checked again on every redirect), with the 10 s timeout covering the full body download.
- **Auth hooks** — `requireUser` / `requireAdmin` now `return reply` after sending 401/403, as Fastify 5 expects of async hooks.

### Changed

- **Admin tools moved to the Account page** — the CSV imports and copy editor links and the services/health panel lived on an unused dashboard and were unreachable from the UI; they're now on `/account` for admins. The services panel is its own component (`src/components/ServicesPanel.tsx`). The unused `Dashboard`/`Tile` components and AppShell's now-unneeded stats query were removed.
- **Version string** — the hand-edited `v2026.05.31` footer is replaced by the build date (`__APP_VERSION__`, injected by Vite), shown on the Account page.

### Fixed — Mobile / PWA polish

- **Sign out on mobile** — the mobile header only links to the account page, which had no sign-out control, so there was no way to sign out on a phone. The account page now has a **Sign out** button. The unused full-screen `MobileMenu` overlay was removed from `AppShell`.
- **iOS status bar overlap** — with the `black-translucent` status bar, the header sat under the clock/notch in standalone mode. The header now pads by `env(safe-area-inset-top)`. Vertical safe-area padding was removed from `body`, where it combined with `height: 100%` to make every page slightly taller than the screen (constant rubber-band scrolling).
- **Follow-up dot on the bottom nav** — the pink indicator was positioned against the whole nav bar instead of the Shows icon; it now sits on the Shows item.
- **Signed-in data cleared on sign-out** — signing out now clears the React Query cache and the service worker's `api-cache`, so attendance, personal notes and follow-ups can't reappear on a shared or offline device. `/api/auth/*` responses are no longer cached by the service worker at all.
- **Attendance editor** — "Save changes" now reflects whether the form actually differs from the saved values (reverting an edit disables it again instead of leaving a button that does nothing), stays in "Saving…" until the refreshed show arrives, and shows an error message if the save fails. The attendance and show-details editors now reset when moving directly from one show to another instead of carrying over the previous show's values.

### Added — PWA support for iOS and desktop

- **PWA (Progressive Web App)** — app can now be installed on iOS via Safari "Add to Home Screen" and on desktop via Chrome/Edge install prompt.
  - Service worker with offline caching for fonts and static assets
  - API responses cached with NetworkFirst strategy (5 minute TTL)
  - iOS-specific meta tags for standalone mode, splash screens, and touch icons
  - Dark theme status bar (`black-translucent`) for immersive iOS experience
  - Safe area insets respected on notched devices
  - Icon generation script (`pnpm generate-icons`) for regenerating PWA icons

### Removed

- **Timeline page** — removed the Guitar Hero-style 3D timeline visualization along with Three.js dependencies (`three`, `@react-three/fiber`, `@react-three/drei`)

### Added — Last.fm artist enrichment, URL import for photos, artist stats improvements

- **Last.fm artist enrichment** — automatic fetch of bio, genre, and MusicBrainz ID from Last.fm. New env var `LASTFM_API_KEY` (optional). Artist edit form gains a "Fetch from Last.fm" button for immediate enrichment. A scheduled worker automatically enriches 50 artists per hour that are missing bio or image. Note: Last.fm no longer provides artist images (all are placeholders); Spotify fallback planned for future.
- **URL import for venue photos** — venue edit form now has Upload/URL/Remove buttons for cover photo (consistent with artist images and festival flyers). Paste an image URL instead of uploading a file.
- **URL import for artist images** — artist edit form now has Upload/URL/Remove buttons for artist image. Same flow as venues and festival flyers.
- **Artist stats: attended-only first/last seen** — artist page `firstSeen` and `lastSeen` dates now count only shows with `attended` status. Shows marked interested/attending display as "Playing [venue] on [date]" instead of inflating the seen count.
- **New API endpoints:**
  - `POST /artists/:slug/enrich` — fetch from Last.fm immediately
  - `POST /artists/:slug/enrich/queue` — queue for background enrichment
  - `POST /artists/enrich/bulk` — queue all artists missing bio/image
  - `POST /artists/:slug/image/url` — import image from URL
  - `DELETE /artists/:slug/image` — remove artist image
  - `POST /venues/:slug/photo/url` — import cover photo from URL
  - `DELETE /venues/:slug/photo` — remove venue cover photo

### Added / Changed — Stats polish, consistent index cards, home tile fixes

- **Home "Attended" tile** — "Shows logged" renamed to **Attended**; the value now shows the attended count (lime) and the sub-line shows total logged. Clicking navigates to `?status=attended`. Previously this tile navigated to all concerts and showed a less actionable number.
- **Status breakdown removed (Stats page)** — the status donut chart and `StatusDonut` component are gone. The "Activity by year" section is now full-width.
- **"On This Day" uses local browser time** — the frontend passes `?localDate=YYYY-MM-DD` (using the browser's local calendar date via `toLocaleDateString("en-CA")`) so "On This Day" shows shows from the correct date regardless of where the server is hosted. The API accepts and validates this param, falling back to server date if absent or malformed.
- **Milestones "Untitled show" fixed** — the milestones SQL now coalesces `headliner_hint` with the first headliner artist name (then any artist name) so milestone shows without a cached hint no longer appear as "Untitled show". Same fix applied to the "On This Day" query.
- **Consistent index cards** — Artists, Venues, and Festivals pages now all use a shared `EntityCard` component (`src/components/EntityCard.tsx`). Same border, hover, image-or-initials, and text layout across all three. Festivals changed from a list of rows to a 2–4 column card grid with yellow initials placeholder, matching the visual language of Artists and Venues.

### Added / Changed — New logo, video uploads, progress overlay, home page fixes

- **New logo** — replaced Metal Mania + Grenze Gotisch text-based wordmark with the Illustrator-exported vector logo (`tagg-logo.svg`). `Wordmark.tsx` embeds the paths directly; no Google Fonts required for the logo. Metal Mania and Grenze Gotisch removed from the Google Fonts link in `index.html`. Favicon updated to the new wordmark.
- **Home page "Watchlist" tile** — replaced the broken "Photos" tile (which did nothing) with a **Watchlist** tile showing the `interested` count in purple. Clicking it navigates to `?status=interested`. Tile value colour now reflects its accent (lime/yellow/purple).
- **Status breakdown removed** — the row of clickable count badges (Attended / Attending / Interested / Missed) at the top of the concerts list has been removed. The "+ Add show" and "Export CSV ↓" buttons that were in that strip are now in the main toolbar row alongside the filter tabs, search, and sort controls.

### Added — Video upload support + upload progress overlay

- **Video uploads** — photos, videos, and reels (MP4, MOV, WebM) can now be uploaded from concert detail pages. The backend already transcoded video to H.264 MP4 + WebP poster frame; the missing plumbing is now wired end-to-end:
  - API `MAX_VIDEO_BYTES` raised to **500 MB** (images stay capped at 30 MB); per-type enforcement happens after buffering.
  - `video/webm` added to allowed MIME types (`.webm` extension).
  - `resolveUrls()` now exposes the transcoded `video` key so the lightbox plays the H.264 variant instead of the raw original.
  - `PhotoItem.urls.video` field added to the frontend type.
  - Lightbox uses `urls.video ?? urls.original` for video items; adds `poster` (WebP thumb) and `autoPlay`.
  - "Upload by artist" zones now accept video MIME types (`mp4`, `quicktime`, `webm`).
  - Section header "Photos" renamed to **"Media"**; upload button "+ Add photo" renamed to **"+ Add media"** throughout.
- **Upload progress overlay** — a full-screen modal overlay (z-60, blurred backdrop) appears during any upload (main gallery or per-artist zone) and blocks all interaction until the upload completes. Shows a spinning ring, live `N%` percentage, and an animated progress bar driven by XHR `upload.progress` events. `api.uploadPhoto` now uses `XMLHttpRequest` instead of `fetch` to enable real upload progress tracking.

### Added / Changed — QoL sweep, status polish, lightbox navigation

- **Lightbox keyboard navigation** — Escape closes the photo lightbox; ← / → arrow keys step through photos in sequence; prev/next chevron buttons visible when applicable; current position counter ("3 / 12") shown at top.
- **Status colours applied consistently** — every view that shows attendance status now uses the correct colour for each state (lime/yellow/purple/red). Previously missed locations fixed: `VenuePage`, `ArtistPage`, `ConcertsPage` stats strip and status tab bar, `AddConcertModal` status picker, `ConcertDetailPage` status chip, `FollowUpPrompt` "Missed" button, `AppShell` dashboard "Upcoming" tile.
- **Per-status active tabs** — the status filter tabs in `ConcertsPage` now each highlight in their own colour when active (lime for Attended, yellow for Attending, purple for Interested, red for Missed) instead of always lime.
- **AddConcertModal status picker** — each status button now highlights in its own accent colour when selected (yellow for Attending, purple for Interested, lime for Attended, red for Missed).
- **Status labels capitalised** — all bare `{status}` strings replaced with proper labels ("Attended", "Attending", "Interested", "Missed", "Cancelled", "Dismissed") in `ConcertDetailPage`, `ArtistPage`, and `VenuePage`.
- **Festival badge colour** — the "festival" overlay badge on concert cards changed from pink to yellow (matches the festival-day theme, not an error state).
- **FlyerPlaceholder per-status tint** — concert cards without a flyer now use a faint tint matching the attendance status (lime for attended, yellow for attending, purple for interested, red for missed) instead of always lime.
- **Festival series name on concert cards** — festival/series name shown in yellow monospace below the headliner on cards in `ConcertsPage`; hidden for regular concerts.
- **Event series name fallback** — all "Unknown" show labels across `ConcertsPage`, `ConcertDetailPage`, `FollowUpPrompt`, and `VenuePage` now fall back to the event series name before giving up.
- **FestivalsPage hover** — festival list cards use `hover:border-accent-lime` instead of `hover:border-accent-pink`.
- **Event series labels** — event series / festival name in `ArtistPage` and `VenuePage` concert history changed from `text-accent-pink` (looked like an error) to `text-text-subtle italic`.
- **Keyboard `Escape` for modals** — `AddConcertModal` and `FollowUpPrompt` now listen for `Escape` and dismiss when pressed.
- **Dashboard tile** — "Upcoming" tile now uses yellow hover border instead of pink, consistent with the attending status colour.
- **Version bump** — app footer updated to `v2026.05.27`.
- **Type cleanup** — `ConcertGridPage` row type no longer carries the removed `rating` / `_origRating` fields.

### Added / Changed — Logo · Status colors · Per-artist uploads · Tailscale · Stats revamp · Ratings removed

- **New logo design** — "TINNITUS" now uses Metal Mania (horror/punk font via Google Fonts) and "a-go-go" uses Grenze Gotisch in red. `Wordmark.tsx` renders an inline SVG so the fonts load from the page's Google Fonts link; all instances still use `<Wordmark svg />` — no call-site changes required.
- **Nav renamed** — "The log" navigation label and all breadcrumbs renamed to **"The Damage"** across the entire app.
- **Status colour system** — attendance statuses now have a consistent, distinct colour identity: **attended = lime**, **attending = yellow**, **interested = purple**, **missed = red**; cancelled and dismissed remain muted grey. Updated everywhere: `ConcertsPage`, `ConcertDetailPage`, `ConcertGridPage`, `PublicConcertPage`, `LandingPage`, `StatsPage`.
- **Ratings removed** — rating field removed from the UI throughout (attendance editor, grid editor, public detail page, stats page). The DB column is preserved; no migration needed.
- **Per-artist photo uploads** — a new "Upload by artist" panel appears below the photo gallery on each concert detail page. Each artist in the lineup gets their own drag-and-drop / click-to-upload zone. Photos uploaded via an artist's zone are automatically tagged to that artist via `PUT /photos/:id/artists`. The main gallery and tag-by-artist mode remain available alongside this feature.
- **Stats page revamp** — top artists and venues now display as numbered card grids (rank badge + name + year range / city + show count) instead of horizontal bars; top 3 get medal colours (lime #1, cyan #2, pink #3). Day-of-week and month-of-year bar charts are 2× taller. The density heatmap uses more compact cells. Rating distribution section removed. Avg rating tile removed. Series/event name used as fallback for "Untitled show" when `headliner_hint` is null (on-this-day + milestones). API queries updated to join `event_series` for `series_name`.
- **Tailscale / remote access** — `docker-compose.tailscale.yml` overlay added; `pnpm dev:tailscale` script added; `.env.example` annotated with `CORS_ORIGINS` and `MINIO_PUBLIC_URL` instructions for Tailnet access from macmini / macbookair.

### Added — Stats page

- **Stats page** (`/app/stats`) — full personal analytics dashboard powered by a new `GET /concerts/deep-stats` endpoint. All charts are custom CSS/SVG — no chart library dependency.
  - **Overview tiles** — shows logged, attended, unique artists seen, venues visited, years active, avg rating
  - **On This Day** — accent-pink card shown when you have shows on today's date in previous years; links to public show pages with "X years ago" labels
  - **Activity by year** — stacked horizontal bar chart; lime = attended, greyed = total logged; avg rating per year
  - **Year × month heatmap** — GitHub-contribution-style grid; opacity scales with show count; hover for exact count
  - **Day of week + Month of year** — mini vertical bar charts showing when you tend to go out
  - **Top 20 artists** — horizontal bars with avg rating badge; top 3 highlighted lime, rest in muted grey; links to artist pages
  - **Top 15 venues** — same treatment in accent-pink for top 3; links to venue pages
  - **Rating distribution** — vertical bars 1–10; green = 8–10, red = 1–4
  - **Status donut** — SVG `stroke-dasharray` ring chart with legend
  - **Ticket prices** — average + most expensive show with a link
  - **Milestones** — vertical timeline of the 1st, 5th, 10th, 25th, 50th, 100th, 200th, 500th attended show; each links to the public show page
- **API: `GET /concerts/deep-stats`** — runs ~8 queries in parallel via `Promise.all`; requires auth; scoped strictly to the requesting user

### Changed — Co-headliner display · top-billing exclusivity rule

- **Co-headliner headers** — concert titles now show all co-headliners joined with " & " (e.g. "Band A & Band B") in `ConcertDetailPage` and `PublicConcertPage`. The landing page list rows do the same for the primary headline, and the secondary support line no longer re-lists co-headliners (they're already in the headline).
- **Top-billing exclusivity enforced** — a lineup cannot mix `headliner` and `co_headliner` roles simultaneously; they represent different promotional arrangements:
  - **Frontend auto-correction** in `LineupEditor`: changing an artist *to* `headliner` auto-demotes any existing `co_headliner`s to `support`; changing *to* `co_headliner` converts any existing `headliner` to `co_headliner`. Same cascade applies when adding a new artist. A pure `enforceTopBilling()` helper function handles both directions.
  - **Server-side validation**: `PUT /concerts/:id/artists` now returns HTTP 422 if the submitted lineup mixes both roles.
- **`headlinerHint` sync for co-headliners** — when a concert has co-headliners, the `concerts.headliner_hint` column (used by fast list queries) is now set to all co-headliner names joined with " & " rather than only the first one.
- **★ star marker extended** — the lineup star badge in `LineupEditor` read mode and edit mode now appears on `co_headliner` artists as well as `headliner`.

### Added — CMS copy editor · SVG logo everywhere · Decade year filter · Poster layout

- **CMS copy editor** (`/app/admin/copy`) — admin-only UI for editing all website text in one place. Text is stored in a new `site_copy` Postgres table (migration `0008_site_copy.sql`) with key, value, description, and section columns. Every key ships with a seed default so the site works immediately after migration. Edit any row inline; save invalidates the React Query cache so changes appear on the landing page without a full reload. Accessible via "→ Copy editor" in the admin section of the app home.
- **API: site copy routes** — `GET /public/copy` (no auth) returns `{ copy: Record<string, string> }` consumed by the `useCopy` / `useCopyValue` React hooks. `GET /admin/copy` and `PATCH /admin/copy/:key` are admin-gated and used by the CMS editor.
- **`useCopy` / `useCopyValue` hooks** (`apps/web/src/lib/useCopyValue.ts`) — share a single React Query cache entry (`["public/copy"]`), so the whole app makes one copy-fetch per page load. Landing page now reads all its copy from this hook with hardcoded fallbacks.
- **SVG logo everywhere** — `svg` prop added to every remaining `<Wordmark>` usage across `LoginPage`, `SignupPage`, `VerifyEmailPage`, `ImportsPage`, and `LandingPage` hero. The CSS text wordmark is now completely replaced by the SVG ear-glyph + ransom-note tiles logo on all pages.
- **Landing page — years grouped by decade** — the year filter now shows decade labels ("2020s", "2010s", …) with each decade's year pills inline. The flat horizontally-scrollable single row is gone; this scales cleanly to many years without horizontal overflow.
- **Public concert page — poster on left** — when a flyer is present, `/shows/:id` now uses a two-column layout with the flyer image sticky on the left and all concert details (lineup, venue, attendance, notes) on the right, matching the auth'd `ConcertDetailPage` layout. Pages without a flyer remain single-column.

### Changed — Brand colours · Landing page polish · Branding

- **Lighter base background** — `bg` token lifted from `#0B0B0C` to `#141416` so the app sits at a warm charcoal rather than a void. `surface`, `surface-2`, and `border` all nudged upward proportionally. `globals.css` body gradient and `::selection` updated to match. AG-Grid theme variables and Google Maps dark-style palette updated to stay consistent with the new scale.
- **Landing page redesign** — copy rewritten to be appropriately self-aware about hearing loss ("Your ears gave up. We kept notes."). Year filter now shows every year with data (was capped at 8). Status filters capitalized ("Attended", "Missed", etc.) with colour-coded active states; "Any status" renamed to "Show All". Pagination added at 40 shows per page with smart ellipsis range. Logo SVG rendered in nav bar. Loading/empty states given more personality.
- **Brand colours standardised** — all hardcoded hex values in `VenueMap.tsx` dark-style array and `ConcertGridPage.tsx` AG-Grid CSS variables replaced with values from the shared colour scale.

### Added — Public log · Full grid editing · Artist expand rows

- **Public landing page** — the home page (`/`) now shows the full concert log to unauthenticated visitors. Fetches from the new `GET /public/concerts` endpoint (no auth). Shows date, headliner + support acts, venue · city, status badge, and rating for every show. Filterable by year, status, and text search. Branded with the app's dark style and accent colours. Links to `/shows/:id` public concert detail pages.
- **Public concert detail page** (`/shows/:id`) — full read-only view of a single concert: full lineup with roles, venue with compact map, attendance (status, rating, ticket cost), personal notes, and flyer. Visible to unauthenticated visitors. Logged-in users get an "edit in my log" link that jumps directly to the auth'd detail page.
- **`GET /public/concerts`** and **`GET /public/concerts/:id`** — new unauthenticated API routes. Return concerts with artists, venue, and first attendee's attendance data (status, rating, personalNotes, ticket price). No session required.
- **Grid editor — all fields editable** — `date`, `venueName`, `venueCity`, and `concertType` are now editable in the grid alongside the existing attendance fields. Click any cell to edit in place. Venue + city grouped under a "Venue" column header group; ticket price + currency grouped under "Ticket".
- **Grid editor — artist expand rows** — each concert row shows a `▸ N` expand button (where N = artist count). Clicking it inserts full-width artist sub-rows immediately below the concert via `applyTransaction`. Supports expand/collapse per concert. A `postSortRows` hook ensures artist rows always follow their parent when sorting. Artist rows are styled distinctly and are not editable (use the concert detail page for lineup editing).
- **Batch PATCH extended** — `PATCH /concerts/batch` now accepts concert-level fields (`date`, `type`, `venueName`, `venueCity`) in addition to existing attendance fields. Venue upserts run inside the transaction per update item.

### Added — Photo-artist tagging · Google Maps · Drag-and-drop uploads

- **Photo-artist tagging** — tag artists in concert photos with an iPhone-style multi-select UX.
  - New `photo_artists` junction table (migration `0007_photo_artists.sql`) with a composite PK and indexed FK columns.
  - `PUT /photos/:id/artists` — replaces all artist tags on a photo atomically; validates artistIds against the DB; attendee-or-admin gate.
  - `GET /photos/:id/artists` — returns artists currently tagged in a photo.
  - `GET /artists/:slug/photos` — returns all photos tagged with this artist that belong to concerts the current user attended, with concert + venue context; ordered newest concert first.
  - **Concert detail — "⊕ Tag artists" mode** — button appears when there are both photos and lineup artists. Entering tagging mode loads all existing tags for the gallery's photos. An artist selector (concert lineup) sits above the grid; tap photos to toggle checkmark overlays; "Tag N photos" assigns that artist and clears the selection so you can do another pass. Existing tags shown as initials badges at the bottom of each thumbnail; click a badge to remove that artist's tag. "Done tagging" exits the mode.
  - **Artist detail — Photos section** — new section below the concerts list shows all photos tagged with this artist, grouped by concert (date + venue), in a 4-column grid. Clicking a photo opens a lightbox with a concert context link.
- **Google Maps** — venue locations are now shown on an embedded map with a custom dark style and a branded pink/lime pin.
  - New `VenueMap` component (`apps/web/src/components/VenueMap.tsx`) using `@vis.gl/react-google-maps`. Dark base tiles, muted road colours, deep-navy water; venue pin is accent-pink `#FF3D6E` with an accent-lime `#A8FF3E` ring.
  - **VenuePage** — full 320 px tall map shown under the "Also known as" section when `lat`/`lng` are set. OSM link in the header row kept for quick external navigation.
  - **ConcertDetailPage** — compact 160 px tall map shown below the venue name in the right-column header when the venue has coordinates.
  - When `VITE_GOOGLE_MAPS_API_KEY` is not set, both locations render a styled OSM fallback link instead (no blank box).
  - `GET /concerts/:id` now includes `lat` and `lng` on the venue object. `ConcertVenue` TypeScript interface updated accordingly.
- **Drag-and-drop photo uploads** — drag image/video files directly onto the concert photo gallery or the flyer panel to upload without clicking the file picker.
  - The entire `PhotoGallery` section is a drop zone; a lime-bordered overlay appears on hover with an upload-arrow icon. Dropped files go through the same sequential `for…of` pipeline and SHA-256 dedup as click uploads.
  - `FlyerSection` is also a drop zone; overlay shows "Drop flyer" on hover.
  - Drag-counter pattern (`dragCounterRef`) handles nested child `dragenter`/`dragleave` events cleanly so the overlay doesn't flicker.

### Added — Artist editing · Role simplification

- **Artist info editor** — `ArtistPage` now has an inline edit form (toggle with an "Edit" button). Editable fields: name, genre, bio, MusicBrainz ID, and image. Saving regenerates the URL slug if the name changes and redirects automatically. Image previewed in a square tile; clicking the tile or the "Upload image" button opens a file picker. Cancel restores the previous values.
- **`PATCH /artists/:slug`** — new API endpoint. Validates fields via Zod, regenerates the slug on name change (appends a short ID suffix to avoid collisions), returns `{ ok, slug }`.
- **`POST /artists/:slug/image`** — new API endpoint. Uploads a JPEG/PNG/WebP artist photo to MinIO at `artists/{id}/image{ext}`; updates `artists.image_key`. Response includes `imageUrl`.
- **Artist detail response includes `imageUrl`** — `GET /artists/:slug` now returns a resolved `imageUrl` alongside `imageKey`, removing the need for the frontend to compute the MinIO URL.
- **Role simplification** — lineup roles reduced from five to three: `headliner`, `co_headliner`, `support`. `opener` and `festival_set` removed from all dropdowns (Add show and Concert detail lineup editor). Existing DB rows with those values migrated to `support` via migration `0005_simplify_roles.sql`. The Postgres `concert_artist_role` enum was recreated without the two removed values. Import script updated to use the simplified roles.
- **Concert cards: co-headliner display** — co-headliners now shown as "Artist A & Artist B" on the card title line. Supporting acts listed below (up to 3) without any prefix.
- **URL-synced concert list state** — page, sort, status filter, and search query are now stored in the URL (`?page=&sort=&status=&q=`). Browser back/forward restores the exact page and filters you left. Page changes push new history entries (back goes to previous page); filter/sort/search changes replace the current entry so they don't pollute history. Default sort is "Newest first"; "Oldest first" is a second named tab alongside it.
- **Venue editing** — `VenuePage` now has an inline edit form (toggle with "Edit"). Editable fields: name, city, state/province, country, lat, lng, capacity. Slug regenerates if the name changes; page redirects automatically. New `PATCH /venues/:slug` endpoint.
- **Venue aliases** — venues can now have multiple historical names (e.g. Air Canada Centre → Scotiabank Arena). New `venue_aliases` table (migration `0006_venue_aliases.sql`). VenuePage shows an "Also known as" panel — add aliases with optional date ranges and notes, remove them individually. Navigating to an alias slug at the API level redirects to the canonical venue. New endpoints: `POST /venues/:slug/aliases`, `DELETE /venues/:slug/aliases/:aliasId`.
- **Grid editor filter bar** — ConcertGridPage now has a status tab strip and a quick-search input above the AG-Grid table. Both are URL-synced (`?status=&q=`) so navigating away and back preserves the active filter.
- **URL paste parser** — paste a Ticketmaster, Eventbrite, or AXS URL into the Add show modal to pre-fill date, venue, and artist lineup. Server fetches the page and tries JSON-LD structured data first; falls back to Open Graph meta tags; falls back further to Claude API extraction if `ANTHROPIC_API_KEY` is set. New endpoint `POST /concerts/parse-url`. `ANTHROPIC_API_KEY` env var added (optional).

### Fixed

- **Venue and festival links on concert detail** — venue name and festival badge now link to the correct slug-based routes (`/app/venues/:slug` and `/app/festivals/:slug`) instead of the raw UUID. `GET /concerts` (list), `GET /concerts/followup`, and `GET /concerts/:id` all now return `slug` on the `venue` and `eventSeries` objects. `ConcertVenue` and `ConcertSeries` TypeScript interfaces updated to include `slug: string`.

### Added — Phase 9: Rebrand · Mobile nav

- **Lime green accent** — primary accent color changed from acid yellow (`#E4FF3A`) to lime green (`#A8FF3E`) throughout. All `accent-yellow` / `accent-yellow-hover` tokens renamed to `accent-lime` / `accent-lime-hover`. Tailwind built-in `yellow-*` utility classes on status badges updated to `lime-*` equivalents. AG-Grid dirty-row highlight hex updated. CSS `::selection` and body gradient updated.
- **Extended accent palette** — two new complementary accent tokens: `accent-cyan` (`#3DFFE8`) and `accent-orange` (`#FF8C3A`) available as Tailwind colors for future use.
- **Newspaper cut-and-paste favicon** — `public/favicon.svg` redesigned as a bold B&W bleeding-ear icon: a cream-paper scrap (slightly rotated) with a graphic ear silhouette, inner-ear cutout, and a crimson blood drip from the lobe. Replaces the abstract soundwave lines.
- **Newspaper cut-and-paste logo** — `public/logo.svg` wordmark with each letter as an individual cut-out tile at a slight random angle. Alternating paper tones (black, cream, off-white), with the N and second G tiles in lime and the U tile in pink. "a Go Go" row uses mixed Impact + Georgia serif tiles. Referenced via `<Wordmark svg />` prop.
- **`Wordmark` component** — new optional `svg` prop: `<Wordmark svg />` renders the `logo.svg` file at the size-mapped height; default (no prop) keeps the CSS-text version with updated lime/pink colors.
- **Mobile navigation** — `AppShell` now renders a full-screen slide-in menu on mobile (`sm:hidden`). Hamburger button in the header (inline SVG, no dependency); tapping opens an overlay with: large-tap nav links in condensed uppercase, follow-up badge, username, and sign-out. Overlay closes on nav link click, route change, or Escape key. Body scroll locked while open. Follow-up dot badge also shown on the hamburger button when there are pending shows. Desktop header layout unchanged.
- **Tighter mobile padding** — `main` content area uses `px-4 py-6` on mobile, `sm:px-6 sm:py-8` on desktop (was always `px-6 py-8`).

### Fixed

- **Venue and festival links on concert detail** — venue name and festival badge now link to the correct slug-based routes (`/app/venues/:slug` and `/app/festivals/:slug`) instead of the raw UUID. `GET /concerts` (list), `GET /concerts/followup`, and `GET /concerts/:id` all now return `slug` on the `venue` and `eventSeries` objects. `ConcertVenue` and `ConcertSeries` TypeScript interfaces updated to include `slug: string`.

### Added — Phase 8: Lineup new-artist entry · Venue autocomplete · Type-driven event/festival name

- **Lineup editor: add by name (no search required)** — "Add to lineup" button is now enabled whenever the search field has any text, not only when a dropdown result is selected. Typed names that don't match any existing artist are sent as `artistName` and the server upserts a new artist record via `onConflictDoUpdate`. The button also responds to Enter. A hint message appears below the field when no match was found: _"No existing artist found — will create '…' on save."_
- **`PUT /concerts/:id/artists` accepts `artistId` or `artistName`** — schema now accepts either field per entry (one is required). The handler validates explicit IDs, upserts name-only entries via `INSERT … ON CONFLICT DO UPDATE`, builds a `resolvedIds` map, then performs the atomic delete+insert. `headlinerHint` sync uses the resolved ID.
- **`LocalArtist` uses a stable `uid` key** — added `uid: crypto.randomUUID()` to each local artist entry so lineup handlers (changeRole, moveUp, moveDown, remove) don't depend on `artistId` being non-null.
- **Venue autocomplete** — the venue name field in both **Add show** and the **Concert info editor** now shows a debounced dropdown (280 ms, up to 6 results) from `GET /venues?q=`. Selecting a result fills name, city, and state/province all at once.
- **State/province label** — all "State / region" labels and placeholders updated to "State/province".
- **Type-driven event / festival name** — Concert type shows an optional **Event name** field (e.g. "The Eras Tour"). Festival type shows a required **Festival name** field and a year picker; switching back to Concert clears the year. Validation enforces festival name when `type === "festival_day"`. The `PATCH /concerts/:id` payload omits `eventSeriesYear` for concert-type saves.

### Added — Phase 7: Flyer dedup + Add show form

- **Flyer duplicate detection** — `POST /concerts/:id/flyer` now computes SHA-256 of the uploaded buffer and returns `409 Conflict` if it matches the stored `flyer_hash`. Client-side: `FlyerSection` hashes the file via `SubtleCrypto` before the request and short-circuits with an inline error if it matches `concert.flyerHash`. `DELETE /concerts/:id/flyer` clears both `flyer_key` and `flyer_hash`. Migration `0004_flyer_hash.sql` adds `flyer_hash text` to `concerts`.
- **Add show modal** — **+ Add show** button in the concert list toolbar opens a modal form with: date picker, concert/festival toggle, venue name + city, dynamic artist list with debounced autocomplete search (search existing or type a new name) + role per artist, status picker, and optional ticket price + notes (behind a toggle). On submit calls `POST /concerts`, invalidates queries, and navigates directly to the new concert detail page.

### Added — Phase 6: Photo management

- **Delete photos** — hover over any gallery thumbnail to reveal a ✕ icon. First click arms the confirmation overlay (Yes / No); second click calls `DELETE /photos/:id`, removes the photo from MinIO and the DB, and re-fetches the gallery. Works in both normal and reorder mode.
- **Reorder photos** — **⇄ Reorder** button appears when a concert has more than one photo. In reorder mode each thumbnail shows ← (move earlier) and → (move later) arrows with a position counter. Changes are local until **Save order** is clicked, which calls `PUT /concerts/:id/photos/order`. Sends the final ordered array of IDs; server updates `set_order` in a transaction. Gallery always displays in `set_order ASC NULLS LAST, created_at ASC` order.
- **Duplicate detection** — before each upload the browser hashes the file with `SubtleCrypto.digest("SHA-256")`; if the hash matches any `contentHash` in the current gallery the upload is blocked with an inline error message. The server also computes the hash on its side (Node `crypto.createHash`) and returns `409 Conflict` if the same file has already been uploaded to the concert, preventing race conditions. Intra-batch duplicates (multiple files selected at once) are also caught client-side.
- **Migration `0003_photo_management.sql`** — `ALTER TABLE photos ADD COLUMN set_order integer`; `ALTER TABLE photos ADD COLUMN content_hash text`; partial index `photos_concert_hash_idx ON photos (concert_id, content_hash) WHERE content_hash IS NOT NULL`.

### Added — Phase 5: Lineup editing

- **`PUT /concerts/:id/artists`** — atomically replaces a concert's entire lineup in one transaction (delete all existing rows, insert new set). Any attendee of the concert may edit the shared lineup. Updates `headlinerHint` on the concerts row for fast list queries. Validates all `artistId` values exist before writing.
- **`putConcertArtists` API client method** — wraps the new endpoint, accepts role + optional setOrder per entry.
- **Lineup editor on concert detail** — the read-only lineup list now has an **Edit** button that switches to edit mode:
  - **Role dropdown** per artist (headliner / co-headliner / support / opener / festival set). Changing the role instantly re-sorts the artist into the correct tier.
  - **↑ / ↓** buttons to reorder within the same role tier.
  - **× remove** button per row.
  - **Add artist** section: debounced search box (300 ms) queries `GET /artists?q=` and shows a dropdown; clicking a result adds the artist with the selected role. Artists already in the lineup are excluded from results.
  - **Save changes** / **Cancel** toolbar at the top of the card. On save, `setOrder` is recomputed as 0-indexed position within each role tier and sent to `PUT /concerts/:id/artists`. Invalidates the concert and list queries on success.

### Added — Phase 4: AG-Grid batch editor

- **Concert grid editor** (`/app/concerts/grid`) — full AG-Grid Community v35 spreadsheet view of the entire concert log. Loads up to 1 000 rows in one request; virtual scrolling handles large collections.
- **Batch PATCH endpoint** (`PATCH /concerts/batch`) — accepts up to 200 attendance updates in a single DB transaction; only changed fields are sent; silently skips unknown IDs.
- **Inline editing** — status (dropdown), rating 1-10 (number editor), personal notes (large-text popup), ticket price in cents, currency code all editable directly in the grid.
- **Dirty-row tracking** — each row stores `_orig*` shadow values; `isDirty()` compares on every `onCellValueChanged`. Dirty rows highlighted with a semi-transparent accent-yellow background and a 2 px left border.
- **Save / Revert toolbar** — "Save N" button (disabled while pending) batch-PATCHes only dirty rows; "Revert" resets the grid back to server state without a network call. Unsaved-change count shown in real time.
- **Undo/redo** — 50-step cell-level undo/redo via AG-Grid's `undoRedoCellEditing`.
- **Dark theme** — AG-Grid CSS custom properties wired to app design tokens (`--ag-background-color: #0e0e0e`, `--ag-font-family: JetBrains Mono`, accent-yellow focus ring, etc.).
- **"⊞ Grid" toggle button** — added to the `ConcertsPage` toolbar; navigates to `/app/concerts/grid`. Grid page has a "← Card view" back-link.

### Added — Phase 3.1: Cards, flyers, venue photos

- **Concert card grid** — `ConcertsPage` replaced the row list with a `2/3/4`-column card grid. Each card shows the flyer image (or a monogram placeholder), headliner name, date, venue, supporting acts, and the inline status chip menu.
- **Concert flyer** — dedicated `flyer_key` column on `concerts`. `POST /concerts/:id/flyer` uploads to MinIO and sets the key; `DELETE /concerts/:id/flyer` removes it. Concert detail page shows the flyer in a sticky right-column panel with "Set flyer / Replace flyer / Remove" controls. Generic SVG placeholder shown when no flyer is set.
- **Lineup order on concert detail** — artists sorted headliner → co-headliner → support → opener → festival_set, then by `set_order` within each role. Headliner marked with ★. `set_order` number shown inline.
- **Venue card grid** — `VenuesPage` is now a card grid matching the concert/artist pattern, with venue photo and city.
- **Venue cover photo** — `image_key` column on `venues`. `POST /venues/:slug/photo` uploads to MinIO. Shown full-width at the top of the venue detail page with inline "Add / Change photo" overlay button.
- **Venue lat/lng map link** — venue detail page now shows an OpenStreetMap link when `lat`/`lng` are set.
- **Venue "Unknown" artist fix** — `GET /venues/:slug` now joins `concert_artists` to resolve the headliner's name; the venue history cards show the real artist name instead of `headlinerHint ?? "Unknown"`.
- **Artist card grid** — `ArtistsPage` uses the same card grid pattern; shows artist image (or monogram placeholder), name, genre, and show count.
- **`MINIO_PUBLIC_URL` env var** — added to `env.ts` (optional, defaults to internal endpoint), `docker-compose.yml` API env, `.env`, and `.env.example`. Presigned photo URLs and direct media URLs now use this value so browsers can actually fetch them (was broken before because the internal `minio:9000` hostname was baked into URLs).
- **Photo gallery polling** — gallery refetches every 3 s while any photo has `processing: true`, so the thumbnail appears automatically once the worker finishes.
- **Migration `0002_brown_pretty_boy.sql`** — `ALTER TABLE concerts ADD COLUMN flyer_key text`; `ALTER TABLE venues ADD COLUMN image_key text`.

### Fixed

- **Broken images after photo upload** — presigned URL hostname was `minio:9000` (Docker-internal); rewritten to `MINIO_PUBLIC_URL` before sending to the client.
- **API crash on startup** — `api_node_modules` and `worker_node_modules` Docker named volumes were stale (predated `@aws-sdk/s3-request-presigner` and `sharp` being added). Fixed by dropping and recreating the volumes after rebuilding the images. Documented as a known footgun.
- **Worker not processing media** — same stale volume issue as above; worker now starts cleanly and processes queued jobs on boot.

### Added — Phase 3: Detail pages + photo pipeline

- **Concert detail page** (`/app/concerts/:id`) — headliner title, full lineup with roles, attendance editor (status dropdown, rating, personal notes, ticket price), photo gallery with lightbox. Concert title in the list view now links to the detail page.
- **Artist pages** — searchable index at `/app/artists`; detail at `/app/artists/:slug` with stats (total/attended/upcoming, first/last seen) and full concert history.
- **Venue pages** — searchable index at `/app/venues`; detail at `/app/venues/:slug` with visit stats and chronological concert history.
- **Festival pages** — index at `/app/festivals`; detail at `/app/festivals/:slug` showing days attended, artist count, and per-day artist lineups.
- **AppShell nav** — Artists / Venues / Festivals links now active (previously "coming soon" stubs).
- **Photo upload API** (`POST /concerts/:id/photos`) — multipart, max 30 MB, JPEG/PNG/WebP/HEIC/GIF/MP4/MOV. Streams directly to MinIO, inserts `photos` row, enqueues `media-process` job.
- **Photo list API** (`GET /concerts/:id/photos`) — returns photos with presigned 1-hour MinIO URLs for each variant (thumb/medium/large) or the original if still processing.
- **Photo delete** (`DELETE /photos/:id`) — removes all MinIO objects and the DB row; uploader or admin only.
- **Media processing worker job** (`media-process` queue) — Sharp WebP variants at 200/800/1600px with EXIF/GPS strip; ffmpeg 1080p MP4 transcode + poster-frame WebP for videos; temp-dir based, cleans up after itself. Updates `photos.variants` on completion.
- **Worker Dockerfile** — added `apk add ffmpeg` to `base` and `prod` stages; Sharp 0.34 ships pre-built musl binaries for Alpine, no extra system libs needed.
- **`QUEUE_MEDIA_PROCESS`** constant + `MediaProcessJobData` / `MediaProcessJobResult` types added to `@tagg/shared`.
- **`mediaProcessQueue`** added to `apps/api/src/lib/queues.ts` (3 attempts, exponential back-off).
- **API routes registered** — `/photos`, `/artists`, `/venues`, `/series` all wired up in `apps/api/src/index.ts`.
- **Web API client additions** — `listPhotos`, `uploadPhoto`, `deletePhoto`, `listArtists`, `getArtist`, `listVenues`, `getVenue`, `listSeries`, `getSeries` + full TypeScript interfaces for all response shapes.
- **Reseed workflow documented** in README — `TRUNCATE` command + `import-csv` re-run.

### Added — Phase 2: Concert API + log view

- **Concert routes** (`GET/POST/PATCH/DELETE /concerts`, `GET /concerts/stats`, `GET /concerts/:id`) — paginated, filterable by status/year/search; two-query pattern (paginated concerts + single artist batch) avoids N+1.
- **CSV export** `GET /users/me/export.csv` — streams a faithful reproduction of the original 10-column `Concerts - Shows.csv` format, including "Weekday,  Month DD, YYYY" date style and RFC 4180 quoting.
- **Drizzle relations** — added all `relations()` declarations to `schema.ts` to enable the relational query API (`db.query.*.findMany({ with: { … } })`).
- **CLI import script** (`pnpm --filter @tagg/api import-csv -- --username <user>`) — direct-to-DB CSV import that reads from disk (no MinIO/BullMQ required). Idempotent; assigns roles (opener/support/headliner for concerts, festival_set for festivals); past dates → `attended`, future → `attending`.
- **Concert log page** (`/app/concerts`) — filterable by status, searchable by artist/venue, sortable, paginated (25/page). Inline status dropdown per row. Stat tiles clickable to filter. CSV export button.
- **AppShell** — live show counts from `/concerts/stats`; nav bar with links (artists/venues/festivals marked "soon"); dashboard quick-action links; version stamp.
- **`api.ts` additions** — `listConcerts`, `concertStats`, `getConcert`, `patchConcert`, `deleteConcert`, `exportCsv` client methods; `ConcertListItem`, `ConcertDetail`, `ConcertListResponse`, `ConcertStatsResponse`, `ConcertAttendance`, `ConcertVenue`, `ConcertSeries`, `ConcertArtist` TypeScript interfaces.

### Added — Email verification

- Nodemailer SMTP transport (`apps/api/src/lib/mailer.ts`); sends via `SMTP_HOST` / `SMTP_PORT` / `SMTP_FROM` env vars. Mailpit catches everything in dev.
- `createVerificationToken(userId, email, tx?)` and `sendVerificationEmail(user, rawToken)` helpers in `apps/api/src/auth/email.ts`. Token row stores `sha256(token)`; raw token only appears in the URL we send.
- Signup transaction now creates a verification token atomically with the user-insert + invite-mark-used; `sendVerificationEmail` is fired-and-logged after commit so SMTP issues never break signup.
- `POST /auth/verify-email` — single-use, rate-limited; sets `users.email_verified_at` and deletes the token row in a transaction.
- `/verify-email` page in web (`VerifyEmailPage.tsx`) reads `?token=…`, calls the verify endpoint, refreshes `/auth/me`, shows success or error with a path back to the app.
- README's Mailpit section updated to call out the verification flow.

### Added — Phase 2: CSV import

- CSV importer for the 10-column `Concerts - Shows.csv` format. Pure parser at `@tagg/shared/csv` (regex-based date parser, "City, ST" splitter, "Warped Tour 2011" → series + year extractor). Tolerates the source file's optional weekday prefix and double-space quirks.
- Group-by-`(date, venue)` so the 468 artist-rows collapse into 170 concerts; per-artist appearance notes preserved on `concert_artists.appearance_notes`.
- `slugify()` helper in `@tagg/shared`; shared BullMQ queue payload types (`CsvImportJobData`, `CsvImportJobResult`).
- Drizzle migration `0001_classy_albert_cleary.sql`: new `import_status` enum and `imports` table (status, totals, processed, errors_sample, summary, timestamps).
- BullMQ worker (`apps/worker`) consuming the `csv-import` queue. Downloads the file from MinIO, parses, upserts venues / artists / event_series by slug, find-or-creates concerts by `(date, venue_id)`, inserts `concert_artists` and `concert_attendees` rows with `ON CONFLICT DO NOTHING`. Past shows → `attended`, future shows → `attending`. Idempotent on re-run.
- `worker` docker-compose service with its own Dockerfile and `worker_node_modules` volume.
- Admin import API: `POST /admin/imports` (multipart, 5 MB cap, MinIO upload, enqueue), `GET /admin/imports`, `GET /admin/imports/:id`. All gated by `requireUser` + `requireAdmin`.
- `@fastify/multipart`, `bullmq`, `ioredis`, `@aws-sdk/client-s3` added to the API.
- `RequireAdmin` route guard and `/app/admin/imports` page (file picker, progress bar polling every 1 s, summary counters, expandable warnings table). Admin card on the dashboard for quick access.
- "Dev logins" section in README covering credentials for web, MinIO, Mailpit, Postgres, Redis, API.

### Added — Foundation

- Initial monorepo scaffold: pnpm workspace with `apps/api`, `apps/web`, `apps/worker`, `packages/shared`.
- `docker-compose.yml` defining Postgres 16, Redis 7, MinIO + bucket init, Mailpit, API, and Web services with health checks and named volumes.
- `.env.example` with every variable documented; Zod-validated env loader in the API refuses to boot on missing/invalid values.
- Full database schema (Drizzle) covering users, sessions, invites, email-verification tokens, password-reset tokens, auth events, artists, venues, event_series, concerts, concert_artists, concert_attendees, photos, tags, concert_tags, setlists, setlist_songs.
- Secure auth implementation:
  - `argon2id` password hashing via `@node-rs/argon2` (OWASP 2024 params).
  - Server-side sessions in Postgres; only the SHA-256 of the token is stored. `HttpOnly`, `SameSite=Lax`, `Secure` (in prod) cookies. Half-life renewal.
  - Pwned Passwords k-anonymity check at signup (fails open on network error).
  - `/auth/signup`, `/auth/login`, `/auth/logout`, `/auth/me` endpoints.
  - Rate limits on signup/login (10 per 10 min per IP).
  - Constant-time login that runs a dummy hash on missing users to avoid timing leaks.
  - `auth_events` table records logins, failures, signups for audit.
  - `@fastify/helmet`, `@fastify/cors`, `@fastify/rate-limit` configured.
- Invite system: hashed-in-DB single-use codes with optional expiry, per-user quota (`INVITES_PER_USER`, default 3), endpoints to list/create/revoke/check, signup pre-flight check that confirms an invite is valid before showing the form.
- `pnpm bootstrap-invite` CLI that creates the first invite URL — refuses to run if any users already exist.
- Web frontend (Vite + React + Tailwind):
  - Brand wordmark component ("TINNITUS" in Antonio + "a Go Go" in Caveat Brush, acid yellow + marquee pink).
  - Dark theme by default; custom Tailwind tokens for `bg`, `surface`, `border`, `text`, `accent.yellow`, `accent.pink`.
  - Landing page (`/`) with branded hero, feature trio, invite-only callout.
  - Login page (`/login`) with shared Zod schema validation.
  - Signup page (`/signup?invite=…`) with live invite-validity check and inline password strength.
  - Auth-guarded `/app` placeholder showing "the damage" tiles for future stats.
  - React Router v6, TanStack Query, typed API client with cookie credentials.
  - Custom 404 with "Wrong venue, pal." microcopy.
- Worker scaffold (`apps/worker`) — placeholder until phase 3 brings BullMQ + Sharp + ffmpeg online.
- Shared package (`@tagg/shared`) — Zod schemas for signup/login/user, used by both API and web to keep validation rules in lockstep.
- Root README with quick start, stack table, structure, env variables, common commands, auth/security overview, migration workflow, deploy notes, and roadmap.
- This changelog.

### Changed

- `@tagg/shared` now exports the CSV parser as a `./csv` subpath rather than from the main entry. Pulling csv-parse into web's Vite import graph broke `vite:import-analysis` because Vite can't optimize transitive workspace deps the same way Node resolves them.
- `apps/worker/tsconfig.json` includes `../api/src/db/schema.ts` and drops `rootDir` so the worker can import the Drizzle schema by relative path. (To be replaced when schema moves to its own `packages/db`.)
- `docker-compose.yml` pinned with `name: tinnitus-a-go-go` so compose commands resolve to the same project regardless of which directory you run from.
- Web service env `VITE_API_URL` now points at `http://api:3000` (docker network DNS) instead of `http://localhost:3000`. The vite dev server proxies API calls server-side, where `localhost` resolves to the web container itself.
- Semantics of `imports.total_rows` changed: now tracks units of work (grouped shows) rather than raw CSV line count. Raw count is preserved at `summary.csvRowCount`. Keeps the progress bar honest (100 % at completion).

### Fixed

- After adding deps to a workspace package, Vite's dep cache at `apps/web/node_modules/.vite/deps` can hold a stale graph. Documented as a footgun; clear the cache and restart the web container when touching shared-package exports.
- Stale Docker bind mounts: containers started from an older host path keep reading from that path even after the directory is moved. Resolved by `docker compose down` + `docker compose up -d` from the live directory.
