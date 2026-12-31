import { House } from "@strapi/icons";

/** Leaves the panel for the app. The way back where there's no address bar, like the iOS app. */
function OpenApp() {
  window.location.assign("/");
  return null;
}

export default {
  config: { locales: [], tutorials: false, notifications: { releases: false } },
  bootstrap(app) {
    app.addMenuLink({
      to: "open-app",
      icon: House,
      intlLabel: { id: "tagg.open-app", defaultMessage: "Open the app" },
      Component: () => Promise.resolve({ default: OpenApp }),
      permissions: [],
      position: 0,
    });
  },
};
