module.exports = [
  "strapi::logger",
  "strapi::errors",
  {
    name: "strapi::security",
    // The app is also served over plain HTTP on the tailnet.
    config: { contentSecurityPolicy: { useDefaults: true, directives: { upgradeInsecureRequests: null } }, hsts: false },
  },
  { name: "strapi::cors", config: { origin: (process.env.CORS_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean) } },
  "strapi::poweredBy",
  "global::app-api",
  "strapi::query",
  // Concert videos go up to 500 MB; each route has its own limit below that.
  { name: "strapi::body", config: { formidable: { maxFileSize: 501 * 1024 * 1024 } } },
  "strapi::session",
  "strapi::favicon",
  "strapi::public",
  "global::app-session",
];
