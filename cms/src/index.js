const { randomUUID } = require("node:crypto");
const { install } = require("./storage/install");
const { relationMiddleware } = require("./storage/relations");
const { arrangeForms } = require("./storage/layouts");

// Required when Strapi starts, not on load: `strapi build` has none of the environment it needs.
const app = () => require("../dist-app/index.cjs");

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

    // A picture replaced in the media library needs new small versions.
    strapi.db.lifecycles.subscribe({ models: ["plugin::upload.file"], afterUpdate: () => app().processNewPhotos() });

    await install((m) => strapi.log.info(`[storage] ${m}`));
    await arrangeForms(strapi);
    await app().start();
  },

  destroy: () => app().stop(),
};
