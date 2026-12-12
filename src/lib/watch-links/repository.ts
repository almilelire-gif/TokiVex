import type { KeyValueStorage } from "@/lib/data/local-repository";
import type { ExternalLink } from "@/lib/catalog/types";
import {
  MAX_WATCH_LINK_URL,
  detectService,
  getService,
  serviceForAnilistLink,
  type OfficialService,
  type OfficialServiceId,
} from "./services";

/** Enlace oficial guardado por el usuario: uno por servicio y serie. */
export interface SavedWatchLink {
  animeId: number;
  serviceId: OfficialServiceId;
  url: string;
  addedAt: number;
}

export interface WatchLinkRepository {
  readonly kind: "local" | "firestore";
  list(animeId: number): Promise<SavedWatchLink[]>;
  /** Detecta el servicio por la URL; si ya había uno de ese servicio, lo sustituye. */
  save(animeId: number, url: string): Promise<SavedWatchLink>;
  remove(animeId: number, serviceId: OfficialServiceId): Promise<void>;
}

/** Valida y limpia un enlace antes de guardarlo (mismas reglas que firestore.rules). */
export function normalizeWatchLink(animeId: number, rawUrl: string): { serviceId: OfficialServiceId; url: string } {
  if (!Number.isInteger(animeId) || animeId <= 0) throw new Error("Serie no válida.");
  const trimmed = rawUrl.trim();
  if (!trimmed) throw new Error("Pega el enlace de la serie.");
  if (trimmed.length > MAX_WATCH_LINK_URL) throw new Error("El enlace es demasiado largo.");
  const service = detectService(trimmed);
  if (!service) throw new Error("Solo se admiten enlaces https de los servicios oficiales de la lista.");
  const url = new URL(trimmed);
  url.hash = "";
  return { serviceId: service.id, url: url.toString() };
}

export function sortLinks(links: SavedWatchLink[]): SavedWatchLink[] {
  return [...links].sort((a, b) => a.addedAt - b.addedAt);
}

/** Enlaces guardados sin cuenta: solo en este dispositivo. Se suben a Firestore al iniciar sesión. */
export class LocalWatchLinkRepository implements WatchLinkRepository {
  readonly kind = "local" as const;
  private key = "tokivex:v1:watch-links";

  constructor(private storage: KeyValueStorage) {}

  private read(): Record<string, SavedWatchLink> {
    try {
      const raw = this.storage.getItem(this.key);
      return raw ? (JSON.parse(raw) as Record<string, SavedWatchLink>) : {};
    } catch {
      return {};
    }
  }

  private write(all: Record<string, SavedWatchLink>) {
    this.storage.setItem(this.key, JSON.stringify(all));
  }

  all(): SavedWatchLink[] {
    return Object.values(this.read());
  }

  reset() {
    this.storage.removeItem(this.key);
  }

  async list(animeId: number) {
    return sortLinks(this.all().filter((l) => l.animeId === animeId));
  }

  async save(animeId: number, rawUrl: string) {
    const { serviceId, url } = normalizeWatchLink(animeId, rawUrl);
    const all = this.read();
    const link: SavedWatchLink = { animeId, serviceId, url, addedAt: Date.now() };
    all[`${animeId}_${serviceId}`] = link;
    this.write(all);
    return link;
  }

  async remove(animeId: number, serviceId: OfficialServiceId) {
    const all = this.read();
    delete all[`${animeId}_${serviceId}`];
    this.write(all);
  }
}

export interface WatchOption {
  service: OfficialService;
  url: string;
  /** "anilist" = enlace público de AniList; "saved" = guardado por el usuario. */
  source: "anilist" | "saved";
}

/**
 * Une los enlaces de AniList con los guardados por el usuario: uno por
 * servicio, gana el guardado. Los servicios que operan en España van primero.
 * Los enlaces de AniList de servicios fuera de la lista se descartan.
 */
export function mergeWatchOptions(anilist: Pick<ExternalLink, "site" | "url">[], saved: SavedWatchLink[]): WatchOption[] {
  const out = new Map<OfficialServiceId, WatchOption>();
  for (const l of anilist) {
    const service = serviceForAnilistLink(l.site, l.url);
    if (service && !out.has(service.id)) out.set(service.id, { service, url: l.url, source: "anilist" });
  }
  for (const l of saved) {
    const service = getService(l.serviceId);
    if (service) out.set(service.id, { service, url: l.url, source: "saved" });
  }
  return [...out.values()].sort((a, b) => Number(b.service.availableInSpain) - Number(a.service.availableInSpain));
}
