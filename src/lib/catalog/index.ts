import "server-only";
import { serverConfig } from "@/lib/config";
import { spanishDescription } from "@/lib/translate";
import * as anilist from "./anilist";
import * as fixtures from "./fixtures";
import type { HomeCatalog, MediaDetail, MediaSummary } from "./types";

/**
 * Punto de entrada del catálogo. Toda la app consume estas funciones y no
 * sabe si los datos vienen de AniList o de los datos de ejemplo.
 */
const useFixtures = serverConfig.catalogSource === "fixtures";
const source = useFixtures ? fixtures : anilist;

/** Las sinopsis de AniList están en inglés: se buscan en español en TMDB o se traducen. */
async function localize<T extends MediaSummary>(media: T): Promise<T> {
  if (!media.description) return media;
  if (useFixtures) return { ...media, descriptionLang: "es", descriptionSource: "local" };
  const { text, source } = await spanishDescription({ ...media, description: media.description });
  return { ...media, description: text, descriptionLang: source === "anilist" ? "en" : "es", descriptionSource: source };
}

const HERO_SLIDES = 6;

export async function getHome(): Promise<HomeCatalog> {
  const home = await source.getHome();
  // Solo se traducen las diapositivas del hero (las únicas que muestran sinopsis).
  const hero = await Promise.all(home.trending.slice(0, HERO_SLIDES).map(localize));
  return { ...home, trending: [...hero, ...home.trending.slice(HERO_SLIDES)] };
}

export async function getMediaDetail(id: number): Promise<MediaDetail | null> {
  const media = await source.getMediaDetail(id);
  return media ? localize(media) : null;
}

export const searchMedia = source.searchMedia;
export const getSuggestions = source.getSuggestions;
export const getSchedule = source.getSchedule;
export { CatalogError } from "./anilist";
export type * from "./types";
