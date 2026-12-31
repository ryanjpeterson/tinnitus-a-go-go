/** Bundles app/ and packages/shared into dist-app/: index.cjs for Strapi, and the command-line scripts. */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const shared = resolve(here, "../../packages/shared");
const { exports } = JSON.parse(readFileSync(join(shared, "package.json"), "utf8"));

const common = {
  bundle: true, platform: "node", target: "node22", sourcemap: true, logLevel: "warning",
  packages: "external",
  plugins: [{
    name: "shared",
    setup: (b) => b.onResolve({ filter: /^@tagg\/shared/ }, ({ path }) => ({ path: join(shared, exports[path.replace("@tagg/shared", ".")]) })),
  }],
};
await Promise.all([
  build({ ...common, format: "cjs", entryPoints: [join(here, "index.ts")], outfile: join(here, "../dist-app/index.cjs") }),
  build({
    ...common, format: "esm", outdir: join(here, "../dist-app/scripts"), outExtension: { ".js": ".mjs" },
    entryPoints: ["seed-dev", "import-csv", "cache-setlists", "fill-venues", "requeue-stuck-photos"].map((n) => join(here, `scripts/${n}.ts`)),
  }),
]);
