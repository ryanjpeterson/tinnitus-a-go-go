/**
 * What your listening has to say, from traqfreq (lib/traqfreq.ts). Public like the pages it's on.
 *
 *   GET /listening/artist/:name     plays, rank, the last show's effect, songs heard live
 *   GET /listening/show/:idOrSlug   plays in the 30 days either side of a show
 *   GET /listening/year/:year       the shows that moved you most
 *
 * Always 200 with { listening }, null when traqfreq is off or silent.
 */
import { send, type Routes } from "../http.js";
import { listening, type Kind } from "../lib/traqfreq.js";

export async function listeningRoutes(app: Routes): Promise<void> {
  const answer = (kind: Kind, param: string) => async (ctx: Parameters<typeof send>[0]) => {
    const ref = String((ctx.params as Record<string, string>)[param] ?? "").slice(0, 200);
    if (kind === "year" && !/^\d{4}$/.test(ref)) return send(ctx, 400, { error: "That's not a year." });
    return send(ctx, 200, { listening: await listening(kind, ref) });
  };
  app.get("/listening/artist/:name", answer("artist", "name"));
  app.get("/listening/show/:idOrSlug", answer("show", "idOrSlug"));
  app.get("/listening/year/:year", answer("year", "year"));
}
