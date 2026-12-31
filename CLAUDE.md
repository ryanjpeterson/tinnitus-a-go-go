# jimbo-ui

This app uses jimbo-ui, and jimbo-ui is binding (rules J1–J6): use only its shadcn components and tokens, never restyle them, never add shadcn components or another UI library here. Anything jimbo-ui lacks is a PR to ryanjpeterson/jimbo-ui; until it's released, a temporary version lives in src/components/jimbo-pending/, listed under components.pending in jimbo-ui.json. Before creating a new UI component, check registry/components.json in jimbo-ui (and `node scripts/inventory.mjs --json` there) for an existing one with the same purpose. All brand, theme and style options belong in the jimbo-ui config section (/jimbo-ui), admin-only if this app has auth. After adding or changing a UI component, update `components` in this app's jimbo-ui.json — it's the only record; don't write app details into jimbo-ui.

This repo's feature list and user guide are its note in the Obsidian vault: `/Volumes/jimbos-sloppydrive/obsidian/vaults/jimbo/Apps/tinnitus-a-go-go.md`
(on the Mac mini's drive). When a change adds, removes or changes a feature, how something is used, or how it's deployed, update that note
in the same piece of work and set its `reviewed` date. Keep its headings (Features, User guide, Upkeep, Related) and write it
for the person using it, not as a changelog. If the drive isn't mounted, say the note still needs updating; never create the path.
`docs/explain/` and `jimbo-explain.json` are the older docs, kept for reference: don't update them unless asked.
