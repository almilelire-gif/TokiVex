import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ChevronLeft, ChevronRight, Info, Lock } from "lucide-react";
import { getMediaDetail } from "@/lib/catalog";
import { legalStreamingLinks } from "@/lib/catalog/normalize";
import { releasedEpisodes } from "@/lib/catalog/episodes";
import { episodeAvailability, isEpisodeAvailable, resolveStream } from "@/lib/streaming";
import { AUDIO_LANGS_ES, t } from "@/lib/i18n/es";
import { EpisodeList } from "@/components/catalog/episode-list";
import { Trailer } from "@/components/catalog/trailer";
import { WatchlistButton } from "@/components/catalog/watchlist-button";
import { WhereToWatch } from "@/components/catalog/where-to-watch";
import { VideoPlayer } from "@/components/player/video-player";
import { CatalogUnavailable } from "@/components/ui/catalog-unavailable";

type Params = { params: Promise<{ id: string; episodio: string }> };

async function parse(params: Params["params"]) {
  const p = await params;
  const id = Number(p.id);
  const ep = Number(p.episodio);
  return Number.isInteger(id) && id > 0 && Number.isInteger(ep) && ep > 0 ? { id, ep } : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const parsed = await parse(params);
  const media = parsed ? await getMediaDetail(parsed.id).catch(() => null) : null;
  if (!media || !parsed) return { title: "Episodio no encontrado" };
  return {
    title: `${media.title}, episodio ${parsed.ep}`,
    description: `Ver el episodio ${parsed.ep} de ${media.title} en TokiVex.`,
    robots: { index: false },
  };
}

export default async function WatchPage({ params }: Params) {
  await connection();
  const parsed = await parse(params);
  if (!parsed) notFound();
  const { id, ep } = parsed;

  let media;
  try {
    media = await getMediaDetail(id);
  } catch {
    return (
      <div className="container-page pt-24">
        <CatalogUnavailable retryHref={`/ver/${id}/${ep}`} />
      </div>
    );
  }
  if (!media) notFound();

  const released = releasedEpisodes(media);
  if (ep > Math.max(released, 1)) notFound();

  const [availability, source] = await Promise.all([episodeAvailability(id), resolveStream(id, ep)]);
  const prev = ep > 1 && isEpisodeAvailable(availability, ep - 1) ? `/ver/${id}/${ep - 1}` : null;
  const next = ep < released && isEpisodeAvailable(availability, ep + 1) ? `/ver/${id}/${ep + 1}` : null;

  return (
    <div className="pt-[calc(var(--header-h)+env(safe-area-inset-top))] md:pt-[calc(var(--header-h)+1.5rem)]">
      <div className="mx-auto grid max-w-[1680px] gap-6 md:px-8 lg:grid-cols-[1fr_380px] xl:px-14">
        <div className="min-w-0">
          {source ? (
            <VideoPlayer
              source={source}
              animeId={id}
              episode={ep}
              title={media.title}
              cover={media.cover}
              poster={media.banner ?? undefined}
              nextEpisodeHref={next}
            />
          ) : media.trailer ? (
            // Sin fuente con licencia: se ofrece el tráiler oficial en el hueco del reproductor.
            <div className="md:[&>div]:rounded-xl [&>div]:rounded-none">
              <Trailer site={media.trailer.site} id={media.trailer.id} title={media.title} />
            </div>
          ) : (
            <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-surface md:rounded-xl">
              {media.banner && <img src={media.banner} alt="" className="absolute inset-0 size-full object-cover opacity-25" />}
              <div className="relative max-w-md p-6 text-center">
                <Lock className="mx-auto size-10 text-subtle" aria-hidden />
                <h2 className="mt-3 text-lg font-bold">Este episodio no está disponible en TokiVex</h2>
              </div>
            </div>
          )}

          <div className="px-4 pt-4 md:px-0">
            <Link href={`/anime/${id}`} className="text-sm font-semibold text-accent-fg hover:underline">{media.title}</Link>
            <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
              <h1 className="text-xl font-bold md:text-2xl">Episodio {ep}</h1>
              <div className="flex items-center gap-2">
                {prev ? (
                  <Link href={prev} className="btn btn-ghost btn-icon border border-line" aria-label={`Episodio anterior (${ep - 1})`}><ChevronLeft className="size-5" aria-hidden /></Link>
                ) : (
                  <span className="btn btn-icon border border-line opacity-30" aria-hidden><ChevronLeft className="size-5" /></span>
                )}
                {next ? (
                  <Link href={next} className="btn btn-primary">Siguiente <ChevronRight className="size-5" aria-hidden /></Link>
                ) : (
                  <span className="btn border border-line opacity-30" aria-hidden>Siguiente <ChevronRight className="size-5" /></span>
                )}
                <WatchlistButton media={{ animeId: id, title: media.title, cover: media.cover }} />
              </div>
            </div>
            {source && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded border border-line px-2 py-1 text-muted">Audio: {t(AUDIO_LANGS_ES, source.audioLanguage)}</span>
                {source.subtitles.length > 0 && (
                  <span className="rounded border border-line px-2 py-1 text-muted">Subtítulos: {source.subtitles.map((s) => s.label).join(", ")}</span>
                )}
                {source.provider === "demo" && <span className="rounded bg-gold px-2 py-1 font-bold text-ink">VÍDEO DE DEMOSTRACIÓN</span>}
              </div>
            )}
            {source && (
              <p className="mt-3 flex items-start gap-2 text-xs text-subtle">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {source.attribution}
              </p>
            )}
            {!source && (
              <div className="mt-4 space-y-4">
                <p className="flex items-start gap-2 rounded-xl border border-line bg-surface p-4 text-sm text-muted">
                  <Lock className="mt-0.5 size-4 shrink-0 text-subtle" aria-hidden />
                  <span>
                    Este episodio no está disponible en TokiVex: solo emitimos contenido con licencia.
                    {media.trailer ? " Mientras tanto, puedes ver el tráiler oficial." : ""} Abajo tienes las plataformas oficiales donde verlo.
                  </span>
                </p>
                <WhereToWatch animeId={id} links={legalStreamingLinks(media)} />
              </div>
            )}
          </div>
        </div>

        <aside aria-labelledby="lista-episodios" className="px-4 pb-10 md:px-0 lg:max-h-[calc(100dvh-var(--header-h)-3rem)] lg:overflow-y-auto lg:pr-1">
          <h2 id="lista-episodios" className="mb-3 text-lg font-bold">Episodios</h2>
          <EpisodeList animeId={id} total={released} availability={availability} currentEpisode={ep} compact />
        </aside>
      </div>
    </div>
  );
}
