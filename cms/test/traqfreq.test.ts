import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const env: { TRAQFREQ_URL?: string; TRAQFREQ_LINK?: string } = {};
vi.mock("../app/lib/env.js", () => ({ env }));
vi.mock("../app/http.js", () => ({ log: { warn: vi.fn() } }));
const { listening } = await import("../app/lib/traqfreq.js");

const reply = (status: number, body: unknown) => vi.fn(async (_url: string) => new Response(JSON.stringify(body), { status }));
const SHOW = { name: "Rush", effect: { before: 1, after: 209, days: 30 }, top_after: "Limelight", path: "/history/live/rush-1", secret: "x" };

beforeEach(() => { env.TRAQFREQ_URL = "http://listening.test/"; env.TRAQFREQ_LINK = ""; });
afterEach(() => vi.unstubAllGlobals());

describe("traqfreq", () => {
  it("asks for the thing by name, keeps only what the panel shows and builds the link", async () => {
    const f = reply(200, SHOW);
    vi.stubGlobal("fetch", f);
    expect(await listening("show", "rush/1")).toEqual({ name: "Rush", effect: SHOW.effect, top_after: "Limelight", path: SHOW.path, link: "http://listening.test/history/live/rush-1" });
    expect(f.mock.calls[0]![0]).toBe("http://listening.test/api/tinnitus/show/rush%2F1");
    env.TRAQFREQ_LINK = "https://music.test/";
    expect((await listening("show", "rush-1"))!.link).toBe("https://music.test/history/live/rush-1");
  });

  it("is null when it's off, without asking", async () => {
    const f = reply(200, SHOW);
    vi.stubGlobal("fetch", f);
    env.TRAQFREQ_URL = "";
    expect(await listening("show", "rush-1")).toBeNull();
    expect(f).not.toHaveBeenCalled();
  });

  it("is null when it's down, says no, or answers something odd", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("ECONNREFUSED"); }));
    expect(await listening("artist", "Rush")).toBeNull();
    vi.stubGlobal("fetch", reply(403, { detail: "switched off" }));
    expect(await listening("artist", "Rush")).toBeNull();
    vi.stubGlobal("fetch", reply(200, { hello: "there" }));
    expect(await listening("artist", "Rush")).toBeNull();
    vi.stubGlobal("fetch", reply(200, { ...SHOW, path: "//elsewhere.test" }));
    expect(await listening("show", "rush-1")).toBeNull();
  });
});
