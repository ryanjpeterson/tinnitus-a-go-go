const secret = require("../src/storage/secret");

module.exports = ({ env }) => ({
  host: env("HOST", "0.0.0.0"),
  port: env.int("PORT", 1337),
  // Relative on purpose: the app is opened at several addresses (macmini, the tailnet IP, HTTPS through Caddy).
  url: "",
  app: { keys: [secret("app-1"), secret("app-2")] },
  proxy: { koa: true },
});
