const { SCHEMA } = require("../src/storage/model");

module.exports = ({ env }) => ({
  connection: {
    client: "postgres",
    connection: { connectionString: env("DATABASE_URL"), schema: SCHEMA },
    pool: { min: 0, max: 5 },
  },
});
