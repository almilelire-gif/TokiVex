import { madridDayKey } from "@/lib/i18n/format";

/**
 * Temporada de anime actual según el calendario de AniList:
 * invierno = dic–feb (diciembre cuenta para el año siguiente), primavera = mar–may,
 * verano = jun–ago, otoño = sep–nov. Calculada con la fecha de Madrid.
 */
export function currentSeason(now: Date = new Date()): { season: string; year: number } {
  const [y, m] = madridDayKey(now).split("-").map(Number) as [number, number];
  if (m === 12) return { season: "WINTER", year: y + 1 };
  if (m <= 2) return { season: "WINTER", year: y };
  if (m <= 5) return { season: "SPRING", year: y };
  if (m <= 8) return { season: "SUMMER", year: y };
  return { season: "FALL", year: y };
}
