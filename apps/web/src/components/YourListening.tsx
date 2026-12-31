/**
 * "Your listening" on an artist, a show and a year, from traqfreq. Loaded after the page and never in its way:
 * when traqfreq is off, silent or has nothing to say, the panel isn't there.
 */
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Section, StatGrid, StatTile } from "@/components/ui/kit";
import { api, type ListeningEffect } from "@/lib/api";
import { fmtDate } from "@/lib/format";

const n = (x: number) => x.toLocaleString();
const plays = (x: number) => `${x === 1 ? "play" : "plays"}`;
const ONCE = { staleTime: 300_000, retry: false } as const;

function Head({ title, link, label }: { title: string; link: string | null; label: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-0.5">
      <h2 className="h-section min-w-0">{title}</h2>
      {link && <Button asChild variant="secondary"><a href={link} target="_blank" rel="noopener noreferrer">{label}</a></Button>}
    </div>
  );
}

const afterLabel = (e: ListeningEffect) => (e.days < 30 ? `${e.days} days after` : "30 days after");

export function ArtistListening({ name }: { name: string }) {
  const d = useQuery({ queryKey: ["listening", "artist", name], queryFn: () => api.getArtistListening(name), ...ONCE }).data?.listening;
  if (!d || d.plays === 0) return null;
  const last = d.last_show?.effect ? d.last_show : null;
  return (
    <section className="space-y-3">
      <Head title="Your listening" link={d.link} label="Open in traqfreq" />
      <StatGrid>
        {d.year_plays > 0
          ? <StatTile label={`Plays in ${d.year}`} value={n(d.year_plays)} accent="accent" sub={d.rank ? `Your number ${d.rank} of ${d.year}` : `${n(d.plays)} ever`} />
          : <StatTile label="Plays, ever" value={n(d.plays)} accent="accent" sub={`None in ${d.year}`} />}
        {last?.effect && <>
          <StatTile label="30 days before" value={n(last.effect.before)} sub={`${plays(last.effect.before)}, up to ${fmtDate(last.date)}`} />
          <StatTile label={afterLabel(last.effect)} value={n(last.effect.after)} accent="highlight" sub={`${plays(last.effect.after)} since you saw them`} />
        </>}
      </StatGrid>
      {d.heard.length > 0 && (
        <Section title="Heard live, and at home" flush>
          <ul className="divide-etched">
            {d.heard.map((s) => (
              <li key={s.title} className="flex min-h-[52px] items-center gap-3 px-4 py-2">
                <span className="min-w-0 flex-1 truncate text-15 font-semibold">{s.title}</span>
                <span className="shrink-0 text-sm text-muted-foreground">Live {s.times}×</span>
                <span className="shrink-0 text-sm text-subtle-foreground">{s.owned ? "In your library" : "Not in your library"}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </section>
  );
}

export function ShowListening({ id }: { id: string }) {
  const d = useQuery({ queryKey: ["listening", "show", id], queryFn: () => api.getShowListening(id), ...ONCE }).data?.listening;
  if (!d?.effect) return null;
  return (
    <section className="space-y-3">
      <Head title="What it did to your listening" link={d.link} label="Open in traqfreq" />
      <StatGrid>
        <StatTile label="30 days before" value={n(d.effect.before)} sub={`${plays(d.effect.before)} of ${d.name}`} />
        <StatTile label={afterLabel(d.effect)} value={n(d.effect.after)} accent="accent" sub={`${plays(d.effect.after)} of ${d.name}`} />
      </StatGrid>
      {d.top_after && <p className="px-0.5 text-sm text-muted-foreground">Most played after: <span className="font-semibold text-foreground">{d.top_after}</span></p>}
    </section>
  );
}

export function YearListening({ year }: { year: number }) {
  const d = useQuery({ queryKey: ["listening", "year", year], queryFn: () => api.getYearListening(year), ...ONCE }).data?.listening;
  if (!d || d.shows.length === 0) return null;
  return (
    <section className="space-y-3">
      <Head title="The concert effect" link={d.link} label="Open your Wrapped" />
      <Section title="Plays in the 30 days before and after" flush>
        <ul className="divide-etched">
          {d.shows.map((s) => (
            <li key={s.slug}>
              <Link to={`/shows/${s.slug}`} className="flex min-h-[52px] items-center gap-3 px-4 py-2 hover:bg-accent">
                <span className="min-w-0 flex-1"><span className="block truncate text-15 font-semibold">{s.name}</span><span className="block truncate text-sm text-muted-foreground">{fmtDate(s.date)}</span></span>
                <span className="shrink-0 text-sm font-semibold">{n(s.effect.before)} → {n(s.effect.after)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </section>
  );
}
