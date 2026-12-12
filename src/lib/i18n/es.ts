/**
 * Textos y traducciones de la interfaz en español de España.
 * AniList devuelve enumerados en inglés (géneros, formatos, estados…):
 * aquí se traducen para mostrarlos al usuario.
 */

export const GENRES_ES: Record<string, string> = {
  Action: "Acción",
  Adventure: "Aventura",
  Comedy: "Comedia",
  Drama: "Drama",
  Ecchi: "Ecchi",
  Fantasy: "Fantasía",
  Horror: "Terror",
  "Mahou Shoujo": "Chicas mágicas",
  Mecha: "Mecha",
  Music: "Música",
  Mystery: "Misterio",
  Psychological: "Psicológico",
  Romance: "Romance",
  "Sci-Fi": "Ciencia ficción",
  "Slice of Life": "Recuentos de la vida",
  Sports: "Deportes",
  Supernatural: "Sobrenatural",
  Thriller: "Suspense",
};

/** Géneros que se ofrecen en los filtros (sin contenido para adultos). */
export const FILTER_GENRES = Object.keys(GENRES_ES).filter((g) => g !== "Ecchi");

export const FORMATS_ES: Record<string, string> = {
  TV: "Serie",
  TV_SHORT: "Serie corta",
  MOVIE: "Película",
  SPECIAL: "Especial",
  OVA: "OVA",
  ONA: "ONA",
  MUSIC: "Vídeo musical",
};

export const STATUS_ES: Record<string, string> = {
  FINISHED: "Finalizado",
  RELEASING: "En emisión",
  NOT_YET_RELEASED: "Próximamente",
  CANCELLED: "Cancelado",
  HIATUS: "En pausa",
};

export const SEASONS_ES: Record<string, string> = {
  WINTER: "Invierno",
  SPRING: "Primavera",
  SUMMER: "Verano",
  FALL: "Otoño",
};

export const SOURCE_ES: Record<string, string> = {
  ORIGINAL: "Original",
  MANGA: "Manga",
  LIGHT_NOVEL: "Novela ligera",
  VISUAL_NOVEL: "Novela visual",
  VIDEO_GAME: "Videojuego",
  NOVEL: "Novela",
  WEB_NOVEL: "Novela web",
  WEB_MANGA: "Webtoon",
  OTHER: "Otro",
};

export const RELATION_ES: Record<string, string> = {
  SEQUEL: "Secuela",
  PREQUEL: "Precuela",
  SIDE_STORY: "Historia paralela",
  SPIN_OFF: "Spin-off",
  ALTERNATIVE: "Versión alternativa",
  PARENT: "Historia principal",
  SUMMARY: "Resumen",
  ADAPTATION: "Adaptación",
  CHARACTER: "Personajes",
  OTHER: "Relacionado",
  SOURCE: "Obra original",
  COMPILATION: "Recopilación",
  CONTAINS: "Contiene",
};

export const SORTS_ES = {
  POPULARITY_DESC: "Más populares",
  TRENDING_DESC: "Tendencias",
  SCORE_DESC: "Mejor valorados",
  START_DATE_DESC: "Más recientes",
  TITLE_ROMAJI: "Título (A-Z)",
} as const;

export type SortKey = keyof typeof SORTS_ES;

export const WATCH_STATUS_ES = {
  planned: "Pendiente",
  watching: "Viendo",
  completed: "Completado",
  dropped: "Abandonado",
} as const;

export const SUBTITLE_LANGS_ES = {
  "es-ES": "Español (España)",
  "es-419": "Español (Latinoamérica)",
  en: "Inglés",
  off: "Desactivados",
} as const;

export const AUDIO_LANGS_ES = {
  ja: "Japonés (V.O.)",
  "es-ES": "Español (España)",
  "es-419": "Español (Latinoamérica)",
  en: "Inglés",
} as const;

export function t<T extends Record<string, string>>(dict: T, key: string | null | undefined, fallback = "—"): string {
  if (!key) return fallback;
  return (dict as Record<string, string>)[key] ?? key.replaceAll("_", " ").toLowerCase();
}
