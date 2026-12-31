/** Around every /api request; see app/index.ts. */
module.exports = () => require("../../dist-app/index.cjs").api;
