import { describe, expect, it } from "vitest";
import { formatDuration, formatTime, madridDayKey, madridOffsetMinutes, startOfMadridDay } from "@/lib/i18n/format";
import { currentSeason } from "@/lib/catalog/season";
import { cleanDescription, normalizeSummary } from "@/lib/catalog/normalize";
import { releasedEpisodes } from "@/lib/catalog/episodes";
import { GENRES_ES, t } from "@/lib/i18n/es";

describe("zona horaria Europe/Madrid", () => {
  it("aplica horario de invierno (UTC+1) y de verano (UTC+2)", () => {
    expect(madridOffsetMinutes(new Date("2026-01-15T12:00:00Z"))).toBe(60);
    expect(madridOffsetMinutes(new Date("2026-07-15T12:00:00Z"))).toBe(120);
    expect(formatTime(new Date("2026-07-15T16:30:00Z"))).toBe("18:30");
  });

  it("agrupa por día peninsular aunque en UTC sea otro día", () => {
    expect(madridDayKey(new Date("2026-03-01T23:30:00Z"))).toBe("2026-03-02");
  });

  it("calcula la medianoche de Madrid incluso el día del cambio de hora", () => {
    // 29 de marzo de 2026: cambio a horario de verano.
    expect(new Date(startOfMadridDay(new Date("2026-03-29T12:00:00Z"))).toISOString()).toBe("2026-03-28T23:00:00.000Z");
    expect(new Date(startOfMadridDay(new Date("2026-03-30T12:00:00Z"))).toISOString()).toBe("2026-03-29T22:00:00.000Z");
  });

  it("formatea duraciones", () => {
    expect(formatDuration(1425)).toBe("23:45");
    expect(formatDuration(4000)).toBe("1:06:40");
  });
});

describe("temporadas AniList", () => {
  it("diciembre cuenta como invierno del año siguiente", () => {
    expect(currentSeason(new Date("2026-12-12T12:00:00Z"))).toEqual({ season: "WINTER", year: 2027 });
    expect(currentSeason(new Date("2026-04-10T12:00:00Z"))).toEqual({ season: "SPRING", year: 2026 });
    expect(currentSeason(new Date("2026-10-10T12:00:00Z"))).toEqual({ season: "FALL", year: 2026 });
  });
});

describe("normalización del catálogo", () => {
  it("limpia el HTML de las sinopsis", () => {
    expect(cleanDescription("Hola<br><br>mundo &amp; <i>más</i>\n(Source: X)")).toBe("Hola\n\nmundo & más");
  });

  it("prefiere el título en inglés y cae a romaji", () => {
    expect(normalizeSummary({ id: 1, title: { romaji: "Shingeki", english: "Attack" } }).title).toBe("Attack");
    expect(normalizeSummary({ id: 1, title: { romaji: "Shingeki", english: null } }).title).toBe("Shingeki");
  });

  it("cuenta los episodios ya emitidos", () => {
    expect(releasedEpisodes({ status: "RELEASING", episodes: 12, nextAiring: { episode: 5, airingAt: 0 }, format: "TV" })).toBe(4);
    expect(releasedEpisodes({ status: "FINISHED", episodes: 24, nextAiring: null, format: "TV" })).toBe(24);
    expect(releasedEpisodes({ status: "NOT_YET_RELEASED", episodes: 12, nextAiring: null, format: "TV" })).toBe(0);
    expect(releasedEpisodes({ status: "FINISHED", episodes: null, nextAiring: null, format: "MOVIE" })).toBe(1);
  });

  it("traduce géneros", () => {
    expect(t(GENRES_ES, "Slice of Life")).toBe("Recuentos de la vida");
    expect(t(GENRES_ES, null)).toBe("—");
  });
});
