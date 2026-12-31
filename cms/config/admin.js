const secret = require("../src/storage/secret");

module.exports = () => ({
  url: "/admin",
  auth: { secret: secret("admin-jwt") },
  apiToken: { salt: secret("api-token") },
  transfer: { token: { salt: secret("transfer-token") } },
  secrets: { encryptionKey: secret("encryption") },
  flags: { nps: false, promoteEE: false },
});
