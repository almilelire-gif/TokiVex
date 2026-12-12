/** Modelos de catálogo normalizados (independientes de AniList). */

export interface MediaSummary {
  id: number;
  /** Título preferente para España: inglés si existe; si no, romaji. */
  title: string;
  titleRomaji: string;
  titleNative: string | null;
  cover: string;
  coverLarge: string;
  coverColor: string | null;
  banner: string | null;
  format: string | null;
  status: string | null;
  episodes: number | null;
  duration: number | null;
  season: string | null;
  seasonYear: number | null;
  score: number | null;
  genres: string[];
  nextAiring: { episode: number; airingAt: number } | null;
  /** Solo en algunos listados (p. ej. destacados de portada). */
  description?: string;
  /** Idioma de `description`: "en" (original de AniList) o "es" (traducida o propia). */
  descriptionLang?: "es" | "en";
  /** Origen de la sinopsis: AniList (original), TMDB (español) o traducción automática. */
  descriptionSource?: "anilist" | "tmdb" | "machine" | "local";
}

export interface ExternalLink {
  site: string;
  url: string;
  type: string | null;
  language: string | null;
  icon: string | null;
  color: string | null;
}

export interface MediaDetail extends MediaSummary {
  idMal: number | null;
  description: string;
  synonyms: string[];
  studios: string[];
  source: string | null;
  startDate: string | null;
  trailer: { site: "youtube" | "dailymotion"; id: string } | null;
  externalLinks: ExternalLink[];
  relations: { relationType: string; media: MediaSummary }[];
  recommendations: MediaSummary[];
  tags: string[];
}

export interface ScheduleEntry {
  airingAt: number;
  episode: number;
  media: MediaSummary;
}

export interface Paginated<T> {
  page: number;
  hasNextPage: boolean;
  total: number;
  results: T[];
}

export interface HomeCatalog {
  trending: MediaSummary[];
  season: MediaSummary[];
  popular: MediaSummary[];
  upcoming: MediaSummary[];
  topRated: MediaSummary[];
  seasonLabel: { season: string; year: number };
}

export interface SearchFilters {
  q?: string;
  genre?: string;
  format?: string;
  status?: string;
  season?: string;
  year?: number;
  sort?: string;
  page?: number;
}
