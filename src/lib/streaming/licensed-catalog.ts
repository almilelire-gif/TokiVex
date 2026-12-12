import "server-only";
import { serverConfig } from "@/lib/config";
import bundled from "@/data/licensed-streams.json";
import type { EpisodeAvailability, StreamProvider, StreamSource, SubtitleTrack } from "./types";

/** Entrada del catálogo de emisiones con licencia (ver src/data/licensed-streams.example.json). */
export interface LicensedEntry {
  anilistId: number;
  episode: number;
  url: string;
  type?: "hls" | "mp4";
  audioLanguage?: string;
  attribution?: string;
  subtitles?: SubtitleTrack[];
  skip?: StreamSource["skip"];
  poster?: string;
}

export function isValidEntry(e: unknown): e is LicensedEntry {
  if (!e || typeof e !== "object") return false;
  const x = e as Record<string, unknown>;
  return (
    Number.isInteger(x.anilistId) &&
    Number.isInteger(x.episode) &&
    typeof x.url === "string" &&
    /^https:\/\//.test(x.url)
  );
}

let remoteCache: { at: number; entries: LicensedEntry[] } | null = null;

async function loadEntries(): Promise<LicensedEntry[]> {
  const local = (bundled as unknown[]).filter(isValidEntry);
  if (!serverConfig.licensedCatalogUrl) return local;

  if (remoteCache && Date.now() - remoteCache.at < 5 * 60 * 1000) return [...local, ...remoteCache.entries];
  try {
    const res = await fetch(serverConfig.licensedCatalogUrl, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(String(res.status));
    const json = await res.json();
    const entries = (Array.isArray(json) ? json : []).filter(isValidEntry);
    remoteCache = { at: Date.now(), entries };
  } catch (err) {
    console.error("[TokiVex] No se pudo cargar el catálogo de emisiones remoto:", err);
  }
  return [...local, ...(remoteCache?.entries ?? [])];
}

export const licensedCatalogProvider: StreamProvider = {
  id: "licensed",
  name: "Catálogo TokiVex",
  async availability(animeId): Promise<EpisodeAvailability> {
    const eps = (await loadEntries()).filter((e) => e.anilistId === animeId).map((e) => e.episode);
    return eps.length ? { kind: "list", episodes: [...new Set(eps)].sort((a, b) => a - b) } : { kind: "none" };
  },
  async resolve(animeId, episode) {
    const e = (await loadEntries()).find((x) => x.anilistId === animeId && x.episode === episode);
    if (!e) return null;
    return {
      url: e.url,
      type: e.type ?? (e.url.includes(".m3u8") ? "hls" : "mp4"),
      subtitles: e.subtitles ?? [],
      audioLanguage: e.audioLanguage ?? "ja",
      provider: this.id,
      attribution: e.attribution ?? "Emitido bajo licencia.",
      poster: e.poster,
      skip: e.skip,
    };
  },
};
