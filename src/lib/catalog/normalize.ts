import type { ExternalLink, MediaDetail, MediaSummary } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any -- respuesta GraphQL sin tipar */

export function normalizeSummary(raw: any): MediaSummary {
  return {
    id: Number(raw.id),
    title: raw.title?.english || raw.title?.romaji || raw.title?.native || "Sin título",
    titleRomaji: raw.title?.romaji || raw.title?.english || "",
    titleNative: raw.title?.native ?? null,
    cover: raw.coverImage?.large || raw.coverImage?.extraLarge || "",
    coverLarge: raw.coverImage?.extraLarge || raw.coverImage?.large || "",
    coverColor: raw.coverImage?.color ?? null,
    banner: raw.bannerImage ?? null,
    format: raw.format ?? null,
    status: raw.status ?? null,
    episodes: raw.episodes ?? null,
    duration: raw.duration ?? null,
    season: raw.season ?? null,
    seasonYear: raw.seasonYear ?? null,
    score: raw.averageScore ?? raw.meanScore ?? null,
    genres: Array.isArray(raw.genres) ? raw.genres : [],
    nextAiring: raw.nextAiringEpisode
      ? { episode: raw.nextAiringEpisode.episode, airingAt: raw.nextAiringEpisode.airingAt }
      : null,
    ...(typeof raw.description === "string" ? { description: cleanDescription(raw.description) } : {}),
  };
}

/** Convierte la descripción HTML de AniList en texto plano con saltos de párrafo. */
export function cleanDescription(html: string | null | undefined): string {
  if (!html) return "";
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\(Source:[^)]*\)/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function formatDate(d: any): string | null {
  if (!d?.year) return null;
  const mm = d.month ? String(d.month).padStart(2, "0") : "01";
  const dd = d.day ? String(d.day).padStart(2, "0") : "01";
  return `${d.year}-${mm}-${dd}`;
}

export function normalizeDetail(raw: any): MediaDetail {
  const base = normalizeSummary(raw);
  const trailerSite = raw.trailer?.site?.toLowerCase();
  return {
    ...base,
    idMal: raw.idMal ?? null,
    description: cleanDescription(raw.description),
    synonyms: raw.synonyms ?? [],
    studios: (raw.studios?.nodes ?? []).map((s: any) => s.name),
    source: raw.source ?? null,
    startDate: formatDate(raw.startDate),
    trailer:
      raw.trailer?.id && (trailerSite === "youtube" || trailerSite === "dailymotion")
        ? { site: trailerSite, id: raw.trailer.id }
        : null,
    externalLinks: (raw.externalLinks ?? []).map(
      (l: any): ExternalLink => ({
        site: l.site,
        url: l.url,
        type: l.type ?? null,
        language: l.language ?? null,
        icon: l.icon ?? null,
        color: l.color ?? null,
      }),
    ),
    relations: (raw.relations?.edges ?? [])
      .filter((e: any) => e.node?.type === "ANIME" && !e.node?.isAdult)
      .map((e: any) => ({ relationType: e.relationType, media: normalizeSummary(e.node) })),
    recommendations: (raw.recommendations?.nodes ?? [])
      .map((n: any) => n.mediaRecommendation)
      .filter((m: any) => m && !m.isAdult)
      .map(normalizeSummary),
    tags: (raw.tags ?? []).filter((t: any) => !t.isMediaSpoiler && !t.isAdult).slice(0, 8).map((t: any) => t.name),
  };
}

/** Enlaces de plataformas oficiales de streaming (para "Dónde verlo legalmente"). */
export function legalStreamingLinks(detail: MediaDetail): ExternalLink[] {
  const seen = new Set<string>();
  return detail.externalLinks
    .filter((l) => l.type === "STREAMING")
    .filter((l) => {
      const key = l.site.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}
