import { connection } from "next/server";
import { getHome } from "@/lib/catalog";
import { HeroCarousel } from "@/components/catalog/hero-carousel";
import { MediaRow } from "@/components/catalog/media-row";
import { ContinueWatching } from "@/components/catalog/continue-watching";
import { CatalogUnavailable } from "@/components/ui/catalog-unavailable";
import { SEASONS_ES } from "@/lib/i18n/es";

export default async function HomePage() {
  await connection(); // render dinámico: los datos se cachean en memoria (lib/catalog/cache.ts)
  const home = await getHome().catch((err) => {
    console.error("[TokiVex] Portada:", err);
    return null;
  });

  if (!home) {
    return (
      <div className="container-page pt-24">
        <CatalogUnavailable />
      </div>
    );
  }

  const seasonName = `${SEASONS_ES[home.seasonLabel.season]} ${home.seasonLabel.year}`;
  const seasonHref = `/explorar?season=${home.seasonLabel.season}&year=${home.seasonLabel.year}`;

  return (
    <>
      <h1 className="sr-only">TokiVex: anime en cualquier pantalla</h1>
      <HeroCarousel items={home.trending} />
      <div className="relative z-10 -mt-6 md:-mt-10">
        <ContinueWatching />
        <MediaRow title="Tendencias" subtitle="Lo que más se está viendo esta semana" items={home.trending} href="/explorar?sort=TRENDING_DESC" />
        <MediaRow title={`Temporada de ${seasonName.toLowerCase()}`} subtitle="Series que se emiten esta temporada" items={home.season} href={seasonHref} />
        <MediaRow title="Más populares" items={home.popular} href="/explorar?sort=POPULARITY_DESC" />
        <MediaRow title="Mejor valorados" items={home.topRated} href="/explorar?sort=SCORE_DESC" />
        <MediaRow title="Próximamente" subtitle="Estrenos que llegan pronto" items={home.upcoming} href="/explorar?status=NOT_YET_RELEASED" />
      </div>
    </>
  );
}
