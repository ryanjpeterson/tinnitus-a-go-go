// jimbo-ui pending: https://github.com/ryanjpeterson/jimbo-ui/pull/10
/**
 * Temporary local version of jimbo-ui's `HeroCarousel` with pictured, linked
 * slides and `size="full"` (in jimbo-ui 0.17+, extended by the PR above). This
 * app is on jimbo-ui 0.14.4, which has no carousel, so it lives here until the
 * app updates; then swap to the kit's `HeroCarousel`, delete this file and drop
 * its `components.pending` entry in jimbo-ui.json.
 *
 * One slide at a time, all laid in one cell so the hero is as tall as the
 * fullest. Arrows, pause and "2 / 6" at the top left; it moves on every
 * `interval`, the time left a thin bar along the bottom edge, and stops while
 * hovered or focused. A slide with `image` shows it large beside its text
 * (above on phones) and blurs it behind the whole hero; `to` makes its picture
 * and title a link. Slides without a picture keep the theme's blur.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/cn";
import { backdropCss, type BackdropPattern } from "@/lib/theme";
import { useBrand } from "@/lib/useBrand";
import { Chevron, FullBleed, initials } from "@/components/ui/jimbo-kit";

export interface HeroSlide {
  id: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  /** The fact's line. Facts only: no buttons. */
  children?: ReactNode;
  /** Shown large beside the text and blurred behind the hero; `null` gives the initials. */
  image?: string | null;
  imageAlt?: string;
  square?: boolean;
  /** The item this slide is about: its picture and title link there. */
  to?: string;
}

export function HeroCarousel({ slides, interval = 10_000, label = "Highlights", pattern = "ripples", size = "md", pullUp = true }: {
  slides: HeroSlide[];
  interval?: number;
  label?: string;
  pattern?: BackdropPattern;
  size?: "md" | "lg" | "full";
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
  const arrow = "inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-surface text-text-base transition-colors hover:border-accent active:scale-95";
  const current = slides[i]!;

  return (
    <FullBleed pad={false} className={cn("isolate mb-2", pullUp && "-mt-6 sm:-mt-8")}>
      <div
        role="region" aria-roledescription="carousel" aria-label={label}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHeld((h) => ({ ...h, hover: true }))}
        onPointerLeave={() => setHeld((h) => ({ ...h, hover: false }))}
        onFocus={() => setHeld((h) => ({ ...h, focus: true }))}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld((h) => ({ ...h, focus: false })); }}
      >
        {/* Backdrop: the theme's blur, and each pictured slide's image blurred over it, cross-fading with the slide.
            The page colour sits over the picture, thinning towards its side on wider screens. Fades into the page. */}
        <div aria-hidden="true" className={cn("fade-out pointer-events-none absolute inset-0 -z-10 overflow-hidden", !pullUp && "fade-both")}>
          <div className="absolute -inset-16 blur-3xl saturate-150"
            style={{ backgroundImage: look.image, backgroundSize: look.size, backgroundPosition: look.position, backgroundRepeat: look.repeat }} />
          {slides.map((s, k) => s.image && (
            <img key={s.id} src={s.image} alt="" className={cn("absolute inset-0 h-full w-full scale-150 object-cover blur-3xl saturate-150 motion-safe:transition-opacity motion-safe:duration-700",
              k === i ? "opacity-100" : "opacity-0")} />
          ))}
          <div className={cn("absolute inset-0 bg-bg/70 motion-safe:transition-opacity motion-safe:duration-700 sm:[mask-image:linear-gradient(to_right,transparent,black_60%)]",
            current.image ? "opacity-100" : "opacity-0")} />
        </div>

        <div className={cn("flex flex-col py-6 sm:py-10",
          size === "full" ? "min-h-[78dvh] sm:min-h-[86dvh]" : size === "lg" ? "min-h-[62dvh]" : "min-h-[34dvh]")}>
          {n > 1 && (
            <div className="flex items-center gap-2">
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
              <p className="ml-2 text-sm tabular-nums text-text-muted">{i + 1} / {n}</p>
            </div>
          )}
          {/* Every slide in one cell: the tallest decides the height. */}
          <div className="mt-auto grid pt-6" aria-live={stopped ? "polite" : "off"}>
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
        {n > 1 && interval > 0 && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px]">
            <span ref={bar} className={cn("block h-full origin-left bg-accent", stopped && "opacity-50")} style={{ transform: "scaleX(0)" }} />
          </span>
        )}
      </div>
    </FullBleed>
  );
}

function Slide({ slide: s }: { slide: HeroSlide }) {
  const [failed, setFailed] = useState(false);
  const label = typeof s.title === "string" ? s.title : s.id;
  const pictured = s.image !== undefined;
  const src = s.image && !failed ? s.image : null;
  const picture = pictured && (
    <div className={cn("w-40 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-2 sm:w-full sm:max-w-sm",
      s.square ? "aspect-square" : "aspect-[3/4]")}>
      {src
        ? <img src={src} alt={s.imageAlt ?? ""} onError={() => setFailed(true)} className="h-full w-full object-cover transition-transform duration-500 group-hover/pic:scale-105" />
        : <div className="flex h-full w-full items-center justify-center"><span className="font-display text-3xl text-text-subtle sm:text-6xl">{initials(label)}</span></div>}
    </div>
  );
  const title = (
    <h2 className="line-clamp-3 break-words font-display text-40 leading-[1.02] text-text-base transition-colors group-hover/title:text-accent sm:text-6xl">
      {s.title}{s.to && <Chevron className="ml-2 inline size-7 align-middle text-text-subtle sm:size-9" />}
    </h2>
  );
  return (
    <div className={cn("grid items-end gap-5 sm:items-center sm:gap-12", pictured && "sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]")}>
      {picture && (s.to
        ? <Link to={s.to} tabIndex={-1} aria-hidden="true" className="group/pic block w-fit sm:w-full">{picture}</Link>
        : picture)}
      <div className="flex min-w-0 flex-col gap-3">
        {s.eyebrow && <p className="eyebrow text-support">{s.eyebrow}</p>}
        {s.to ? <Link to={s.to} className="group/title rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-accent">{title}</Link> : title}
        {s.children && <div className="max-w-xl text-17 text-text-muted">{s.children}</div>}
      </div>
    </div>
  );
}
