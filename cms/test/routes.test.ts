import { describe, expect, it } from "vitest";
import { mostSpecificFirst, Routes, type Route } from "../app/http.js";

const order = (paths: string[]) => {
  const routes = new Routes();
  for (const p of paths) routes.get(p, () => null);
  return routes.list.sort(mostSpecificFirst).map((r: Route) => r.path);
};

describe("route order", () => {
  it("puts fixed paths before the parameters that would swallow them, whatever else is registered", () => {
    const paths = ["/concerts/:id", "/health", "/venues/:slug", "/concerts/:id/photos", "/concerts", "/artists/:slug", "/concerts/deep-stats",
      "/concerts/year-review/:year", "/concerts/year-review", "/venues/map", "/admin/imports/:id", "/photos/tickets", "/photos/:id/artists"];
    const sorted = order(paths);
    for (const [fixed, param] of [["/concerts/deep-stats", "/concerts/:id"], ["/concerts/year-review", "/concerts/:id"],
      ["/concerts/year-review/:year", "/concerts/:id/photos"], ["/venues/map", "/venues/:slug"]] as const) {
      expect(sorted.indexOf(fixed), fixed).toBeLessThan(sorted.indexOf(param));
    }
  });
});
