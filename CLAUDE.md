# jimbo-ui

This app uses jimbo-ui, and jimbo-ui is binding (rules J1–J6): use only its shadcn components and tokens, never restyle them, never add shadcn components or another UI library here. Anything jimbo-ui lacks is a PR to ryanjpeterson/jimbo-ui; until it's released, a temporary version lives in src/components/jimbo-pending/, listed under components.pending in jimbo-ui.json. Before creating a new UI component, check registry/components.json in jimbo-ui (and `node scripts/inventory.mjs --json` there) for an existing one with the same purpose. All brand, theme and style options belong in the jimbo-ui config section (/jimbo-ui), admin-only if this app has auth. After adding or changing a UI component, update `components` in this app's jimbo-ui.json — it's the only record; don't write app details into jimbo-ui.

This repo's docs and roadmap live in the Obsidian vault, `/Volumes/jimbos-sloppydrive/obsidian/vaults/jimbo` (on the Mac mini's drive):
the note `Apps/tinnitus-a-go-go.md` (Features, User guide, Upkeep, Roadmap, Key decisions, Related) and the detail in `Reference/tinnitus-a-go-go/`.
When a change affects a feature, how something is used, how it's deployed, the roadmap or a key decision, update the note in the same
piece of work and set its `reviewed` date; put the full reasoning, architecture and integrations in the reference docs. Write the note
for the person using it, not as a changelog. If the drive isn't mounted, say the note still needs updating; never create the path.
`jimbo-explain.json` is left over from the retired jimbo-explain: don't update it, and don't recreate `docs/explain/`.
