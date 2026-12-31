/**
 * Draws the dev seed's pictures as SVG: gig posters in the style of their era,
 * stage photos and ticket stubs. All original, no real artwork copied; the same
 * random numbers draw the same picture.
 */
import type { Style } from "./concerts.js";

export type Rand = () => number;

/** Seeded random numbers (mulberry32), different for each label. */
export function randFor(seed: number, label: string): Rand {
  let a = seed >>> 0;
  for (const ch of label) a = Math.imul(a ^ ch.codePointAt(0)!, 0x01000193) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = <T>(r: Rand, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;

export interface PosterInfo { title?: string; acts: string[]; date: string; venue: string; city: string; style: Style }

const W = 800, H = 1200;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const n = (x: number) => x.toFixed(1);
const times = <T>(count: number, f: (i: number) => T) => Array.from({ length: count }, (_, i) => f(i));

const SANS = "Impact, 'Haettenschweiler', 'Arial Narrow Bold', 'Helvetica Neue', Arial, sans-serif";
const SERIF = "Rockwell, 'Bodoni 72', 'Playfair Display', Georgia, serif";
const ROUND = "'Cooper Black', 'Arial Rounded MT Bold', 'Marker Felt', Georgia, serif";
const TYPEWRITER = "'American Typewriter', 'Courier New', Courier, monospace";
const PLAIN = "'Helvetica Neue', Helvetica, Arial, sans-serif";

interface TextOpts { fill: string; font: string; max: number; width: number; anchor?: "start" | "middle"; extra?: string; ratio?: number }

/** One line of text, as large as `max` allows, never wider than `width` whatever font the browser has. */
function line(text: string, x: number, y: number, o: TextOpts): string {
  const size = Math.min(o.max, o.width / (text.length * (o.ratio ?? 0.56)));
  const natural = text.length * size * (o.ratio ?? 0.56);
  const fit = text.length > 3 ? ` textLength="${n(Math.min(o.width, natural))}" lengthAdjust="spacingAndGlyphs"` : "";
  return `<text x="${n(x)}" y="${n(y)}" font-family="${o.font}" font-size="${n(size)}" font-weight="700" fill="${o.fill}" text-anchor="${o.anchor ?? "middle"}"${fit} ${o.extra ?? ""}>${esc(text)}</text>`;
}

/** Splits a name into lines of similar length. */
export function wrap(text: string, perLine: number): string[] {
  const out: string[] = [];
  for (const word of text.split(" ")) {
    const last = out[out.length - 1];
    if (last !== undefined && `${last} ${word}`.length <= perLine) out[out.length - 1] = `${last} ${word}`;
    else out.push(word);
  }
  return out;
}

const longDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

/** The headliner's name in stacked lines; returns where it ends. */
function headline(name: string, top: number, o: TextOpts & { gap?: number; perLine?: number; x?: number; decorate?: (svg: string, i: number) => string }): { svg: string; bottom: number } {
  let y = top;
  const svg = wrap(name, o.perLine ?? 11).map((l, i) => {
    const size = Math.min(o.max, o.width / (l.length * (o.ratio ?? 0.56)));
    y += size * (o.gap ?? 0.95);
    const drawn = line(l, o.x ?? W / 2, y, o);
    return o.decorate ? o.decorate(drawn, i) : drawn;
  }).join("");
  return { svg, bottom: y };
}

const svg = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

const DRAW: Record<Style, (p: PosterInfo, r: Rand) => string> = {
  // Boxing-style wood type on coloured bands, 1950s and 60s.
  letterpress(p, r) {
    const [a, b] = pick(r, [["#c8102e", "#14213d"], ["#0b6e4f", "#b3261e"], ["#1d3f8a", "#d1495b"], ["#7a1f1f", "#1f4e5f"]] as const);
    const paper = pick(r, ["#f3e6c4", "#f6ecd2", "#efe0b0"]);
    const head = headline(p.acts[0]!, 250, { fill: a, font: SANS, max: 230, width: 700 });
    const rest = p.acts.slice(1);
    const step = Math.min(66, (960 - head.bottom - 70) / Math.max(1, rest.length));
    return `<rect width="${W}" height="${H}" fill="${paper}"/><rect x="0" y="0" width="${W}" height="150" fill="${a}"/>
      ${line(p.title ?? "IN PERSON · ONE NIGHT ONLY", W / 2, 95, { fill: paper, font: SERIF, max: 60, width: 700 })}
      ${times(9, (i) => `<path transform="translate(${80 + i * 80} 200) scale(${i % 2 ? 0.8 : 1.2})" d="M0-16 4-5 15-5 6 2 9 13 0 6-9 13-6 2-15-5-4-5Z" fill="${b}"/>`).join("")}
      ${head.svg}
      ${rest.map((x, i) => line(x.toUpperCase(), W / 2, head.bottom + 80 + i * step, { fill: b, font: i % 2 ? SERIF : SANS, max: step * 0.85, width: 640 })).join("")}
      <rect x="0" y="985" width="${W}" height="215" fill="${b}"/>
      ${line(p.venue.toUpperCase(), W / 2, 1060, { fill: paper, font: SANS, max: 70, width: 700 })}
      ${line(`${p.city} · ${longDate(p.date)}`, W / 2, 1130, { fill: paper, font: SERIF, max: 40, width: 700, ratio: 0.52 })}`;
  },

  // Vibrating colours, melting rings, late 60s ballrooms.
  psychedelic(p, r) {
    const c = pick(r, [["#ff3c00", "#ffd000", "#7a00c9", "#00b8a9"], ["#e6007e", "#ffb400", "#1b0f8f", "#19c37d"], ["#ff5e00", "#f7e600", "#c2004d", "#0047ab"], ["#8a00d4", "#ff9f1c", "#d62246", "#2ec4b6"]] as const);
    const cx = W / 2 + (r() - 0.5) * 160, cy = 660 + (r() - 0.5) * 120, lobes = 5 + Math.floor(r() * 6), spin = r() * 6;
    const ring = (radius: number, i: number) => {
      const pts = times(120, (k) => {
        const t = (k / 120) * Math.PI * 2;
        const q = radius * (1 + 0.16 * Math.sin(lobes * t + spin + i * 0.35));
        return `${n(cx + q * Math.cos(t))} ${n(cy + q * Math.sin(t))}`;
      });
      return `<path d="M${pts.join("L")}Z" fill="${c[i % 3]}"/>`;
    };
    const head = headline(p.title ?? p.acts[0]!, 60, { fill: c[1], font: ROUND, max: 170, width: 660, ratio: 0.62, extra: `stroke="${c[2]}" stroke-width="16" stroke-linejoin="round" paint-order="stroke"` });
    const rest = p.title ? p.acts : p.acts.slice(1);
    const step = Math.min(58, 330 / Math.max(1, rest.length));
    return `<rect width="${W}" height="${H}" fill="${c[2]}"/>${times(16, (i) => ring(980 - i * 60, i)).join("")}
      <circle cx="${n(cx)}" cy="${n(cy)}" r="62" fill="${c[3]}"/><circle cx="${n(cx)}" cy="${n(cy)}" r="26" fill="${c[2]}"/>
      ${head.svg}
      ${rest.map((x, i) => line(x, W / 2, 1040 - (rest.length - i) * step + 10, { fill: "#fff", font: ROUND, max: step * 0.85, width: 640, ratio: 0.6, extra: `stroke="${c[2]}" stroke-width="10" stroke-linejoin="round" paint-order="stroke"` })).join("")}
      <path d="M0 1080Q200 1030 400 1080T800 1080V1200H0Z" fill="${c[3]}"/>
      ${line(`${p.venue} · ${p.city}`, W / 2, 1138, { fill: "#fff", font: ROUND, max: 38, width: 700, ratio: 0.6 })}
      ${line(longDate(p.date), W / 2, 1180, { fill: "#fff", font: ROUND, max: 28, width: 660, ratio: 0.6 })}`;
  },

  // Photocopied, cut out and taped down.
  punk(p, r) {
    const ink = "#111", paper = pick(r, ["#f4f4ef", "#ffe600", "#ff5fa2", "#7dff5a", "#ff7a1a"]);
    let y = 70;
    const cut = wrap(p.acts[0]!.toUpperCase(), 9).map((l) => {
      const size = Math.min(190, 700 / l.length);
      let x = (W - l.length * size * 0.95) / 2;
      y += size * 1.2;
      return [...l].map((ch) => {
        const dark = r() > 0.5, tilt = (r() - 0.5) * 16, at = x;
        x += size * 0.95;
        if (ch === " ") return "";
        return `<g transform="translate(${n(at + size / 2)} ${n(y - size * 0.4)}) rotate(${n(tilt)})"><rect x="${n(-size * 0.45)}" y="${n(-size * 0.55)}" width="${n(size * 0.9)}" height="${n(size * 1.1)}" fill="${dark ? ink : "#fff"}" stroke="${ink}" stroke-width="3"/><text y="${n(size * 0.33)}" font-family="${pick(r, [SANS, SERIF, TYPEWRITER])}" font-weight="700" font-size="${n(size * 0.92)}" text-anchor="middle" fill="${dark ? "#fff" : ink}">${esc(ch)}</text></g>`;
      }).join("");
    }).join("");
    const rest = p.acts.slice(1), top = y + 40;
    const dots = times(26 * 13, (i) => {
      const gx = i % 26, gy = Math.floor(i / 26);
      const d = Math.hypot(gx - 13, (gy - 6.5) * 1.6) / 13;
      return `<circle cx="${n(30 + gx * 30)}" cy="${n(top + 20 + gy * 30)}" r="${n(Math.max(0, 15 * (1 - d) + r() * 3))}"/>`;
    }).join("");
    const bottom = Math.min(top + 400, 860);
    return `<rect width="${W}" height="${H}" fill="${paper}"/><g fill="${ink}">${dots}</g>
      <path d="M${times(24, (i) => `${n(i * 36)} ${n(bottom + (i % 2 ? 22 : -18) * r())}`).join("L")}V1200H0Z" fill="${ink}"/>
      ${cut}
      ${rest.map((x, i) => `<g transform="rotate(${n((r() - 0.5) * 5)} 400 ${bottom + 75 + i * 66})"><rect x="90" y="${n(bottom + 32 + i * 66)}" width="620" height="54" fill="#fff"/>${line(x.toUpperCase(), W / 2, bottom + 75 + i * 66, { fill: ink, font: TYPEWRITER, max: 42, width: 580, ratio: 0.62 })}</g>`).join("")}
      <g transform="rotate(-2 400 1120)"><rect x="50" y="1068" width="700" height="104" fill="${paper}"/>
      ${line(`${p.venue} — ${p.city}`, W / 2, 1112, { fill: ink, font: TYPEWRITER, max: 36, width: 660, ratio: 0.62 })}
      ${line(`${longDate(p.date)}. ALL AGES`, W / 2, 1154, { fill: ink, font: TYPEWRITER, max: 28, width: 660, ratio: 0.62 })}</g>`;
  },

  // Black, spiky, lit from hell.
  metal(p, r) {
    const [hot, cold] = pick(r, [["#ff2a00", "#ffb000"], ["#c1121f", "#e5e5e5"], ["#7cff00", "#d9ffd0"], ["#8b5cf6", "#e0d4ff"]] as const);
    const bolt = (x: number) => {
      let px = x, d = `M${n(x)} 0`;
      for (let y = 60; y <= 820; y += 60) { px += (r() - 0.5) * 120; d += `L${n(px)} ${y}`; }
      return `<path d="${d}" fill="none" stroke="${cold}" stroke-width="${n(2 + r() * 5)}" opacity="${n(0.4 + r() * 0.6)}"/>`;
    };
    const peaks = (base: number, tall: number, fill: string) => `<path d="M0 1200V${base}${times(17, (i) => `L${i * 50} ${n(base - (i % 2 ? tall * (0.5 + r() * 0.5) : 0))}`).join("")}V1200Z" fill="${fill}"/>`;
    const head = headline(p.acts[0]!.toUpperCase(), 90, { fill: cold, font: SERIF, max: 190, width: 700, ratio: 0.72, gap: 1, extra: `stroke="${hot}" stroke-width="5" paint-order="stroke"` });
    const rest = p.acts.slice(1), step = Math.min(56, 330 / Math.max(1, rest.length));
    return `<defs><radialGradient id="g" cx="50%" cy="62%" r="65%"><stop offset="0" stop-color="${hot}"/><stop offset=".55" stop-color="#2a0508"/><stop offset="1" stop-color="#050505"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#g)"/>${bolt(180 + r() * 100)}${bolt(520 + r() * 100)}
      <circle cx="400" cy="700" r="${n(120 + r() * 50)}" fill="#050505" stroke="${hot}" stroke-width="6"/>${peaks(860, 260, "#160304")}${peaks(980, 150, "#050505")}
      ${head.svg}
      ${rest.map((x, i) => line(x.toUpperCase(), W / 2, 1045 - (rest.length - 1 - i) * step, { fill: "#fff", font: SERIF, max: step * 0.72, width: 660, ratio: 0.72 })).join("")}
      ${line(`${p.venue} · ${p.city}`.toUpperCase(), W / 2, 1120, { fill: hot, font: PLAIN, max: 32, width: 700, ratio: 0.66 })}
      ${line(longDate(p.date).toUpperCase(), W / 2, 1160, { fill: cold, font: PLAIN, max: 24, width: 700, ratio: 0.66 })}`;
  },

  // Sunbursts and gradients, 70s and 80s arenas.
  arena(p, r) {
    const [sky, mid, ray, ink] = pick(r, [["#1a1446", "#e0457b", "#ffcf56", "#fff"], ["#06283d", "#1aa6b7", "#ffd166", "#fff"], ["#3d0c45", "#ff6b35", "#ffe66d", "#fff"], ["#0b1d51", "#725cad", "#8ccdeb", "#fff"]] as const);
    const rays = 14 + Math.floor(r() * 10), cy = 640;
    const head = headline(p.title ?? p.acts[0]!, 60, { fill: ink, font: SANS, max: 210, width: 700, extra: `stroke="${sky}" stroke-width="14" stroke-linejoin="round" paint-order="stroke"` });
    const rest = p.title ? p.acts : p.acts.slice(1), step = Math.min(60, 300 / Math.max(1, rest.length));
    return `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky}"/><stop offset="1" stop-color="${mid}"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#g)"/>
      ${times(rays, (i) => { const t = (i / rays) * Math.PI * 2, w = Math.PI / rays / 1.6; return `<path d="M400 ${cy}L${n(400 + 1200 * Math.cos(t - w))} ${n(cy + 1200 * Math.sin(t - w))}L${n(400 + 1200 * Math.cos(t + w))} ${n(cy + 1200 * Math.sin(t + w))}Z" fill="${ray}" opacity=".28"/>`; }).join("")}
      <circle cx="400" cy="${cy}" r="170" fill="${ray}"/>${times(6, (i) => `<rect x="220" y="${cy + 10 + i * 28}" width="360" height="${4 + i * 3}" fill="${mid}"/>`).join("")}
      <path d="M0 900Q400 800 800 900V1200H0Z" fill="${sky}"/>
      ${head.svg}
      ${rest.map((x, i) => line(x, W / 2, 1050 - (rest.length - 1 - i) * step * 0.95, { fill: i ? ink : ray, font: SANS, max: step * (i ? 0.72 : 0.9), width: 680, extra: `stroke="${sky}" stroke-width="8" stroke-linejoin="round" paint-order="stroke"` })).join("")}
      ${line(`${p.venue}, ${p.city}`, W / 2, 1115, { fill: ray, font: PLAIN, max: 38, width: 700, ratio: 0.6 })}
      ${line(longDate(p.date), W / 2, 1160, { fill: ink, font: PLAIN, max: 28, width: 700, ratio: 0.6 })}`;
  },

  // Screen print: a few flat shapes and small type.
  modern(p, r) {
    const [bg, a, b, ink] = pick(r, [["#efe9dc", "#e4572e", "#17324d", "#17324d"], ["#10151f", "#f2f2f2", "#5e7ce2", "#f2f2f2"], ["#f2c14e", "#1f1f1f", "#d1495b", "#1f1f1f"], ["#d8e2dc", "#2d6a4f", "#f4845f", "#1b1b1b"]] as const);
    const kind = Math.floor(r() * 3);
    const art = kind === 0
      ? times(34, (i) => `<path d="M100 ${200 + i * 16}${times(30, (k) => { const x = k / 29, bump = Math.exp(-(((x - 0.5) * 5) ** 2)); return `L${n(100 + x * 600)} ${n(200 + i * 16 - bump * r() * 70)}`; }).join("")}" fill="${bg}" stroke="${i % 9 === 4 ? b : a}" stroke-width="3"/>`).join("")
      : kind === 1
        ? times(5, (i) => `<circle cx="${n(400 + (r() - 0.5) * 220)}" cy="${n(450 + (r() - 0.5) * 220)}" r="${270 - i * 48}" fill="${i % 2 ? b : a}" opacity=".88"/>`).join("")
        : times(36, (i) => { const x = 140 + (i % 6) * 88, y = 180 + Math.floor(i / 6) * 88, turn = Math.floor(r() * 4) * 90; return `<path transform="translate(${x} ${y}) rotate(${turn} 42 42)" d="M0 0H84A84 84 0 0 1 0 84Z" fill="${r() > 0.35 ? a : b}"/>`; }).join("");
    const lines = p.title ? [p.title, ...p.acts] : p.acts;
    const head = headline(lines[0]!, 770, { fill: ink, font: PLAIN, max: 92, width: 680, ratio: 0.6, perLine: 18, anchor: "start", x: 60 });
    const step = Math.min(38, (1090 - head.bottom - 20) / Math.max(1, lines.length - 1));
    return `<rect width="${W}" height="${H}" fill="${bg}"/>${art}${head.svg}
      ${lines.slice(1).map((x, i) => line(x, 60, head.bottom + 46 + i * step, { fill: ink, font: PLAIN, max: step * 0.8, width: 680, ratio: 0.55, anchor: "start" })).join("")}
      <rect x="60" y="1112" width="680" height="3" fill="${ink}"/>
      ${line(`${p.venue}, ${p.city} — ${longDate(p.date)}`, 60, 1152, { fill: ink, font: PLAIN, max: 24, width: 680, ratio: 0.52, anchor: "start" })}`;
  },
};

export const styleFor = (date: string): Style => {
  const y = Number(date.slice(0, 4));
  return y < 1966 ? "letterpress" : y < 1974 ? "psychedelic" : y < 1985 ? "punk" : y < 1997 ? "arena" : "modern";
};

export const posterSvg = (p: PosterInfo, r: Rand): string => svg(W, H, DRAW[p.style](p, r));

/** A stage from the crowd: beams, a band in silhouette, hands up. */
export function stagePhotoSvg(r: Rand): string {
  const [glow, beam, beam2] = pick(r, [["#5b1a8f", "#ff4fd8", "#ffd166"], ["#0b3c7d", "#5ee7ff", "#ffffff"], ["#7a1010", "#ff5a36", "#ffd166"], ["#0d5c3f", "#5dffb0", "#e8ff8a"]] as const);
  const person = (x: number, s: number) => `<g transform="translate(${n(x)} 560) scale(${n(s)})"><circle cy="-150" r="22"/><path d="M-28-124H28L36-40 22 60H8L0-10-8 60H-22L-36-40Z"/><path d="M-70-96 74-50 70-38-74-84Z"/></g>`;
  const crowd = times(46, (i) => { const x = i * 27 + (r() - 0.5) * 20, y = 730 + (r() - 0.5) * 50; return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(20 + r() * 10)}"/><rect x="${n(x - 26)}" y="${n(y + 14)}" width="52" height="120" rx="20"/>${r() > 0.72 ? `<path d="M${n(x)} ${n(y + 20)}L${n(x + (r() - 0.5) * 50)} ${n(y - 110)}" stroke="#05060a" stroke-width="13" stroke-linecap="round"/>` : ""}`; }).join("");
  return svg(1200, 800, `<defs><radialGradient id="g" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="${glow}"/><stop offset="1" stop-color="#05060a"/></radialGradient></defs>
    <rect width="1200" height="800" fill="url(#g)"/>
    ${times(7, (i) => { const x = 90 + i * 170, to = x + (r() - 0.5) * 700, w = 50 + r() * 80; return `<path d="M${x} 0L${n(to - w)} 640H${n(to + w)}Z" fill="${i % 2 ? beam : beam2}" opacity="${n(0.14 + r() * 0.2)}"/><circle cx="${x}" cy="8" r="13" fill="#fff"/>`; }).join("")}
    <rect y="610" width="1200" height="190" fill="#08080d"/><g fill="#05060a">${times(3 + Math.floor(r() * 2), (i) => person(260 + i * 220 + (r() - 0.5) * 60, 0.95 + r() * 0.25)).join("")}${crowd}</g>`);
}

export function ticketSvg(p: PosterInfo, price: string, r: Rand): string {
  const [paper, ink] = pick(r, [["#f6d7a7", "#8a1c1c"], ["#cfe8ef", "#123a5a"], ["#f3c5d3", "#5a1236"], ["#d9e8c4", "#2b4a12"]] as const);
  const seat = `SEC ${1 + Math.floor(r() * 30)}   ROW ${pick(r, [..."ABCDEFGHJKLM"])}   SEAT ${1 + Math.floor(r() * 40)}`;
  const t = (text: string, y: number, max: number, font = TYPEWRITER) => line(text, 80, y, { fill: ink, font, max, width: 660, anchor: "start", ratio: 0.62 });
  return svg(1000, 420, `<rect width="1000" height="420" fill="#1b1b1b"/><path d="M20 20H980V170A40 40 0 0 0 980 250V400H20V250A40 40 0 0 0 20 170Z" fill="${paper}"/>
    <path d="M770 30V390" stroke="${ink}" stroke-width="4" stroke-dasharray="10 10"/>
    ${t("ADMIT ONE", 75, 26)}${t(p.acts[0]!.toUpperCase(), 160, 78, SANS)}${t(`${p.venue}, ${p.city}`, 225, 32)}${t(longDate(p.date), 275, 28)}${t(`${seat}   ${price}`, 350, 28)}
    <g fill="${ink}">${times(34, (i) => `<rect x="830" y="${60 + i * 9}" width="90" height="${n(1.5 + r() * 5)}"/>`).join("")}</g>`);
}
