// Runs before `strapi start` (see the Dockerfile).
require("./install")
  .prepare((m) => console.log(`[storage] ${m}`))
  .catch((err) => {
    console.error("[storage]", err.message);
    process.exit(1);
  });
