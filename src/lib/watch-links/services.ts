/**
 * Servicios oficiales de streaming que el usuario puede guardar como
 * "Dónde verlo". TokiVex NO reproduce su contenido: solo enlaza a la ficha
 * oficial, que se abre en el servicio (con su DRM, cuenta y catálogo regional).
 *
 * Si cambias los dominios, actualiza también OFFICIAL_URL_PATTERN en
 * firestore.rules (hay un test que comprueba que coinciden).
 */

export type OfficialServiceId =
  | "crunchyroll"
  | "netflix"
  | "prime-video"
  | "disney-plus"
  | "animebox"
  | "hidive"
  | "pluto-tv"
  | "tivify"
  | "rakuten-tv"
  | "bilibili"
  | "ani-one-asia"
  | "anime-onegai";

export interface OfficialService {
  id: OfficialServiceId;
  name: string;
  /** Dominios aceptados (se admiten subdominios: www., m., etc.). */
  domains: string[];
  /** Si la URL debe empezar por esta ruta (p. ej. un canal de YouTube concreto). Sin distinguir mayúsculas. */
  pathPrefix?: string;
  /** Color de marca para el icono. */
  color: string;
  /** true = el servicio opera en España (el catálogo concreto puede variar). */
  availableInSpain: boolean;
  /** Patrones de nombre de sitio en AniList (externalLinks.site), en minúsculas. */
  anilistSites: string[];
}

export const OFFICIAL_SERVICES: readonly OfficialService[] = [
  { id: "crunchyroll", name: "Crunchyroll", domains: ["crunchyroll.com"], color: "#F47521", availableInSpain: true, anilistSites: ["crunchyroll"] },
  { id: "netflix", name: "Netflix", domains: ["netflix.com"], color: "#E50914", availableInSpain: true, anilistSites: ["netflix"] },
  {
    id: "prime-video",
    name: "Amazon Prime Video",
    domains: ["primevideo.com", "amazon.es", "amazon.com"],
    color: "#1A98FF",
    availableInSpain: true,
    anilistSites: ["amazon prime video", "prime video", "amazon"],
  },
  { id: "disney-plus", name: "Disney+", domains: ["disneyplus.com"], color: "#113CCF", availableInSpain: true, anilistSites: ["disney plus", "disney+"] },
  // AnimeBox: añade aquí su dominio oficial; mientras esté vacío no se pueden guardar enlaces suyos.
  { id: "animebox", name: "AnimeBox", domains: [], color: "#7C3AED", availableInSpain: true, anilistSites: ["animebox", "anime box"] },
  { id: "hidive", name: "HIDIVE", domains: ["hidive.com"], color: "#00AEEF", availableInSpain: true, anilistSites: ["hidive"] },
  { id: "pluto-tv", name: "Pluto TV", domains: ["pluto.tv"], color: "#FFF200", availableInSpain: true, anilistSites: ["pluto tv"] },
  { id: "tivify", name: "Tivify", domains: ["tivify.tv"], color: "#FF3366", availableInSpain: true, anilistSites: ["tivify"] },
  { id: "rakuten-tv", name: "Rakuten TV", domains: ["rakuten.tv"], color: "#BF0000", availableInSpain: true, anilistSites: ["rakuten tv", "rakuten viki"] },
  { id: "bilibili", name: "Bilibili", domains: ["bilibili.tv", "bilibili.com"], color: "#00A1D6", availableInSpain: true, anilistSites: ["bilibili", "bilibili tv"] },
  {
    id: "ani-one-asia",
    name: "Ani-One Asia",
    domains: ["youtube.com"],
    pathPrefix: "/@anioneasia",
    color: "#FF0000",
    availableInSpain: false,
    anilistSites: ["ani-one asia", "ani-one"],
  },
  { id: "anime-onegai", name: "Anime Onegai", domains: ["animeonegai.com"], color: "#FF5A1F", availableInSpain: false, anilistSites: ["anime onegai"] },
];

export const OFFICIAL_SERVICE_IDS = OFFICIAL_SERVICES.map((s) => s.id);
export const MAX_WATCH_LINK_URL = 500;

const byId = new Map(OFFICIAL_SERVICES.map((s) => [s.id, s]));

export function getService(id: string): OfficialService | undefined {
  return byId.get(id as OfficialServiceId);
}

function hostMatches(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

/** Servicio oficial al que pertenece una URL, o null si no es de ninguno. */
export function detectService(rawUrl: string): OfficialService | null {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  const host = url.hostname.toLowerCase();
  for (const s of OFFICIAL_SERVICES) {
    if (!s.domains.some((d) => hostMatches(host, d))) continue;
    if (s.pathPrefix) {
      const path = url.pathname.toLowerCase();
      if (path !== s.pathPrefix && !path.startsWith(`${s.pathPrefix}/`)) continue;
    }
    return s;
  }
  return null;
}

/** Servicio que corresponde a un enlace de AniList (por dominio o, si falla, por nombre de sitio). */
export function serviceForAnilistLink(site: string, url: string): OfficialService | null {
  const byUrl = detectService(url);
  if (byUrl) return byUrl;
  const name = site.trim().toLowerCase();
  return OFFICIAL_SERVICES.find((s) => s.anilistSites.includes(name)) ?? null;
}

/**
 * Expresión regular (RE2) que firestore.rules usa para validar la URL de un
 * servicio. Se genera aquí para comprobar en los tests que las reglas coinciden.
 */
export function ruleUrlPattern(s: OfficialService): string | null {
  if (!s.domains.length) return null;
  const hosts = s.domains.map((d) => d.replace(/\./g, "[.]")).join("|");
  const path = s.pathPrefix ? `/(?i:${s.pathPrefix.slice(1)})([/?].*)?` : "(/.*)?";
  return `^https://([a-z0-9-]+[.])*(${hosts})${path}$`;
}
