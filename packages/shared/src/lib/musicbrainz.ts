/**
 * Find an artist's MusicBrainz id by name, for artists Last.fm gives none for.
 * Free and keyless. Pure module (no env/db) so the worker can use it.
 */
import { normalizeName } from "./names.js";

const UA = "TinnitusAGoGo/1.0 (personal concert log)";

export interface MusicBrainzArtist { id: string; name: string; score?: number }

/**
 * The one artist with exactly this name (ignoring case, punctuation, a leading
 * "The"). Several bands can share a name: then only one MusicBrainz ranks well
 * ahead of the others counts, since a wrong id is worse than none.
 */
export function pickArtist(results: MusicBrainzArtist[], name: string): MusicBrainzArtist | null {
  const want = normalizeName(name);
  if (!want) return null;
  const [best, next] = results.filter((a) => normalizeName(a.name) === want).sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  if (!best || (best.score ?? 0) < 90) return null;
  return next && (best.score ?? 0) - (next.score ?? 0) < 15 ? null : best;
}

export async function findMusicBrainzId(name: string): Promise<string | null> {
  try {
    const query = `artist:"${name.replace(/["\\]/g, " ")}"`;
    const res = await fetch(`https://musicbrainz.org/ws/2/artist?query=${encodeURIComponent(query)}&limit=10&fmt=json`, {
      headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(10_000),
    });
    // MusicBrainz allows one request a second, and the photo lookup may be next.
    await new Promise((done) => setTimeout(done, 1100));
    if (!res.ok) return null;
    const body = (await res.json()) as { artists?: MusicBrainzArtist[] };
    return pickArtist(body.artists ?? [], name)?.id ?? null;
  } catch {
    return null;
  }
}
