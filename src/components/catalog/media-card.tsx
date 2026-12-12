import Link from "next/link";
import type { MediaSummary } from "@/lib/catalog/types";
import { FORMATS_ES, t } from "@/lib/i18n/es";
import { formatScore } from "@/lib/i18n/format";
import { LiveBadge, SoonBadge } from "./badges";

export function mediaMeta(m: MediaSummary): string {
  const parts = [t(FORMATS_ES, m.format, "")];
  if (m.seasonYear) parts.push(String(m.seasonYear));
  if (m.episodes && m.format !== "MOVIE") parts.push(`${m.episodes} ep.`);
  return parts.filter(Boolean).join(" · ");
}

/** Tarjeta vertical de serie (proporción 2:3), estilo catálogo de streaming. */
export function MediaCard({ media, priority = false }: { media: MediaSummary; priority?: boolean }) {
  const score = formatScore(media.score);
  return (
    <Link href={`/anime/${media.id}`} className="group block outline-none" aria-label={media.title}>
      <div
        className="relative aspect-[2/3] overflow-hidden rounded-[var(--radius-card)] bg-surface-2 ring-1 ring-white/5 transition duration-200 group-hover:ring-2 group-hover:ring-accent-fg group-focus-visible:ring-2 group-focus-visible:ring-accent-fg"
        style={media.coverColor ? { backgroundColor: media.coverColor } : undefined}
      >
        {media.cover && (
          <img
            src={media.cover}
            alt=""
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            className="size-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        )}
        <div className="absolute left-1.5 top-1.5 flex flex-col items-start gap-1">
          {media.status === "RELEASING" && <LiveBadge />}
          {media.status === "NOT_YET_RELEASED" && <SoonBadge />}
        </div>
        {score && (
          <span className="absolute bottom-1.5 right-1.5 rounded bg-ink/80 px-1.5 py-0.5 text-[11px] font-bold text-gold backdrop-blur" aria-hidden>
            ★ {score}
          </span>
        )}
      </div>
      <h3 className="mt-2 line-clamp-2 font-sans text-sm font-semibold leading-snug text-fg group-hover:text-accent-fg">
        {media.title}
      </h3>
      <p className="mt-0.5 truncate text-xs text-subtle">{mediaMeta(media)}</p>
    </Link>
  );
}
