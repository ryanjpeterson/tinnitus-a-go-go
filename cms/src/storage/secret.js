const { createHmac } = require("node:crypto");

/** Strapi's secrets all come from SESSION_SECRET, so there is nothing extra to set in .env. */
module.exports = (name) => {
  const base = process.env.SESSION_SECRET;
  if (!base || base.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters.");
  return createHmac("sha256", base).update(`strapi:${name}`).digest("hex").slice(0, 32);
};
