import "server-only";
import { licensedCatalogProvider } from "./licensed-catalog";
import type { EpisodeAvailability, StreamProvider, StreamSource } from "./types";

/**
 * Registro de proveedores, por orden de prioridad.
 *
 * Ahora mismo no hay ninguno con vídeo: el catálogo con licencia está vacío
 * (src/data/licensed-streams.json), así que ningún episodio se reproduce y
 * la página del episodio muestra el tráiler y "Dónde verlo".
 *
 * Para añadir un proveedor (tu CDN, Mux, Cloudflare Stream, un catálogo en
 * Firestore…) implementa `StreamProvider` en esta carpeta y añádelo a la lista.
 */
function providers(): StreamProvider[] {
  return [licensedCatalogProvider];
}

export async function resolveStream(animeId: number, episode: number): Promise<StreamSource | null> {
  for (const p of providers()) {
    try {
      const src = await p.resolve(animeId, episode);
      if (src) return src;
    } catch (err) {
      console.error(`[TokiVex] Proveedor ${p.id} falló:`, err);
    }
  }
  return null;
}

/** Combina la disponibilidad de todos los proveedores. */
export async function episodeAvailability(animeId: number): Promise<EpisodeAvailability> {
  const set = new Set<number>();
  for (const p of providers()) {
    const a = await p.availability(animeId).catch((): EpisodeAvailability => ({ kind: "none" }));
    if (a.kind === "all") return a;
    if (a.kind === "list") a.episodes.forEach((e) => set.add(e));
  }
  return set.size ? { kind: "list", episodes: [...set].sort((a, b) => a - b) } : { kind: "none" };
}

export function isEpisodeAvailable(a: EpisodeAvailability, ep: number): boolean {
  return a.kind === "all" || (a.kind === "list" && a.episodes.includes(ep));
}

export type { EpisodeAvailability, StreamSource } from "./types";
