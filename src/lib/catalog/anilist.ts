import "server-only";
import { cached } from "./cache";
import { normalizeDetail, normalizeSummary } from "./normalize";
import { currentSeason } from "./season";
import type { HomeCatalog, MediaDetail, MediaSummary, Paginated, ScheduleEntry, SearchFilters } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any -- respuesta GraphQL sin tipar */

const ENDPOINT = "https://graphql.anilist.co";
const TTL_LIST = 30 * 60 * 1000;
const TTL_DETAIL = 60 * 60 * 1000;
const TTL_SCHEDULE = 15 * 60 * 1000;

export class CatalogError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = "CatalogError";
  }
}

async function gql<T = any>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 429) throw new CatalogError("Límite de peticiones de AniList alcanzado", 429);
  if (!res.ok && res.status !== 404) throw new CatalogError(`AniList respondió ${res.status}`, res.status);
  const json = await res.json();
  if (json.errors?.length && !json.data) {
    const status = json.errors[0]?.status;
    if (status === 404) return { Media: null } as T;
    throw new CatalogError(json.errors[0]?.message ?? "Error de AniList", status);
  }
  return json.data as T;
}

const SUMMARY = `
  fragment Summary on Media {
    id
    title { romaji english native }
    coverImage { large extraLarge color }
    bannerImage
    format status episodes duration season seasonYear averageScore meanScore genres isAdult
    nextAiringEpisode { episode airingAt }
  }
`;

const pageBlock = (alias: string, args: string, extra = "") => `
  ${alias}: Page(page: 1, perPage: 20) {
    media(type: ANIME, isAdult: false, ${args}) { ...Summary ${extra} }
  }
`;

function list(raw: any): MediaSummary[] {
  return (raw?.media ?? []).filter((m: any) => !m.isAdult).map(normalizeSummary);
}

/** Toda la portada en UNA sola petición (alias GraphQL) para respetar el rate-limit. */
export function getHome(): Promise<HomeCatalog> {
  const { season, year } = currentSeason();
  return cached(`home:${season}:${year}`, TTL_LIST, async () => {
    const data = await gql(
      `${SUMMARY}
      query ($season: MediaSeason, $year: Int) {
        ${pageBlock("trending", "sort: [TRENDING_DESC, POPULARITY_DESC]", "description(asHtml: false)")}
        ${pageBlock("season", "season: $season, seasonYear: $year, sort: [POPULARITY_DESC]")}
        ${pageBlock("popular", "sort: [POPULARITY_DESC]")}
        ${pageBlock("upcoming", "status: NOT_YET_RELEASED, sort: [POPULARITY_DESC]")}
        ${pageBlock("topRated", "sort: [SCORE_DESC], format_in: [TV, MOVIE, ONA]")}
      }`,
      { season, year },
    );
    return {
      trending: list(data.trending),
      season: list(data.season),
      popular: list(data.popular),
      upcoming: list(data.upcoming),
      topRated: list(data.topRated),
      seasonLabel: { season, year },
    };
  });
}

export function getMediaDetail(id: number): Promise<MediaDetail | null> {
  return cached(`media:${id}`, TTL_DETAIL, async () => {
    const data = await gql(
      `${SUMMARY}
      query ($id: Int) {
        Media(id: $id, type: ANIME) {
          ...Summary
          idMal description(asHtml: false) synonyms source
          startDate { year month day }
          studios(isMain: true) { nodes { name } }
          trailer { id site }
          externalLinks { site url type language icon color }
          tags { name isMediaSpoiler isAdult }
          relations { edges { relationType node { ...Summary type } } }
          recommendations(perPage: 12, sort: [RATING_DESC]) { nodes { mediaRecommendation { ...Summary } } }
        }
      }`,
      { id },
    );
    if (!data?.Media || data.Media.isAdult) return null;
    return normalizeDetail(data.Media);
  });
}

export function searchMedia(filters: SearchFilters): Promise<Paginated<MediaSummary>> {
  const page = Math.max(1, filters.page ?? 1);
  const vars: Record<string, unknown> = {
    page,
    sort: [filters.sort || (filters.q ? "SEARCH_MATCH" : "POPULARITY_DESC")],
  };
  if (filters.q) vars.search = filters.q;
  if (filters.genre) vars.genre = filters.genre;
  if (filters.format) vars.format = filters.format;
  if (filters.status) vars.status = filters.status;
  if (filters.season) vars.season = filters.season;
  if (filters.year) vars.year = filters.year;

  return cached(`search:${JSON.stringify(vars)}`, TTL_LIST, async () => {
    const data = await gql(
      `${SUMMARY}
      query ($page: Int, $sort: [MediaSort], $search: String, $genre: String, $format: MediaFormat,
             $status: MediaStatus, $season: MediaSeason, $year: Int) {
        Page(page: $page, perPage: 24) {
          pageInfo { total hasNextPage currentPage }
          media(type: ANIME, isAdult: false, sort: $sort, search: $search, genre: $genre, format: $format,
                status: $status, season: $season, seasonYear: $year) { ...Summary }
        }
      }`,
      vars,
    );
    return {
      page: data.Page?.pageInfo?.currentPage ?? page,
      hasNextPage: Boolean(data.Page?.pageInfo?.hasNextPage),
      total: data.Page?.pageInfo?.total ?? 0,
      results: list(data.Page),
    };
  });
}

export function getSuggestions(q: string): Promise<MediaSummary[]> {
  const query = q.trim().slice(0, 80);
  if (query.length < 2) return Promise.resolve([]);
  return cached(`suggest:${query.toLowerCase()}`, TTL_LIST, async () => {
    const data = await gql(
      `${SUMMARY}
      query ($q: String) { Page(page: 1, perPage: 8) { media(type: ANIME, isAdult: false, search: $q, sort: [SEARCH_MATCH]) { ...Summary } } }`,
      { q: query },
    );
    return list(data.Page);
  });
}

/** Emisiones entre dos instantes (segundos UNIX). */
export function getSchedule(fromSec: number, toSec: number): Promise<ScheduleEntry[]> {
  return cached(`schedule:${fromSec}:${toSec}`, TTL_SCHEDULE, async () => {
    const out: ScheduleEntry[] = [];
    for (let page = 1; page <= 4; page++) {
      const data = await gql(
        `${SUMMARY}
        query ($from: Int, $to: Int, $page: Int) {
          Page(page: $page, perPage: 50) {
            pageInfo { hasNextPage }
            airingSchedules(airingAt_greater: $from, airingAt_lesser: $to, sort: [TIME]) {
              airingAt episode media { ...Summary }
            }
          }
        }`,
        { from: fromSec, to: toSec, page },
      );
      for (const s of data.Page?.airingSchedules ?? []) {
        if (s.media && !s.media.isAdult) {
          out.push({ airingAt: s.airingAt, episode: s.episode, media: normalizeSummary(s.media) });
        }
      }
      if (!data.Page?.pageInfo?.hasNextPage) break;
    }
    return out;
  });
}
