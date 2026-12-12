import type { MediaSummary } from "./types";

/** Número de episodios ya emitidos (los que pueden listarse). */
export function releasedEpisodes(m: Pick<MediaSummary, "status" | "episodes" | "nextAiring" | "format">): number {
  if (m.status === "NOT_YET_RELEASED") return 0;
  if (m.nextAiring) {
    const aired = m.nextAiring.episode - 1;
    return m.episodes ? Math.min(m.episodes, aired) : aired;
  }
  if (m.episodes) return m.episodes;
  return m.format === "MOVIE" ? 1 : 0;
}
