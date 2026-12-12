import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

describe("catálogo de emisiones con licencia", () => {
  it("solo acepta entradas válidas con URL https", async () => {
    const { isValidEntry } = await import("@/lib/streaming/licensed-catalog");
    expect(isValidEntry({ anilistId: 1, episode: 1, url: "https://cdn.example.es/a.m3u8" })).toBe(true);
    expect(isValidEntry({ anilistId: 1, episode: 1, url: "http://inseguro/a.m3u8" })).toBe(false);
    expect(isValidEntry({ anilistId: "1", episode: 1, url: "https://x" })).toBe(false);
    expect(isValidEntry(null)).toBe(false);
  });

  it("sin entradas ni demo, ningún episodio está disponible", async () => {
    const { episodeAvailability, resolveStream } = await import("@/lib/streaming");
    expect(await episodeAvailability(123)).toEqual({ kind: "none" });
    expect(await resolveStream(123, 1)).toBeNull();
  });
});
