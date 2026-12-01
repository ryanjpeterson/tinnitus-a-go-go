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
import { HeroCarousel, type HeroSlide } from "@/components/jimbo-pending/HeroCarousel";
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
          className="group flex h-9 items-center gap-3 rounded-lg px-1 transition-colors hover:bg-surface-2/70">
          <span className="w-11 shrink-0 text-right text-sm font-semibold text-text-muted group-hover:text-accent">{r.year}</span>
          <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-2">
            <span className="block h-full rounded-full bg-accent" style={{ width: `${(r.count / maxCount) * 100}%` }} />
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
            <span className="text-sm text-text-subtle leading-none">{labels[i]}</span>
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Hero slides: on this day (with flyers), then the headline facts
// ─────────────────────────────────────────────────────────────────────────────

function heroSlides(d: DeepStatsResponse): HeroSlide[] {
  const slides: HeroSlide[] = [];
  const thisYear = new Date().getFullYear();
  const years = [...d.byYear].sort((x, y) => x.year.localeCompare(y.year));
  const byRank = [...d.byYear].sort((x, y) => y.count - x.count);
  const [busiest, runnerUp] = byRank;
  const pct = (n: number) => `${Math.round((n / Math.max(d.totalShows, 1)) * 100)}%`;
  const ago = (iso: string) => thisYear - Number(iso.slice(0, 4));

  // On this day: the exact day if anything happened on it, otherwise the surrounding week.
  const exact = d.onThisDay.filter((s) => s.daysOff === 0);
  for (const s of (exact.length > 0 ? exact : d.onThisDay).slice(0, 3)) {
    slides.push({
      id: `otd-${s.concertId}`, tone: "highlight",
      eyebrow: `♪ ${exact.length > 0 ? "On this day" : "This week"} · ${s.daysOff === 0 ? yearsAgo(s.date) : `${yearsAgo(s.date)} · ${fmtDayMonth(s.date)}`}`,
      title: showTitle(s.info, showName(s.headlinerHint, s.seriesName)),
      image: s.flyerUrl, to: `/shows/${s.slug}`, linkLabel: "Go to event",
      children: [s.venueName, fmtFull(s.date)].filter(Boolean).join(" · "),
      stats: [
        { label: "Years ago", value: ago(s.date) },
        { label: "Weekday", value: new Date(`${s.date}T12:00:00`).toLocaleDateString("en", { weekday: "long" }) },
      ],
    });
  }
  slides.push({
    id: "damage", tone: "accent",
    eyebrow: <span className="normal-case">tinnitus a-go-go · the damage</span>,
    title: `${d.totalShows.toLocaleString()} show${d.totalShows === 1 ? "" : "s"}`,
    children: d.firstShow ? `Since ${fmtFull(d.firstShow.date)}` : undefined,
    bars: years.map((y) => ({ label: y.year, value: y.count, current: y.year === String(thisYear) })),
    stats: [
      { label: "Artists", value: d.totalArtists.toLocaleString() },
      { label: "Venues", value: d.totalVenues.toLocaleString() },
      { label: "Years", value: d.yearsActive },
      { label: "A year", value: (d.totalShows / Math.max(d.yearsActive, 1)).toFixed(1) },
    ],
  });
  if (busiest) slides.push({
    id: "year", tone: "support", eyebrow: "Busiest year", title: busiest.year, to: `/year/${busiest.year}`,
    children: `${busiest.count} shows — about one every ${Math.max(1, Math.round(365 / busiest.count))} days`,
    bars: years.map((y) => ({ label: y.year, value: y.count, current: y.year === busiest.year })),
    stats: [
      { label: "Shows", value: busiest.count },
      { label: "Of them all", value: pct(busiest.count) },
      ...(runnerUp ? [{ label: "Next best", value: `${runnerUp.year} · ${runnerUp.count}` }] : []),
    ],
  });
  const artist = d.topArtists[0];
  if (artist) slides.push({
    id: "artist", tone: "highlight", eyebrow: "Most seen", title: artist.name, to: `/artists/${artist.slug}`,
    image: artist.imageUrl, square: true,
    children: d.topArtists[1] ? `Ahead of ${d.topArtists[1].name} (${d.topArtists[1].count})` : undefined,
    stats: [
      { label: "Times", value: artist.count },
      ...(artist.firstSeen ? [{ label: "First", value: artist.firstSeen.slice(0, 4) }] : []),
      ...(artist.lastSeen ? [{ label: "Latest", value: artist.lastSeen.slice(0, 4) }] : []),
      { label: "Of all shows", value: pct(artist.count) },
    ],
  });
  const venue = d.topVenues[0];
  if (venue) slides.push({
    id: "venue", tone: "accent", eyebrow: "Second home", title: venue.name, to: `/venues/${venue.slug}`,
    children: venue.city ?? undefined,
    bars: d.topVenues.slice(0, 8).map((v) => ({ label: v.name, value: v.count, current: v.venueId === venue.venueId })),
    stats: [
      { label: "Shows", value: venue.count },
      { label: "Of them all", value: pct(venue.count) },
      ...(d.topVenues[1] ? [{ label: "Runner-up", value: d.topVenues[1].name }] : []),
    ],
  });
  if (d.firstShow) slides.push({
    id: "first", tone: "support", eyebrow: "Where it started", title: showTitle(d.firstShow.info, showName(d.firstShow.headlinerHint)),
    to: `/shows/${d.firstShow.concertId}`, image: d.firstShow.flyerUrl, linkLabel: "Go to event",
    children: [fmtDate(d.firstShow.date), showSubtitle(d.firstShow.info)].filter(Boolean).join(" · "),
    stats: [
      { label: "Years ago", value: ago(d.firstShow.date) },
      { label: "Shows since", value: Math.max(0, d.totalShows - 1).toLocaleString() },
    ],
  });
  if (d.latestShow) slides.push({
    id: "latest", tone: "highlight", eyebrow: "Most recent", title: showTitle(d.latestShow.info, showName(d.latestShow.headlinerHint)),
    to: `/shows/${d.latestShow.concertId}`, image: d.latestShow.flyerUrl, linkLabel: "Go to event",
    children: [fmtDate(d.latestShow.date), showSubtitle(d.latestShow.info)].filter(Boolean).join(" · "),
    stats: [
      { label: "Days ago", value: Math.max(0, Math.round((Date.now() - new Date(`${d.latestShow.date}T12:00:00`).getTime()) / 86_400_000)) },
      { label: "This year", value: d.byYear.find((y) => y.year === String(thisYear))?.count ?? 0 },
    ],
  });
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
  if (milestones.length === 0) return <p className="p-4 text-sm text-text-subtle">No attended shows yet.</p>;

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
              className="group relative flex min-h-[76px] items-center gap-4 px-4 py-3 transition-colors hover:bg-surface-2/70">
              <span className="z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-accent/60 bg-surface-2 text-xs font-bold text-accent">
                {ordinal(m.n)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-15 font-semibold leading-snug text-text-base group-hover:text-accent">
                  {showTitle(m.info, showName(m.headlinerHint, m.seriesName))}
                </p>
                {sub && <p className="truncate text-sm text-text-muted">{sub}</p>}
                <p className="text-sm text-text-subtle">{fmtDate(m.date)}</p>
              </div>
              <Chevron className="text-text-subtle group-hover:text-accent" />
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
      <HeroCarousel slides={heroSlides(d)} label="The damage" />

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
          <div className="card p-4 sm:p-5">
            <p className="eyebrow mb-1">Average ticket</p>
            <p className="text-2xl font-bold text-accent">
              ${(d.avgTicketCents / 100).toFixed(2)}
            </p>
          </div>
          {d.mostExpensiveShow && (
            <div className="card p-4 sm:p-5">
              <p className="eyebrow mb-1">Most expensive</p>
              <p className="text-2xl font-bold text-highlight">
                ${(d.mostExpensiveShow.amountCents / 100).toFixed(2)}{" "}
                <span className="text-sm font-normal text-text-subtle">{d.mostExpensiveShow.currency}</span>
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
