/**
 * StatsPage — personal concert log analytics.
 *
 * All charts are custom CSS/SVG — no external chart library.
 * Design follows brand guidelines: dark bg, accent / highlight,  numbers.
 */

import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, type DeepStatsResponse } from "@/lib/api";
import { showSubtitle, showTitle } from "@/lib/showTitle";
import { fmtDate } from "@/lib/format";
import { FeatureCarousel, type FeatureCard, type FeatureSlide } from "@/components/jimbo-pending/FeatureCarousel";
import {
  Chevron, EmptyState, LinkCard, Loading, RankedList, Section, type RankedItem,
} from "@/components/ui/kit";

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const MONTH_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DOW_LABELS  = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

function yearsAgo(iso: string): string {
  const y = new Date().getFullYear() - parseInt(iso.slice(0, 4), 10);
  return y === 1 ? "1 year ago" : `${y} years ago`;
}

/** Best display name for a show record that may or may not have a headlinerHint. */
function showName(headlinerHint: string | null | undefined, seriesName?: string | null): string {
  if (headlinerHint) return headlinerHint;
  if (seriesName) return seriesName;
  return "Untitled show";
}


// ─────────────────────────────────────────────────────────────────────────────
// Year bar chart — years as rows, split lime=attended / surface-2=rest
// ─────────────────────────────────────────────────────────────────────────────

function YearBars({ byYear }: { byYear: DeepStatsResponse["byYear"] }) {
  const maxCount = Math.max(...byYear.map((r) => r.count), 1);
  return (
    <div className="space-y-1">
      {byYear.map((r) => (
        <Link key={r.year} to={`/year/${r.year}`} title={`${r.year} in review`}
          className="group flex h-9 items-center gap-3 rounded-lg px-1 transition-colors hover:bg-muted/70">
          <span className="w-11 shrink-0 text-right text-sm font-semibold text-muted-foreground group-hover:text-primary">{r.year}</span>
          <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full bg-primary" style={{ width: `${(r.count / maxCount) * 100}%` }} />
          </span>
          <span className="w-8 shrink-0 text-right text-sm font-semibold">{r.count}</span>
        </Link>
      ))}
    </div>
  );
}


// ─────────────────────────────────────────────────────────────────────────────
// Day of week + month mini bars — tall version
// ─────────────────────────────────────────────────────────────────────────────

export function MiniVBars({ data, labels, color = "rgb(var(--c-accent))" }: {
  data: number[]; labels: string[]; color?: string;
}) {
  const max = Math.max(...data, 1);
  return (
    <div className="flex items-end gap-1 h-36">
      {data.map((val, i) => {
        const pct = (val / max) * 100;
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-1" title={`${labels[i]}: ${val}`}>
            <div className="w-full flex items-end" style={{ height: "112px" }}>
              <div
                className="w-full rounded-sm"
                style={{ height: `${pct}%`, minHeight: val > 0 ? "2px" : "0", backgroundColor: color, opacity: val === 0 ? 0.15 : 1 }}
              />
            </div>
            <span className="text-sm text-subtle-foreground leading-none">{labels[i]}</span>
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Hero slides: on this day (with flyers), then the headline facts
// ─────────────────────────────────────────────────────────────────────────────

function heroSlides(d: DeepStatsResponse): FeatureSlide[] {
  const slides: FeatureSlide[] = [];
  const thisYear = new Date().getFullYear();
  const [busiest] = [...d.byYear].sort((x, y) => y.count - x.count);
  const ago = (iso: string) => thisYear - Number(iso.slice(0, 4));
  const times = (n: number) => `${n} time${n === 1 ? "" : "s"}`;

  // On this day: the exact day if anything happened on it, otherwise the surrounding week.
  const exact = d.onThisDay.filter((s) => s.daysOff === 0);
  for (const s of (exact.length > 0 ? exact : d.onThisDay).slice(0, 3)) {
    slides.push({
      id: `otd-${s.concertId}`, tone: "highlight",
      eyebrow: `♪ ${exact.length > 0 ? "On this day" : "This week"} · ${s.daysOff === 0 ? yearsAgo(s.date) : `${yearsAgo(s.date)} · ${fmtDayMonth(s.date)}`}`,
      title: showTitle(s.info, showName(s.headlinerHint, s.seriesName)),
      image: s.flyerUrl, to: `/shows/${s.slug}`, linkLabel: "Go to event",
      children: [s.venueName, fmtFull(s.date)].filter(Boolean).join(" · "),
    });
  }

  // Things with a picture get a slide of their own; the rest are cards on the damage slide.
  const cards: FeatureCard[] = [
    { label: "Artists", value: d.totalArtists.toLocaleString(), sub: `${d.totalVenues.toLocaleString()} venues` },
    { label: "Years", value: d.yearsActive, sub: `${(d.totalShows / Math.max(d.yearsActive, 1)).toFixed(1)} shows a year` },
  ];
  const now = d.byYear.find((y) => y.year === String(thisYear));
  cards.push({ label: "This year", value: now?.count ?? 0, sub: now ? "shows so far" : "nothing yet", to: `/year/${thisYear}`, tone: "support" });
  if (busiest) cards.push({ label: "Busiest year", value: busiest.year, sub: `${busiest.count} shows`, to: `/year/${busiest.year}`, tone: "support" });
  const venue = d.topVenues[0];
  if (venue) cards.push({ label: "Second home", value: venue.name, sub: `${venue.count} shows${venue.city ? ` · ${venue.city}` : ""}`, to: `/venues/${venue.slug}`, tone: "support" });

  const artist = d.topArtists[0];
  const artistSlide: FeatureSlide | null = artist?.imageUrl ? {
    id: "artist", tone: "support", eyebrow: "Most seen", title: artist.name, to: `/artists/${artist.slug}`,
    image: artist.imageUrl, square: true,
    children: `${times(artist.count)}${artist.firstSeen && artist.lastSeen ? `, ${artist.firstSeen.slice(0, 4)}–${artist.lastSeen.slice(0, 4)}` : ""}`,
  } : null;
  if (artist && !artistSlide) cards.push({ label: "Most seen", value: artist.name, sub: times(artist.count), to: `/artists/${artist.slug}`, tone: "highlight" });

  const showSlide = (key: "firstShow" | "latestShow", eyebrow: string): FeatureSlide | null => {
    const sh = d[key];
    if (!sh) return null;
    const title = showTitle(sh.info, showName(sh.headlinerHint));
    if (!sh.flyerUrl) {
      cards.push({ label: eyebrow, value: title, sub: fmtDate(sh.date), to: `/shows/${sh.concertId}`, tone: "highlight" });
      return null;
    }
    return {
      id: key, tone: "support", eyebrow, title, to: `/shows/${sh.concertId}`, image: sh.flyerUrl, linkLabel: "Go to event",
      children: [fmtDate(sh.date), showSubtitle(sh.info)].filter(Boolean).join(" · "),
      stats: key === "firstShow" ? [{ label: "Years ago", value: ago(sh.date) }] : undefined,
    };
  };
  const first = showSlide("firstShow", "Where it started");
  const latest = showSlide("latestShow", "Most recent");

  slides.push({
    id: "damage", tone: "accent",
    eyebrow: <span className="normal-case">tinnitus a-go-go · the damage</span>,
    title: `${d.totalShows.toLocaleString()} show${d.totalShows === 1 ? "" : "s"}`,
    children: d.firstShow ? `Since ${fmtFull(d.firstShow.date)}` : undefined,
    cards,
  });
  for (const sl of [artistSlide, first, latest]) if (sl) slides.push(sl);
  return slides;
}

const fmtDayMonth = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const fmtFull = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

// ─────────────────────────────────────────────────────────────────────────────
// Milestones timeline
// ─────────────────────────────────────────────────────────────────────────────

function Milestones({ milestones }: { milestones: DeepStatsResponse["milestones"] }) {
  if (milestones.length === 0) return <p className="p-4 text-sm text-subtle-foreground">No attended shows yet.</p>;

  const ordinal = (n: number) => {
    if (n === 1) return "1st";
    if (n === 5) return "5th";
    if (n === 10) return "10th";
    if (n === 25) return "25th";
    if (n === 50) return "50th";
    if (n === 100) return "100th";
    if (n === 200) return "200th";
    if (n === 500) return "500th";
    return `${n}th`;
  };

  return (
    <div className="relative">
      {/* Timeline spine behind the badges */}
      <div className="absolute bottom-8 left-[37px] top-8 w-px bg-border" />
      <div className="divide-etched">
        {milestones.map((m) => {
          const sub = showSubtitle(m.info);
          return (
            <Link key={m.n} to={`/shows/${m.concertId}`}
              className="group relative flex min-h-[76px] items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/70">
              <span className="z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-primary/60 bg-muted text-xs font-bold text-primary">
                {ordinal(m.n)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-15 font-semibold leading-snug text-foreground group-hover:text-primary">
                  {showTitle(m.info, showName(m.headlinerHint, m.seriesName))}
                </p>
                {sub && <p className="truncate text-sm text-muted-foreground">{sub}</p>}
                <p className="text-sm text-subtle-foreground">{fmtDate(m.date)}</p>
              </div>
              <Chevron className="text-subtle-foreground group-hover:text-primary" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export function StatsPage() {
  // Use the browser's local date for "On This Day" so the server filters by the
  // correct calendar day regardless of where it's hosted.
  const localDate = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local tz

  const ticketsQ = useQuery({ queryKey: ["tickets"], queryFn: api.listTickets, staleTime: 5 * 60_000 });
  const q = useQuery({
    queryKey: ["concerts/deep-stats", localDate],
    queryFn:  () => api.getDeepStats(localDate),
    staleTime: 5 * 60_000,
  });

  const d = q.data;

  const monthCounts = useMemo(() => {
    if (!d) return Array(12).fill(0) as number[];
    const arr = Array(12).fill(0) as number[];
    for (const r of d.byMonth) arr[r.month - 1] = r.count;
    return arr;
  }, [d]);

  const dowCounts = useMemo(() => {
    if (!d) return Array(7).fill(0) as number[];
    const arr = Array(7).fill(0) as number[];
    for (const r of d.byDayOfWeek) arr[r.dow] = r.count;
    return arr;
  }, [d]);

  if (q.isLoading) {
    return (
      <Loading label="Crunching the numbers…" />
    );
  }

  if (q.isError || !d) {
    return (
      <EmptyState tone="error" title="Couldn't load stats." body="Try refreshing." />
    );
  }

  const topArtistItems: RankedItem[] = d.topArtists.slice(0, 10).map((a) => ({
    id: a.artistId,
    name: a.name,
    sub: a.firstSeen && a.lastSeen
      ? `${a.firstSeen.slice(0,4)}${a.firstSeen.slice(0,4) !== a.lastSeen.slice(0,4) ? `–${a.lastSeen.slice(0,4)}` : ""}`
      : undefined,
    count: a.count,
    href: `/artists/${a.slug}`,
  }));

  const topVenueItems: RankedItem[] = d.topVenues.slice(0, 10).map((v) => ({
    id: v.venueId,
    name: v.name,
    sub: v.city ?? undefined,
    count: v.count,
    href: `/venues/${v.slug}`,
  }));

  return (
    <div className="space-y-6">
      {/* The opener: on this day (over its flyer), then the headline facts, one at a time */}
      <FeatureCarousel slides={heroSlides(d)} label="The damage" />

      {/* ── Year in review entry point ───────────────────────────────────── */}
      {d.byYear.length > 0 && (
        <LinkCard
          to={`/year/${d.byYear[0]!.year}`}
          accent
          eyebrow="Year in review"
          title={`Your ${d.byYear[0]!.year}, and every year before it`}
          sub="Top artists, new discoveries, every flyer"
        />
      )}

      {/* Ticket wall — once there's at least one stub */}
      {(ticketsQ.data?.tickets.length ?? 0) > 0 && (
        <LinkCard to="/tickets" eyebrow="Ticket stubs"
          title={`${ticketsQ.data!.tickets.length} ticket${ticketsQ.data!.tickets.length === 1 ? "" : "s"} kept`}
          sub="Every stub, from the first show on" />
      )}

      {/* ── Activity by year (full width) ───────────────────────────────── */}
      <Section title="Shows by year">
        <YearBars byYear={d.byYear} />
      </Section>

      {/* ── When do you go? ─────────────────────────────────────────────── */}
      <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
        <Section title="Day of the week">
          <MiniVBars data={dowCounts} labels={DOW_LABELS} color="rgb(var(--c-accent))" />
        </Section>
        <Section title="Month of the year">
          <MiniVBars data={monthCounts} labels={MONTH_SHORT} color="rgb(var(--c-highlight))" />
        </Section>
      </div>

      {/* ── Top artists ─────────────────────────────────────────────────── */}
      <Section title="Most seen artists" flush>
        <RankedList items={topArtistItems} />
      </Section>

      {/* ── Top venues ──────────────────────────────────────────────────── */}
      <Section title="Most visited venues" flush>
        <RankedList items={topVenueItems} />
      </Section>

      {/* ── Ticket prices ───────────────────────────────────────────────── */}
      {d.avgTicketCents != null && (
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <p className="eyebrow mb-1">Average ticket</p>
            <p className="text-2xl font-bold text-primary">
              ${(d.avgTicketCents / 100).toFixed(2)}
            </p>
          </div>
          {d.mostExpensiveShow && (
            <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
              <p className="eyebrow mb-1">Most expensive</p>
              <p className="text-2xl font-bold text-highlight">
                ${(d.mostExpensiveShow.amountCents / 100).toFixed(2)}{" "}
                <span className="text-sm font-normal text-subtle-foreground">{d.mostExpensiveShow.currency}</span>
              </p>
              <Link
                to={`/shows/${d.mostExpensiveShow.concertId}`}
                className="link-action"
              >
                {showName(d.mostExpensiveShow.headlinerHint)} · {fmtDate(d.mostExpensiveShow.date)} ↗
              </Link>
            </div>
          )}
        </div>
      )}

      {/* ── Milestones ──────────────────────────────────────────────────── */}
      <Section title="Milestones" flush>
        <Milestones milestones={d.milestones} />
      </Section>

    </div>
  );
}
