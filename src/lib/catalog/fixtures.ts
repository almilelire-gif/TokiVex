import "server-only";
import { FIXTURE_SEEDS, type FixtureSeed } from "./fixtures-data";
import { currentSeason } from "./season";
import type { HomeCatalog, MediaDetail, MediaSummary, Paginated, ScheduleEntry, SearchFilters } from "./types";

function summary(s: FixtureSeed, now = Date.now()): MediaSummary {
  const releasing = s.status === "RELEASING";
  return {
    id: s.id,
    title: s.title,
    titleRomaji: s.title,
    titleNative: s.native,
    cover: `/fixtures/cover-${s.id}.svg`,
    coverLarge: `/fixtures/cover-${s.id}.svg`,
    coverColor: s.color,
    banner: `/fixtures/banner-${s.id}.svg`,
    format: s.format,
    status: s.status,
    episodes: s.episodes,
    duration: s.format === "MOVIE" ? 110 : 24,
    season: s.season,
    seasonYear: s.year,
    score: s.score,
    genres: s.genres,
    nextAiring: releasing
      ? { episode: 7, airingAt: Math.floor(now / 1000) + ((s.id % 7) + 1) * 86400 - 3 * 3600 }
      : null,
    description: s.description,
  };
}

const all = () => FIXTURE_SEEDS.map((s) => summary(s));

export async function getHome(): Promise<HomeCatalog> {
  const items = all();
  return {
    trending: [...items].sort((a, b) => (b.score ?? 0) - (a.score ?? 0)).slice(0, 10),
    season: items.filter((m) => m.status === "RELEASING"),
    popular: [...items].reverse(),
    upcoming: items.filter((m) => m.status === "NOT_YET_RELEASED"),
    topRated: [...items].sort((a, b) => (b.score ?? 0) - (a.score ?? 0)),
    seasonLabel: currentSeason(),
  };
}

export async function getMediaDetail(id: number): Promise<MediaDetail | null> {
  const seed = FIXTURE_SEEDS.find((s) => s.id === id);
  if (!seed) return null;
  const others = all().filter((m) => m.id !== id);
  return {
    ...summary(seed),
    idMal: null,
    description: seed.description,
    synonyms: [],
    studios: [seed.studio],
    source: "ORIGINAL",
    startDate: `${seed.year}-10-01`,
    trailer: null,
    externalLinks: [],
    relations: [],
    recommendations: others.filter((m) => m.genres.some((g) => seed.genres.includes(g))).slice(0, 8),
    tags: [],
  };
}

export async function searchMedia(f: SearchFilters): Promise<Paginated<MediaSummary>> {
  const q = f.q?.toLowerCase();
  const results = all().filter(
    (m) =>
      (!q || m.title.toLowerCase().includes(q)) &&
      (!f.genre || m.genres.includes(f.genre)) &&
      (!f.format || m.format === f.format) &&
      (!f.status || m.status === f.status) &&
      (!f.season || m.season === f.season) &&
      (!f.year || m.seasonYear === f.year),
  );
  return { page: 1, hasNextPage: false, total: results.length, results };
}

export async function getSuggestions(q: string): Promise<MediaSummary[]> {
  return (await searchMedia({ q })).results.slice(0, 8);
}

export async function getSchedule(fromSec: number, toSec: number): Promise<ScheduleEntry[]> {
  const out: ScheduleEntry[] = [];
  const releasing = all().filter((m) => m.status === "RELEASING");
  for (let day = fromSec; day < toSec; day += 86400) {
    releasing.forEach((m, i) => {
      if ((m.id + Math.floor(day / 86400)) % 3 === 0) {
        out.push({ airingAt: day + (14 + i) * 3600 + 30 * 60, episode: 6 + i, media: m });
      }
    });
  }
  return out.sort((a, b) => a.airingAt - b.airingAt);
}
