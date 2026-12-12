import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { MediaSummary } from "@/lib/catalog/types";
import { MediaCard } from "./media-card";
import { RailScroller } from "./rail-scroller";

export const RAIL_COLS = "auto-cols-[40%] sm:auto-cols-[27%] md:auto-cols-[21%] lg:auto-cols-[16%] 2xl:auto-cols-[13%]";

interface Props {
  title: string;
  subtitle?: string;
  items: MediaSummary[];
  href?: string;
  id?: string;
}

/** Fila horizontal de series con título, "Ver todo" y flechas en escritorio. */
export function MediaRow({ title, subtitle, items, href, id }: Props) {
  if (!items.length) return null;
  const headingId = id ?? `fila-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <section aria-labelledby={headingId} className="container-page mt-10 first:mt-6">
      <div className="mb-3 flex items-end justify-between gap-4">
        <div>
          <h2 id={headingId} className="text-lg font-bold uppercase tracking-wide md:text-xl">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
        </div>
        {href && (
          <Link href={href} className="flex shrink-0 items-center gap-0.5 text-sm font-semibold text-accent-fg hover:underline">
            Ver todo <ChevronRight className="size-4" aria-hidden />
          </Link>
        )}
      </div>
      <RailScroller label={title}>
        <ul className={`rail ${RAIL_COLS}`}>
          {items.map((m, i) => (
            <li key={m.id}>
              <MediaCard media={m} priority={i < 4} />
            </li>
          ))}
        </ul>
      </RailScroller>
    </section>
  );
}

export function MediaRowSkeleton() {
  return (
    <div className="container-page mt-10">
      <div className="skeleton mb-3 h-6 w-48" />
      <div className={`rail ${RAIL_COLS}`}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i}>
            <div className="skeleton aspect-[2/3]" />
            <div className="skeleton mt-2 h-4 w-4/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
