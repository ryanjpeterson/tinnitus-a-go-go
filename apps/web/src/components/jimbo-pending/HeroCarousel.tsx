// jimbo-ui pending: https://github.com/ryanjpeterson/jimbo-ui/pull/10
/**
 * Temporary local version of jimbo-ui's `HeroCarousel` with pictured slides.
 * This app is on jimbo-ui 0.14.4, which has no carousel, so it lives here while
 * the design settles; the finished version goes to jimbo-ui as an opt-in
 * component by PR. Then swap to the kit's, delete this file and drop its
 * `components.pending` entry in jimbo-ui.json.
 *
 * One slide at a time, all laid in one cell so the hero is as tall as the
 * fullest. The time left is a thin bar along the top edge; round arrows, pause
 * and "2 / 6" sit top right; it stops while hovered or focused.
 *
 * Two kinds of slide. An item slide has its `image` large beside the text (and
 * blurred behind the whole hero), or a flat tile in its colour with its
 * initials; `stats` puts a row of key figures under its line. A cards slide
 * gathers facts too thin for a slide each — `cards`, a grid of small cards
 * under its title, each one linking where it says. Each slide has a `tone` —
 * its brand colour, which leads the wash behind it, its eyebrow, tile, button
 * and timer — so the slides read apart. `to` ends a slide in a button outlined
 * in that colour, labelled with where it goes (`linkLabel`).
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/cn";
import { backdropCss, type BackdropPattern } from "@/lib/theme";
import { useBrand } from "@/lib/useBrand";
import { Chevron, FullBleed, initials } from "@/components/ui/jimbo-kit";

export type HeroTone = "accent" | "highlight" | "support";

export interface HeroSlide {
  id: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  /** The fact's line. Facts only: no buttons. */
  children?: ReactNode;
  /** Shown beside the text and blurred behind the hero; `null` gives the initials tile. */
  image?: string | null;
  imageAlt?: string;
  square?: boolean;
  /** Small facts as cards on one slide, in place of a picture: label, value, a line, and where each goes. */
  cards?: HeroCard[];
  /** Key figures in a row under the line (up to four). */
  stats?: { label: string; value: ReactNode }[];
  /** The slide's brand colour (default: accent). */
  tone?: HeroTone;
  /** The item this slide is about: its picture and title link there, and a button ends the slide. */
  to?: string;
  /** The button's words, saying where it goes ("Go to event"); default "View more". */
  linkLabel?: string;
}

export interface HeroCard {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  to?: string;
  tone?: HeroTone;
}

const TONE = {
  accent:    { text: "text-accent",    fill: "bg-accent",    on: "text-on-accent",    wash: "from-accent-900/90",
               button: "border-accent text-accent hover:bg-accent hover:text-on-accent", card: "hover:border-accent" },
  highlight: { text: "text-highlight", fill: "bg-highlight", on: "text-on-highlight", wash: "from-highlight-900/90",
               button: "border-highlight text-highlight hover:bg-highlight hover:text-on-highlight", card: "hover:border-highlight" },
  support:   { text: "text-support",   fill: "bg-support",   on: "text-on-support",   wash: "from-support-900/90",
               button: "border-support text-support hover:bg-support hover:text-on-support", card: "hover:border-support" },
} as const;

export function HeroCarousel({ slides, interval = 10_000, label = "Highlights", pattern = "ripples", pullUp = true }: {
  slides: HeroSlide[];
  interval?: number;
  label?: string;
  pattern?: BackdropPattern;
  pullUp?: boolean;
}) {
  const { theme } = useBrand();
  const [i0, setI] = useState(0);
  const n = slides.length;
  const i = n ? i0 % n : 0;
  const go = (to: number) => setI(((to % n) + n) % n);
  const goRef = useRef(go);
  goRef.current = go;
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState({ hover: false, focus: false });
  const stopped = paused || held.hover || held.focus;
  const bar = useRef<HTMLSpanElement>(null);
  const run = useRef<Animation | null>(null);

  // The timer is the bar's own animation: when it finishes, the next slide.
  useEffect(() => {
    const el = bar.current;
    if (!el || n < 2 || !interval || typeof el.animate !== "function") return;
    const a = el.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: interval, easing: "linear", fill: "forwards" });
    a.onfinish = () => goRef.current(i + 1);
    run.current = a;
    return () => { a.onfinish = null; a.cancel(); run.current = null; };
  }, [i, n, interval]);
  useEffect(() => { if (stopped) run.current?.pause(); else run.current?.play(); }, [stopped, i]);

  if (!n) return null;
  const look = backdropCss({ ...theme, backdrop: { pattern, base: "glow", intensity: 0.9, scale: 0.8 } });
  const arrow = "inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-text-base transition-colors hover:border-accent active:scale-95";
  const current = slides[i]!;
  const fade = "motion-safe:transition-opacity motion-safe:duration-700";

  return (
    <FullBleed pad={false} className={cn("isolate mb-2", pullUp && "-mt-6 sm:-mt-8")}>
      <div
        role="region" aria-roledescription="carousel" aria-label={label}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHeld((h) => ({ ...h, hover: true }))}
        onPointerLeave={() => setHeld((h) => ({ ...h, hover: false }))}
        onFocus={() => setHeld((h) => ({ ...h, focus: true }))}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld((h) => ({ ...h, focus: false })); }}
      >
        {/* Backdrop: the theme's blur; each slide's colour washed over it from the picture's side; a pictured
            slide's image blurred over that, the page colour thinning towards it. All cross-fade; fades into the page. */}
        <div aria-hidden="true" className={cn("fade-out pointer-events-none absolute inset-0 -z-10 overflow-hidden", !pullUp && "fade-both")}>
          <div className="absolute -inset-16 blur-3xl saturate-150"
            style={{ backgroundImage: look.image, backgroundSize: look.size, backgroundPosition: look.position, backgroundRepeat: look.repeat }} />
          {slides.map((s, k) => (
            <div key={`w-${s.id}`} className={cn("absolute inset-0 bg-linear-to-br via-transparent to-transparent", TONE[s.tone ?? "accent"].wash, fade, k === i ? "opacity-100" : "opacity-0")} />
          ))}
          {slides.map((s, k) => s.image && (
            <img key={s.id} src={s.image} alt="" className={cn("absolute inset-0 h-full w-full scale-150 object-cover blur-3xl saturate-150", fade, k === i ? "opacity-100" : "opacity-0")} />
          ))}
          <div className={cn("absolute inset-0 bg-bg/70 sm:[mask-image:linear-gradient(to_right,transparent,black_60%)]", fade, current.image ? "opacity-100" : "opacity-0")} />
        </div>

        {n > 1 && interval > 0 && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[3px]">
            <span ref={bar} className={cn("block h-full origin-left", TONE[current.tone ?? "accent"].fill, stopped && "opacity-50")} style={{ transform: "scaleX(0)" }} />
          </span>
        )}

        <div className="flex min-h-[52dvh] flex-col pb-8 pt-5 sm:min-h-[56dvh] sm:pb-10 sm:pt-6">
          {n > 1 && (
            <div className="flex items-center justify-end gap-2">
              <p className="mr-2 text-sm tabular-nums text-text-muted">{i + 1} / {n}</p>
              <button type="button" className={arrow} onClick={() => go(i - 1)} aria-label="Previous"><Chevron dir="left" /></button>
              <button type="button" className={arrow} onClick={() => go(i + 1)} aria-label="Next"><Chevron /></button>
              {interval > 0 && (
                <button type="button" className={cn(arrow, "text-text-muted")} onClick={() => setPaused((p) => !p)}
                  aria-label={paused ? "Play" : "Pause"} aria-pressed={paused}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    {paused ? <path d="M8 5.5v13l11-6.5z" /> : <><rect x="6.5" y="5" width="3.5" height="14" rx="1" /><rect x="14" y="5" width="3.5" height="14" rx="1" /></>}
                  </svg>
                </button>
              )}
            </div>
          )}
          {/* Every slide in one cell: the tallest decides the height. */}
          <div className="my-auto grid pt-5" aria-live={stopped ? "polite" : "off"}>
            {slides.map((s, k) => (
              <div key={s.id} role="group" aria-roledescription="slide" aria-label={`${k + 1} of ${n}`}
                aria-hidden={k !== i} {...(k !== i ? { inert: true } as object : {})}
                className={cn("col-start-1 row-start-1 flex flex-col justify-center motion-safe:transition-opacity motion-safe:duration-500",
                  k === i ? "opacity-100" : "invisible opacity-0")}>
                <Slide slide={s} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </FullBleed>
  );
}

function Slide({ slide: s }: { slide: HeroSlide }) {
  const tone = TONE[s.tone ?? "accent"];
  const button = s.to && (
    // The slide's one way on: a round button outlined in its colour, filling with it on hover.
    <Link to={s.to} className={cn("mt-2 inline-flex h-11 w-fit items-center gap-1.5 rounded-full border-2 px-5 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-bg", tone.button)}>
      {s.linkLabel ?? "View more"}
      <Chevron className="size-4" />
    </Link>
  );
  if (s.cards?.length) return <CardsSlide slide={s} button={button} />;

  const label = typeof s.title === "string" ? s.title : s.id;
  return (
    <div className="grid items-end gap-5 sm:grid-cols-[15rem_minmax(0,1fr)] sm:items-center sm:gap-10 lg:grid-cols-[17rem_minmax(0,1fr)]">
      {s.to ? <Link to={s.to} tabIndex={-1} aria-hidden="true" className="group/pic block w-fit sm:w-full"><Picture slide={s} label={label} /></Link> : <Picture slide={s} label={label} />}
      <div className="flex min-w-0 flex-col gap-3">
        {s.eyebrow && <p className={cn("eyebrow", tone.text)}>{s.eyebrow}</p>}
        <SlideTitle slide={s} />
        {s.children && <div className="max-w-xl text-17 text-text-muted">{s.children}</div>}
        {s.stats && s.stats.length > 0 && (
          <dl className="mt-1 flex flex-wrap gap-x-8 gap-y-3">
            {s.stats.slice(0, 4).map((st) => (
              <div key={st.label} className="min-w-0">
                <dt className="eyebrow truncate text-text-subtle">{st.label}</dt>
                <dd className="mt-1 truncate whitespace-nowrap font-display text-2xl leading-tight text-text-base">{st.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {button}
      </div>
    </div>
  );
}

/** The title; it links too, for a tap — the button is the link keyboards and screen readers get. */
function SlideTitle({ slide: s }: { slide: HeroSlide }) {
  const h = (
    <h2 className="line-clamp-3 break-words font-display text-40 leading-[1.02] text-text-base transition-colors group-hover/title:text-accent sm:text-5xl">{s.title}</h2>
  );
  return s.to ? <Link to={s.to} tabIndex={-1} aria-hidden="true" className="group/title">{h}</Link> : h;
}

/** The item's picture, large; a flat tile in the slide's colour with its initials when there's none. */
function Picture({ slide: s, label }: { slide: HeroSlide; label: string }) {
  const [failed, setFailed] = useState(false);
  const tone = TONE[s.tone ?? "accent"];
  const src = s.image && !failed ? s.image : null;
  const box = cn("w-36 shrink-0 overflow-hidden rounded-xl sm:w-full", s.square ? "aspect-square" : "aspect-[3/4]");
  return src ? (
    <div className={cn(box, "border border-border bg-surface-2")}>
      <img src={src} alt={s.imageAlt ?? ""} onError={() => setFailed(true)} className="h-full w-full object-cover transition-transform duration-500 group-hover/pic:scale-105" />
    </div>
  ) : (
    <div className={cn(box, "flex items-center justify-center", tone.fill)}>
      <span className={cn("font-display text-5xl leading-none sm:text-7xl", tone.on)}>{initials(label)}</span>
    </div>
  );
}

/** Facts too thin for a slide each, as small cards under one title: two across on phones (six of them), four wider (up to eight). */
function CardsSlide({ slide: s, button }: { slide: HeroSlide; button: ReactNode }) {
  const tone = TONE[s.tone ?? "accent"];
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {s.eyebrow && <p className={cn("eyebrow", tone.text)}>{s.eyebrow}</p>}
      <SlideTitle slide={s} />
      {s.children && <div className="max-w-xl text-17 text-text-muted">{s.children}</div>}
      <ul className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {s.cards!.slice(0, 8).map((c, k) => {
          const ct = TONE[c.tone ?? s.tone ?? "accent"];
          const body = (
            <>
              <p className={cn("eyebrow truncate", ct.text)}>{c.label}</p>
              <p className="mt-1.5 line-clamp-2 break-words font-display text-xl leading-tight text-text-base sm:truncate sm:text-28">{c.value}</p>
              {c.sub && <p className="mt-0.5 truncate text-sm text-text-muted">{c.sub}</p>}
            </>
          );
          const cls = "block h-full min-w-0 rounded-xl border border-border bg-surface p-4";
          return (
            // Phones show six, so the slide stays about a screen tall.
            <li key={c.label} className={cn("min-w-0", k >= 6 && "max-sm:hidden")}>
              {c.to
                ? <Link to={c.to} className={cn(cls, "transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent", ct.card)}>{body}</Link>
                : <div className={cls}>{body}</div>}
            </li>
          );
        })}
      </ul>
      {button}
    </div>
  );
}
