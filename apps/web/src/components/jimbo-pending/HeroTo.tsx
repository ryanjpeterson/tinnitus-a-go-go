// jimbo-ui pending: https://github.com/ryanjpeterson/jimbo-ui/pull/10
/**
 * Temporary local version of jimbo-ui's `Hero to` (a featured-item hero), until
 * the release that brings it. Built only from this app's jimbo-ui kit
 * (`Banner`, `Chevron`, `initials`) and tokens. When the app updates to that
 * release: swap `<HeroTo` for the kit's `<Hero`, delete this file and drop
 * its `components.pending` entry in jimbo-ui.json.
 *
 * Features one item under the page's opener: the full-width blurred picture,
 * thumbnail, eyebrow (in the `accent` colour), title and lines are one tap
 * target to `to`, ending in a chevron. Use with `pullUp={false}`.
 */

import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/cn";
import { Banner, Chevron, initials } from "@/components/ui/jimbo-kit";

export function HeroTo({ to, imageUrl, eyebrow, title, children, accent = "accent", square = false, pullUp = true }: {
  to: string;
  imageUrl?: string | null;
  eyebrow?: ReactNode;
  title: string;
  children?: ReactNode;
  accent?: "accent" | "highlight" | "support";
  square?: boolean;
  pullUp?: boolean;
}) {
  const glow = { accent: "from-accent-900/70", highlight: "from-highlight-900/70", support: "from-support-900/70" }[accent];
  const eyebrowCls = { accent: "text-accent", highlight: "text-highlight", support: "text-support" }[accent];
  return (
    <Banner backdrop={imageUrl} glow={accent} pullUp={pullUp}>
      <Link to={to} className="group flex items-center gap-4 rounded-xl pb-6 pt-6 outline-none focus-visible:ring-2 focus-visible:ring-accent sm:gap-8 sm:pb-8 sm:pt-10">
        <div className={cn("shrink-0 overflow-hidden rounded-xl border border-border bg-surface-2",
          square ? "h-24 w-24 sm:h-44 sm:w-44" : "h-32 w-24 sm:h-60 sm:w-44")}>
          {imageUrl ? (
            <img src={imageUrl} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
          ) : (
            <div className={cn("flex h-full w-full items-center justify-center bg-linear-to-br to-surface-2", glow)}>
              <span className="font-display text-3xl text-text-subtle sm:text-5xl">{initials(title)}</span>
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          {eyebrow && <p className={cn("eyebrow mb-1.5", eyebrowCls)}>{eyebrow}</p>}
          <h2 className="line-clamp-3 break-words font-display text-28 leading-[1.05] text-text-base transition-colors group-hover:text-accent sm:text-5xl">{title}</h2>
          {children && <div className="mt-2 line-clamp-3 space-y-0.5 break-words text-15 text-text-muted sm:mt-3 sm:text-lg">{children}</div>}
        </div>
        <Chevron className="text-text-subtle transition-colors group-hover:text-accent" />
      </Link>
    </Banner>
  );
}
