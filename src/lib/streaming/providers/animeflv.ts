import "server-only";
import type { EpisodeAvailability, StreamProvider, StreamSource } from "../types";

const BASE = (process.env.TOKIVEX_CONSUMET_BASE_URL ?? "https://api.consumet.org").replace(/\/$/, "");

type SearchHit = { id: string; title?: Record<string, string> };
type Info = { episodes?: { id: string; number: number }[] };
type Watch = {
  sources?: { url: string; isM3U8?: boolean; quality?: string }[];
  subtitles?: { url: string; lang?: string }[];
  headers?: Record<string, string>;
};

const matches = new Map<number, { at: number; id: string }>();
const TTL = 6 * 60 * 60 * 1000;

async function json<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${BASE}${path}`, { cache: "no-store", signal: AbortSignal.timeout(10000) });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

async function titles(anilistId: number): Promise<string[]> {
  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        query: "query($id:Int){Media(id:$id){title{romaji english native} synonyms}}",
        variables: { id: anilistId },
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      data?: { Media?: { title?: Record<string, string>; synonyms?: string[] } };
    };
    const media = data.data?.Media;
    return [...Object.values(media?.title ?? {}), ...(media?.synonyms ?? [])].filter(Boolean);
  } catch {
    return [];
  }
}

const norm = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

async function match(anilistId: number): Promise<string | null> {
  const hit = matches.get(anilistId);
  if (hit && Date.now() - hit.at < TTL) return hit.id;

  const wanted = (await titles(anilistId)).map(norm).filter((t) => t.length >= 4);
  if (!wanted.length) return null;

  for (const query of wanted.slice(0, 3)) {
    const found = await json<{ results?: SearchHit[] }>(`/anime/animeflv/${encodeURIComponent(query)}`);
    const best = found?.results
      ?.map((r) => ({
        id: r.id,
        score: Math.max(
          ...wanted.map((w) => {
            const candidate = norm(r.title?.romaji ?? r.title?.english ?? "");
            if (!candidate) return 0;
            return candidate === w ? 3 : candidate.includes(w) || w.includes(candidate) ? 2 : 0;
          }),
        ),
      }))
      .sort((a, b) => b.score - a.score)[0];

    if (best && best.score >= 2) {
      matches.set(anilistId, { at: Date.now(), id: best.id });
      return best.id;
    }
  }
  return null;
}

export const animeflvProvider: StreamProvider = {
  id: "animeflv",
  name: "AnimeFLV",

  async availability(animeId): Promise<EpisodeAvailability> {
    const id = await match(animeId);
    if (!id) return { kind: "none" };
    const info = await json<Info>(`/anime/animeflv/info?id=${encodeURIComponent(id)}`);
    const numbers = (info?.episodes ?? []).map((e) => e.number);
    return numbers.length ? { kind: "list", episodes: numbers.sort((a, b) => a - b) } : { kind: "none" };
  },

  async resolve(animeId, episode): Promise<StreamSource | null> {
    const id = await match(animeId);
    if (!id) return null;

    const info = await json<Info>(`/anime/animeflv/info?id=${encodeURIComponent(id)}`);
    const target = info?.episodes?.find((e) => e.number === episode);
    if (!target) return null;

    const watch = await json<Watch>(`/anime/animeflv/watch?episodeId=${encodeURIComponent(target.id)}`);
    const best = watch?.sources
      ?.filter((s) => s.isM3U8 && s.url)
      .sort((a, b) => Number(b.quality ?? 0) - Number(a.quality ?? 0))[0];
    if (!best) return null;

    const subtitles = (watch?.subtitles ?? [])
      .filter((s) => s.url)
      .map((s) => ({
        lang: /^es/i.test(s.lang ?? "") ? "es-ES" : "en",
        label: /^es/i.test(s.lang ?? "") ? "Español (España)" : "Inglés",
        url: s.url,
        default: /^es/i.test(s.lang ?? ""),
      }));

    const params = new URLSearchParams({ u: best.url });
    const referer = watch?.headers?.Referer;
    if (referer) params.set("r", referer);

    return {
      url: `/api/proxy?${params.toString()}`,
      type: "hls",
      subtitles,
      audioLanguage: "ja",
      provider: "animeflv",
      attribution: "Fuente: AnimeFLV (no oficial).",
    };
  },
};