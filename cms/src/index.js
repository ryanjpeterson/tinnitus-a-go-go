const { randomUUID } = require("node:crypto");
const { install } = require("./storage/install");
const { relationMiddleware } = require("./storage/relations");

// Required when Strapi starts, not on load: `strapi build` has none of the environment it needs.
const app = () => require("../dist-app/index.cjs");

/**
 * Strapi lists shows by slug, A to Z, ten at a time, so a new one can land on the last page.
 * Latest dates first instead, unless the list's settings were changed in the admin.
 */
async function listLatestShowsFirst(strapi) {
  const types = strapi.plugin("content-manager").service("content-types");
  const show = types.findContentType("api::show.show");
  const { uid, ...config } = await types.findConfiguration(show);
  const { defaultSortBy, defaultSortOrder, pageSize } = config.settings;
  if (defaultSortBy !== "slug" || defaultSortOrder !== "ASC" || pageSize !== 10) return;
  await types.updateConfiguration(show, {
    ...config,
    settings: { ...config.settings, defaultSortBy: "date", defaultSortOrder: "DESC", pageSize: 50 },
  });
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

module.exports = {
  async register({ strapi }) {
    await app().register(strapi);
    strapi.documents.use(relationMiddleware(strapi));
  },

  async bootstrap({ strapi }) {
    // The app's ids are uuids, so entries made in the admin get one too.
    const models = Object.keys(strapi.contentTypes).filter((uid) => uid.startsWith("api::"));
    const withUuid = (data) => {
      if (data && !UUID.test(data.documentId ?? "")) data.documentId = randomUUID();
    };
    strapi.db.lifecycles.subscribe({
      models,
      beforeCreate: (event) => withUuid(event.params.data),
      beforeCreateMany: (event) => [event.params.data].flat().forEach(withUuid),
    });

    await install((m) => strapi.log.info(`[storage] ${m}`));
    await listLatestShowsFirst(strapi);
    await app().start();
  },

  destroy: () => app().stop(),
};
