import { describe, expect, it } from "vitest";
import { pickArtist } from "../src/lib/musicbrainz.js";

describe("MusicBrainz artist match", () => {
  it("takes the exact name, ignoring case, punctuation and a leading The", () => {
    expect(pickArtist([{ id: "tribute", name: "Joy Division Undercover", score: 100 }, { id: "jd", name: "Joy Division", score: 98 }], "joy division")?.id).toBe("jd");
    expect(pickArtist([{ id: "d", name: "The Damned", score: 100 }], "Damned")?.id).toBe("d");
  });

  it("gives nothing when several bands share the name", () => {
    expect(pickArtist([{ id: "a", name: "Rust", score: 100 }, { id: "b", name: "Rust", score: 99 }], "Rust")).toBeNull();
    expect(pickArtist([{ id: "a", name: "Rush", score: 100 }, { id: "b", name: "Rush", score: 70 }], "Rush")?.id).toBe("a");
  });

  it("gives nothing for a poor or missing match", () => {
    expect(pickArtist([{ id: "a", name: "Someone Else", score: 100 }], "Zero State")).toBeNull();
    expect(pickArtist([{ id: "a", name: "Zero State", score: 40 }], "Zero State")).toBeNull();
    expect(pickArtist([], "Zero State")).toBeNull();
  });
});
