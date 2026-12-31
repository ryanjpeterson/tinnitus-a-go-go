/**
 * How the seven types look in the admin: which fields, in what order, with what names.
 * Applied once, so anything rearranged in the admin afterwards stays. A later VERSION
 * only adds (ADDED) or takes off (REMOVED) fields on forms that are already there, or
 * lays a form out afresh (RESET).
 */
const VERSION = 3;
const ADDED = { 2: { "api::show.show": ["setlistfm"] } };
// Shown, but can't be typed in.
const LOCKED = { "api::show.show": ["setlistfm"], "api::venue.venue": ["formerNames"] };
// Off the form; what was stored in them stays.
const REMOVED = { 3: { "api::show.show": ["dateIsApproximate", "eventNotes", "sourceUrl"] } };
const RESET = { 3: ["api::venue.venue", "api::city.city", "api::region.region"] };

// [field, width out of 12, label, hint]
const FORMS = {
  "api::show.show": {
    settings: { mainField: "slug", defaultSortBy: "date", defaultSortOrder: "DESC", pageSize: 50 },
    list: ["flyer", "headlinerHint", "date", "venue", "myStatus"],
    edit: [
      [["date", 6, "Date"], ["myStatus", 6, "Your status", "Blank: attended for a past date, interested for a future one."]],
      [["artists", 12, "Artists", "In billing order: the first one headlines. Type a name to find an artist, or create a new one from the same list."]],
      [["venue", 6, "Venue"], ["eventSeries", 6, "Festival", "Only for a festival day."]],
      [["flyer", 6, "Flyer"], ["gallery", 6, "Photos and videos", "Add as many as you like. To delete one, open it under Photo."]],
      [["ticketPrice", 6, "Ticket price"], ["ticketCurrency", 6, "Currency", "CAD, USD…"]],
      [["personalNotes", 12, "Your notes"]],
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
    list: ["image", "name", "place", "capacity", "shows"],
    edit: [
      [["name", 6, "Name"], ["place", 6, "City", "Brings its province and country. Not in the list? Create it from here."]],
      [["address", 6, "Address", "Street and number."], ["capacity", 6, "Capacity"]],
      [["lat", 6, "Latitude", "For the map."], ["lng", 6, "Longitude"]],
      [["image", 6, "Photo"], ["history", 6, "History"]],
      [["formerNames", 12, "Other names", "Read only. Add or remove them on the venue's page in the app, under Also known as."]],
    ],
  },
  "api::city.city": {
    settings: { mainField: "label", defaultSortBy: "name", defaultSortOrder: "ASC", pageSize: 50 },
    list: ["name", "region", "country", "venues"],
    edit: [[["name", 6, "Name"], ["region", 6, "Province or state", "Not in the list? Create it from here."]], [["country", 6, "Country", "Filled in from the province or state."]]],
  },
  "api::region.region": {
    settings: { mainField: "label", defaultSortBy: "name", defaultSortOrder: "ASC", pageSize: 50 },
    list: ["name", "code", "country", "cities"],
    edit: [[["name", 6, "Name", "Ontario"], ["code", 2, "Short form", "ON"], ["country", 4, "Country"]]],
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
    const removed = Object.entries(REMOVED).filter(([v]) => Number(v) > have).flatMap(([, forms]) => forms[uid] ?? []);
    const afresh = have === 0 || Object.entries(RESET).some(([v, uids]) => Number(v) > have && uids.includes(uid));
    if (!afresh && added.length + removed.length === 0) continue;
    const type = types.findContentType(uid);
    const { uid: _uid, ...config } = await types.findConfiguration(type);
    const metadatas = structuredClone(config.metadatas);
    const rows = afresh ? form.edit : form.edit.map((row) => row.filter(([name]) => added.includes(name))).filter((row) => row.length > 0);
    for (const [name, , label, description = ""] of rows.flat()) {
      Object.assign(metadatas[name].edit, { label, description, editable: !LOCKED[uid]?.includes(name) });
      metadatas[name].list.label = label;
    }
    const edit = rows.map((row) => row.map(([name, size]) => ({ name, size })));
    if (afresh) {
      for (const [name, label] of Object.entries(form.names ?? {})) metadatas[name].list.label = label;
      await types.updateConfiguration(type, { settings: { ...config.settings, ...form.settings }, metadatas, layouts: { list: form.list, edit } });
    } else {
      // Strapi may have put the new field somewhere itself.
      const kept = config.layouts.edit.map((row) => row.filter((f) => !added.includes(f.name) && !removed.includes(f.name))).filter((row) => row.length > 0);
      await types.updateConfiguration(type, { settings: config.settings, metadatas, layouts: { ...config.layouts, edit: [...kept, ...edit] } });
    }
  }
  await store.set({ key: "version", value: VERSION });
}

module.exports = { arrangeForms };
