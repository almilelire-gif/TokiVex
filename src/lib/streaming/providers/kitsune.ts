import "server-only";
import type { EpisodeAvailability, StreamProvider, StreamSource } from "../types";

const BASE = (process.env.TOKIVEX_KITSUNE_BASE_URL ?? "https://kitsunee.moe/api").replace(/\/$/, "");

const LANGS: Record<string, string> = {
  en: "en", eng: "en", es: "es-ES", spa: "es-ES", "es-es": "es-ES", "es-419": "es-419",
  pt: "pt-BR", fr: "fr", de: "de", it: "it", ru: "ru", ar: "ar", ja: "ja", ko: "ko", zh: "zh",
};

type Sub = { url?: string; file?: string; label?: string; srclang?: string; default?: boolean };

type Watch = {
  audio: "sub" | "dub";
  streams: { url: string; type?: string; referer?: string; priority?: number; subtitles?: Sub[] }[];
  subtitles?: Sub[];
  headers?: { Referer?: string };
  intro?: { start: number; end: number };
  outro?: { start: number; end: number };
};

type Episodes = Record<string, { episodes?: { sub?: { number: number }[]; dub?: { number: number }[] } }>;

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${BASE}${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      headers: { Accept: "application/json" },
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

function proxy(url: string, referer?: string): string {
  const params = new URLSearchParams({ u: url });
  if (referer) params.set("r", referer);
  return `/api/proxy?${params.toString()}`;
}

function interval(iv?: { start: number; end: number }): [number, number] | undefined {
  if (!iv) return undefined;
  const start = Math.floor(Number(iv.start));
  const end = Math.floor(Number(iv.end));
  return Number.isFinite(start) && Number.isFinite(end) && end > start + 3 ? [start, end] : undefined;
}

function make(id: string, name: string): StreamProvider {
  return {
    id: `kitsune-${id}`,
    name,

    async availability(animeId): Promise<EpisodeAvailability> {
      const all = await getJson<Episodes>(`/episodes/${animeId}`);
      const block = all?.[id];
      const numbers = [...(block?.episodes?.sub ?? []), ...(block?.episodes?.dub ?? [])].map((e) => e.number);
      return numbers.length
        ? { kind: "list", episodes: [...new Set(numbers)].sort((a, b) => a - b) }
        : { kind: "none" };
    },

    async resolve(animeId, episode): Promise<StreamSource | null> {
      const all = await getJson<Episodes>(`/episodes/${animeId}`);
      const block = all?.[id];

      const audio: "sub" | "dub" = block?.episodes?.sub?.some((e) => e.number === episode) ? "sub" : "dub";
      if (!block?.episodes?.[audio]?.some((e) => e.number === episode)) return null;

      const watch = await getJson<Watch>(`/watch/${id}/${animeId}/${audio}/${id}-${episode}`);
      if (!watch?.streams?.length) return null;

      const referer = watch.headers?.Referer ?? watch.streams[0]?.referer;
      const best = [...watch.streams]
        .filter((s) => s.url && (s.type === "hls" || s.type === "mp4"))
        .sort((a, b) => (b.priority ?? 4) - (a.priority ?? 4))[0];
      if (!best) return null;

      const seen = new Set<string>();
      const subtitles: { lang: string; label: string; url: string; default: boolean }[] = [];

      for (const raw of [...(watch.subtitles ?? []), ...watch.streams.flatMap((s) => s.subtitles ?? [])]) {
        const file = raw.url ?? raw.file;
        if (!file || /thumbnails?/.test(file) || seen.has(file)) continue;
        seen.add(file);

        const lang = LANGS[(raw.srclang ?? raw.label ?? "").toLowerCase()] ?? "und";
        subtitles.push({ lang, label: raw.label?.trim() || lang, url: file, default: Boolean(raw.default) });
      }

      return {
        url: proxy(best.url, best.referer ?? referer),
        type: best.type === "mp4" ? "mp4" : "hls",
        subtitles,
        audioLanguage: audio === "dub" ? "es-ES" : "ja",
        provider: `kitsune-${id}`,
        attribution: `Fuente: ${name} (no oficial).`,
        skip: { intro: interval(watch.intro), outro: interval(watch.outro) },
      };
    },
  };
}

const PROVIDERS: [string, string][] = [
  ["anikoto", "Anikoto"],
  ["reanime", "Reanime"],
  ["animegg", "AnimeGG"],
  ["mkissa", "Mkissa"],
];

export function kitsuneProviders(): StreamProvider[] {
  return PROVIDERS.map(([id, name]) => make(id, name));
}