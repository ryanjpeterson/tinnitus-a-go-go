/**
 * traqfreq, the listening app: what it says about an artist, a show or a year, for the "Your listening" panels.
 *
 * Optional and only ever read. Off (no TRAQFREQ_URL), silent, slow, switched off on its side or answering
 * something odd all come out as null, and the panel isn't there.
 */
import { z } from "zod";
import { log } from "../http.js";
import { env } from "./env.js";

const effect = z.object({ before: z.number(), after: z.number(), days: z.number() });
const path = z.string().regex(/^\/(?!\/)/).nullable(); // a path on traqfreq, never another site

export const SHAPES = {
  artist: z.object({
    plays: z.number(), year: z.number(), year_plays: z.number(), rank: z.number().nullable(), path,
    last_show: z.object({ date: z.string(), effect: effect.nullable() }).nullable(),
    heard: z.array(z.object({ title: z.string(), times: z.number(), owned: z.boolean() })),
  }),
  show: z.object({ name: z.string(), effect: effect.nullable(), top_after: z.string().nullable(), path }),
  year: z.object({ year: z.number(), path, shows: z.array(z.object({ name: z.string(), date: z.string(), slug: z.string(), effect })) }),
} as const;

export type Kind = keyof typeof SHAPES;
export type Listening<K extends Kind> = z.infer<(typeof SHAPES)[K]> & { link: string | null };

const TIMEOUT_MS = 2500; // the page doesn't wait for this, but a request shouldn't hang around either

export async function listening<K extends Kind>(kind: K, ref: string): Promise<Listening<K> | null> {
  const base = env.TRAQFREQ_URL?.replace(/\/+$/, "");
  if (!base) return null;
  const at = kind === "artist" ? `artist?name=${encodeURIComponent(ref)}` : `${kind}/${encodeURIComponent(ref)}`;
  try {
    const res = await fetch(`${base}/api/tinnitus/${at}`, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { accept: "application/json" } });
    if (!res.ok) return null; // 403: switched off there; 404: it hasn't read this show yet
    const got = SHAPES[kind].parse(await res.json()) as z.infer<(typeof SHAPES)[K]>;
    const link = (env.TRAQFREQ_LINK || base).replace(/\/+$/, "");
    return { ...got, link: got.path ? `${link}${got.path}` : null };
  } catch (err) {
    log.warn({ err: (err as Error).message, kind }, "traqfreq didn't answer");
    return null;
  }
}
