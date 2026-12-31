/**
 * How the five types look in the admin: which fields, in what order, with what names.
 * Applied once, so anything rearranged in the admin afterwards stays. A later VERSION
 * only adds its new fields (ADDED) to forms that are already there.
 */
const VERSION = 2;
const ADDED = { 2: { "api::show.show": ["setlistfm"] } };
// Shown, but can't be typed in.
const LOCKED = { "api::show.show": ["setlistfm"] };

// [field, width out of 12, label, hint]
const FORMS = {
  "api::show.show": {
    settings: { mainField: "slug", defaultSortBy: "date", defaultSortOrder: "DESC", pageSize: 50 },
    list: ["flyer", "headlinerHint", "date", "venue", "myStatus"],
    edit: [
      [["date", 4, "Date"], ["dateIsApproximate", 4, "Date is approximate"], ["myStatus", 4, "Your status", "Blank: attended for a past date, interested for a future one."]],
      [["artists", 12, "Artists", "In billing order: the first one headlines. Type a name to find an artist, or create a new one from the same list."]],
      [["venue", 6, "Venue"], ["eventSeries", 6, "Festival", "Only for a festival day."]],
      [["flyer", 6, "Flyer"], ["gallery", 6, "Photos and videos", "Add as many as you like. To delete one, open it under Photo."]],
      [["ticketPrice", 6, "Ticket price"], ["ticketCurrency", 6, "Currency", "CAD, USD…"]],
      [["personalNotes", 6, "Your notes"], ["eventNotes", 6, "About the show"]],
      [["sourceUrl", 12, "Link"]],
      [["setlistfm", 12, "Setlists from setlist.fm", "Read only. Setlists are linked on the show's page in the app, or found for you."]],
    ],
    names: { headlinerHint: "Headliner" },
  },
  "api::artist.artist": {
    settings: { mainField: "name", defaultSortBy: "name", defaultSortOrder: "ASC", pageSize: 50 },
    list: ["image", "name", "genre"],
    edit: [[["name", 6, "Name"], ["genre", 6, "Genre"]], [["image", 6, "Photo"], ["bio", 6, "Bio"]], [["mbid", 6, "MusicBrainz id", "Optional."]]],
  },
  "api::venue.venue": {
    settings: { mainField: "name", defaultSortBy: "name", defaultSortOrder: "ASC", pageSize: 50 },
    list: ["image", "name", "city", "region"],
    edit: [
      [["name", 6, "Name"], ["city", 6, "City"]], [["region", 6, "Province or state", "ON, QC, NY…"], ["country", 6, "Country"]],
      [["image", 6, "Photo"], ["capacity", 4, "Capacity"]], [["lat", 4, "Latitude", "For the map."], ["lng", 4, "Longitude"]],
    ],
  },
  "api::festival.festival": {
    settings: { mainField: "name", defaultSortBy: "startDate", defaultSortOrder: "DESC", pageSize: 50 },
    list: ["flyer", "name", "startDate", "endDate", "venue"],
    edit: [
      [["name", 8, "Name"], ["year", 4, "Year"]], [["venue", 6, "Venue"], ["flyer", 6, "Flyer"]],
      [["startDate", 4, "First day", "Filled in from its shows."], ["endDate", 4, "Last day"]],
      [["shows", 12, "Shows"]], [["eventNotes", 6, "Notes"], ["sourceUrl", 6, "Link"]],
    ],
  },
  "api::photo.photo": {
    settings: { mainField: "label", defaultSortBy: "createdAt", defaultSortOrder: "DESC", pageSize: 50 },
    list: ["image", "concert", "kind", "createdAt"],
    edit: [
      [["image", 6, "Picture or video"], ["kind", 6, "Kind", "Tickets also show on the ticket wall."]],
      [["concert", 6, "Show"], ["artists", 6, "Artists in it", "Type a name to find an artist, or create a new one."]],
    ],
    names: { createdAt: "Added" },
  },
};

async function arrangeForms(strapi) {
  const store = strapi.store({ type: "tagg", name: "forms" });
  const have = (await store.get({ key: "version" })) ?? 0;
  if (have === VERSION) return;
  const types = strapi.plugin("content-manager").service("content-types");
  for (const [uid, form] of Object.entries(FORMS)) {
    const added = Object.entries(ADDED).filter(([v]) => Number(v) > have).flatMap(([, forms]) => forms[uid] ?? []);
    if (have > 0 && added.length === 0) continue;
    const type = types.findContentType(uid);
    const { uid: _uid, ...config } = await types.findConfiguration(type);
    const metadatas = structuredClone(config.metadatas);
    const rows = have === 0 ? form.edit : form.edit.map((row) => row.filter(([name]) => added.includes(name))).filter((row) => row.length > 0);
    for (const [name, , label, description = ""] of rows.flat()) {
      Object.assign(metadatas[name].edit, { label, description, editable: !LOCKED[uid]?.includes(name) });
      metadatas[name].list.label = label;
    }
    const edit = rows.map((row) => row.map(([name, size]) => ({ name, size })));
    if (have === 0) {
      for (const [name, label] of Object.entries(form.names ?? {})) metadatas[name].list.label = label;
      await types.updateConfiguration(type, { settings: { ...config.settings, ...form.settings }, metadatas, layouts: { list: form.list, edit } });
    } else {
      // Strapi may have put the new field somewhere itself.
      const kept = config.layouts.edit.map((row) => row.filter((f) => !added.includes(f.name))).filter((row) => row.length > 0);
      await types.updateConfiguration(type, { settings: config.settings, metadatas, layouts: { ...config.layouts, edit: [...kept, ...edit] } });
    }
  }
  await store.set({ key: "version", value: VERSION });
}

module.exports = { arrangeForms };
