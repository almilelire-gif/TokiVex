import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CalendarClock } from "lucide-react";
import { getMediaDetail } from "@/lib/catalog";
import { legalStreamingLinks } from "@/lib/catalog/normalize";
import { releasedEpisodes } from "@/lib/catalog/episodes";
import { episodeAvailability } from "@/lib/streaming";
import { serverConfig, siteConfig } from "@/lib/config";
import { FORMATS_ES, GENRES_ES, RELATION_ES, SEASONS_ES, SOURCE_ES, STATUS_ES, t } from "@/lib/i18n/es";
import { formatLongDate, formatRelative, formatTime } from "@/lib/i18n/format";
import { EpisodeList } from "@/components/catalog/episode-list";
import { LiveBadge, ScoreBadge } from "@/components/catalog/badges";
import { MediaRow } from "@/components/catalog/media-row";
import { ResumeButton } from "@/components/catalog/resume-button";
import { ReviewsSection } from "@/components/catalog/reviews-section";
import { Trailer } from "@/components/catalog/trailer";
import { WatchlistButton } from "@/components/catalog/watchlist-button";
import { WhereToWatch } from "@/components/catalog/where-to-watch";
import { CatalogUnavailable } from "@/components/ui/catalog-unavailable";

type Params = { params: Promise<{ id: string }> };

function parseId(raw: string) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const id = parseId((await params).id);
  const media = id ? await getMediaDetail(id).catch(() => null) : null;
  if (!media) return { title: "Serie no encontrada" };
  const description = media.description.slice(0, 155) || `Ficha de ${media.title} en TokiVex.`;
  return {
    title: media.title,
    description,
    alternates: { canonical: `/anime/${media.id}` },
    openGraph: { title: media.title, description, images: media.coverLarge ? [{ url: media.coverLarge }] : undefined, type: "video.tv_show" },
  };
}

export default async function AnimePage({ params }: Params) {
  await connection();
  const id = parseId((await params).id);
  if (!id) notFound();

  let media;
  try {
    media = await getMediaDetail(id);
  } catch (err) {
    console.error("[TokiVex] Ficha:", err);
    return (
      <div className="container-page pt-24">
        <CatalogUnavailable retryHref={`/anime/${id}`} />
      </div>
    );
  }
  if (!media) notFound();

  const released = releasedEpisodes(media);
  const availability = await episodeAvailability(media.id);
  const legal = legalStreamingLinks(media);
  const ref = { animeId: media.id, title: media.title, cover: media.cover };

  const facts: [string, string][] = [
    ["Formato", t(FORMATS_ES, media.format)],
    ["Estado", t(STATUS_ES, media.status)],
    ["Episodios", media.episodes ? String(media.episodes) : released ? `${released} (en emisión)` : "—"],
    ["Duración", media.duration ? `${media.duration} min` : "—"],
    ["Temporada", media.season && media.seasonYear ? `${SEASONS_ES[media.season]} ${media.seasonYear}` : media.seasonYear ? String(media.seasonYear) : "—"],
    ["Estudio", media.studios.join(", ") || "—"],
    ["Origen", t(SOURCE_ES, media.source)],
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": media.format === "MOVIE" ? "Movie" : "TVSeries",
    name: media.title,
    alternateName: [media.titleRomaji, media.titleNative].filter(Boolean),
    image: media.coverLarge,
    description: media.description.slice(0, 300),
    genre: media.genres.map((g) => t(GENRES_ES, g)),
    numberOfEpisodes: media.episodes ?? undefined,
    url: `${siteConfig.url}/anime/${media.id}`,
    aggregateRating: media.score ? { "@type": "AggregateRating", ratingValue: media.score / 10, bestRating: 10, ratingCount: 1 } : undefined,
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      {/* Cabecera con banner */}
      <div className="relative isolate">
        <div className="absolute inset-0 -z-10 h-[340px] overflow-hidden md:h-[440px]">
          {media.banner || media.coverLarge ? (
            <img src={media.banner || media.coverLarge} alt="" className="size-full object-cover opacity-60 blur-[1px]" />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-b from-ink/40 via-ink/70 to-ink" />
        </div>

        <div className="container-page grid gap-6 pt-[calc(var(--header-h)+env(safe-area-inset-top)+2rem)] md:grid-cols-[220px_1fr] md:gap-10 md:pt-[calc(var(--header-h)+6rem)] lg:grid-cols-[260px_1fr]">
          <div className="mx-auto w-44 md:w-full">
            <div className="aspect-[2/3] overflow-hidden rounded-xl bg-surface-2 shadow-2xl ring-1 ring-white/10" style={media.coverColor ? { backgroundColor: media.coverColor } : undefined}>
              {media.coverLarge && <img src={media.coverLarge} alt={`Portada de ${media.title}`} className="size-full object-cover" />}
            </div>
          </div>

          <div className="min-w-0 text-center md:pt-10 md:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
              {media.status === "RELEASING" && <LiveBadge />}
              <ScoreBadge score={media.score} />
            </div>
            <h1 className="mt-2 text-3xl font-extrabold leading-tight md:text-5xl">{media.title}</h1>
            {media.titleRomaji && media.titleRomaji !== media.title && <p className="mt-1 text-sm text-muted">{media.titleRomaji}</p>}
            <ul className="mt-3 flex flex-wrap justify-center gap-2 md:justify-start" aria-label="Géneros">
              {media.genres.map((g) => (
                <li key={g}>
                  <Link href={`/explorar?genre=${encodeURIComponent(g)}`} className="chip min-h-8 text-xs">{t(GENRES_ES, g)}</Link>
                </li>
              ))}
            </ul>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 md:justify-start">
              <ResumeButton animeId={media.id} released={released} availability={availability} />
              <WatchlistButton media={ref} variant="full" />
            </div>

            {media.nextAiring && (
              <p className="mt-4 flex items-center justify-center gap-2 text-sm text-accent-fg md:justify-start">
                <CalendarClock className="size-4" aria-hidden />
                Episodio {media.nextAiring.episode}: {formatLongDate(media.nextAiring.airingAt * 1000)} a las{" "}
                {formatTime(media.nextAiring.airingAt * 1000)} ({formatRelative(media.nextAiring.airingAt * 1000)})
              </p>
            )}

            {media.description && (
              <div className="mx-auto mt-6 max-w-3xl text-left md:mx-0">
                <h2 className="sr-only">Sinopsis</h2>
                <p lang={media.descriptionLang === "en" ? "en" : undefined} className="whitespace-pre-line text-[15px] leading-relaxed text-fg/85">{media.description}</p>
                {serverConfig.catalogSource === "anilist" && (
                  <p className="mt-2 text-xs text-subtle">
                    {media.descriptionSource === "tmdb"
                      ? "Sinopsis: TMDB."
                      : media.descriptionSource === "machine"
                        ? "Sinopsis de AniList traducida automáticamente del inglés."
                        : "Sinopsis proporcionada por AniList (solo disponible en inglés)."}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="container-page mt-10 grid gap-10 lg:grid-cols-[1fr_340px]">
        <section aria-labelledby="episodios" className="min-w-0">
          <h2 id="episodios" className="mb-4 text-xl font-bold">
            Episodios {released > 0 && <span className="text-base font-normal text-subtle">({released})</span>}
          </h2>
          <EpisodeList animeId={media.id} total={released} availability={availability} />
        </section>

        <aside className="space-y-6">
          {media.trailer && <Trailer site={media.trailer.site} id={media.trailer.id} title={media.title} />}
          <WhereToWatch animeId={media.id} links={legal} />
          <section aria-labelledby="ficha" className="rounded-2xl border border-line bg-surface p-5">
            <h2 id="ficha" className="text-base font-bold">Ficha</h2>
            <dl className="mt-3 divide-y divide-line text-sm">
              {facts.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2">
                  <dt className="text-subtle">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        </aside>
      </div>

      <ReviewsSection animeId={media.id} />

      {media.relations.length > 0 && (
        <MediaRow
          title="Relacionados"
          items={media.relations.map((r) => ({ ...r.media, title: r.media.title }))}
          subtitle={[...new Set(media.relations.map((r) => t(RELATION_ES, r.relationType)))].slice(0, 4).join(" · ")}
        />
      )}
      <MediaRow title="Te puede gustar" items={media.recommendations} />
    </article>
  );
}
