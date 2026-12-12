/**
 * Sinopsis en español escritas por personas desde TMDB (The Movie Database).
 * API gratuita y sin cuota mensual (solo un límite de peticiones por segundo).
 *
 * AniList y TMDB no comparten identificadores, así que se busca por título y
 * solo se acepta un resultado si el título coincide de forma exacta (tras
 * normalizar) y es animación: mejor sin sinopsis que con la de otra serie.
 */

export interface TmdbMediaInput {
  title: string;
  titleRomaji: string;
  titleNative: string | null;
  format: string | null;
  seasonYear: number | null;
}

export interface TmdbCandidate {
  id: number;
  name?: string;
  title?: string;
  original_name?: string;
  original_title?: string;
  original_language?: string;
  genre_ids?: number[];
  overview?: string;
  first_air_date?: string;
  release_date?: string;
}

const ANIMATION_GENRE = 16;

/** Quita marcas de temporada/parte y puntuación para comparar títulos. */
export function normalizeTitle(raw: string): string {
  return raw
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\b(season|part|cour)\s*\d+\b/g, "")
    .replace(/\b\d+(st|nd|rd|th)\s+season\b/g, "")
    .replace(/(第[0-9０-９一二三四五六七八九十]+期|シーズン\s*\d+)/g, "")
    .replace(/[\s\p{P}\p{S}]+/gu, "")
    .trim();
}

/** Título "limpio" para la búsqueda (sin "Season 2", "2nd Season"…). */
export function searchTitle(raw: string): string {
  return raw
    .replace(/\b(season|part|cour)\s*\d+\b/gi, "")
    .replace(/\b\d+(st|nd|rd|th)\s+season\b/gi, "")
    .replace(/(第[0-9０-９一二三四五六七八九十]+期|シーズン\s*\d+)/g, "")
    .replace(/[:\-–]\s*$/, "")
    .trim();
}

export function pickBestMatch(candidates: TmdbCandidate[], media: TmdbMediaInput): TmdbCandidate | null {
  const wanted = new Set([media.title, media.titleRomaji, media.titleNative].filter(Boolean).map((t) => normalizeTitle(t!)));
  wanted.delete("");
  let best: { c: TmdbCandidate; score: number } | null = null;
  for (const c of candidates) {
    if (!c.overview?.trim()) continue;
    if (!c.genre_ids?.includes(ANIMATION_GENRE)) continue;
    const names = [c.name, c.title, c.original_name, c.original_title].filter(Boolean).map((t) => normalizeTitle(t!));
    if (!names.some((n) => wanted.has(n))) continue; // coincidencia exacta obligatoria
    let score = 10;
    if (c.original_language === "ja") score += 5;
    const year = Number((c.first_air_date || c.release_date || "").slice(0, 4));
    if (media.seasonYear && year) score -= Math.min(5, Math.abs(media.seasonYear - year));
    if (!best || score > best.score) best = { c, score };
  }
  return best?.c ?? null;
}

type FetchLike = typeof fetch;

export function tmdbClient(credential: string, fetchImpl: FetchLike = fetch) {
  // Admite la clave v3 (api_key) o el token de lectura v4 (JWT, empieza por "eyJ").
  const isToken = credential.startsWith("eyJ");

  async function search(kind: "tv" | "movie", query: string): Promise<TmdbCandidate[]> {
    const url = new URL(`https://api.themoviedb.org/3/search/${kind}`);
    url.searchParams.set("query", query);
    url.searchParams.set("language", "es-ES");
    url.searchParams.set("include_adult", "false");
    if (!isToken) url.searchParams.set("api_key", credential);
    const res = await fetchImpl(url, {
      headers: { Accept: "application/json", ...(isToken ? { Authorization: `Bearer ${credential}` } : {}) },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`TMDB respondió ${res.status}`);
    const json = (await res.json()) as { results?: TmdbCandidate[] };
    return json.results ?? [];
  }

  return {
    /** Devuelve la sinopsis en español de España o null si no hay coincidencia fiable. */
    async spanishOverview(media: TmdbMediaInput): Promise<string | null> {
      const kind = media.format === "MOVIE" ? "movie" : "tv";
      const queries = [...new Set([media.titleNative, media.titleRomaji, media.title].filter(Boolean).map((t) => searchTitle(t!)))].filter(Boolean);
      for (const q of queries) {
        const match = pickBestMatch(await search(kind, q), media);
        if (match?.overview) return match.overview.trim();
      }
      return null;
    },
  };
}
