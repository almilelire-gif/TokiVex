import { describe, expect, it, vi } from "vitest";
import { normalizeTitle, pickBestMatch, searchTitle, tmdbClient, type TmdbCandidate } from "@/lib/translate/tmdb";

const media = { title: "Black Clover", titleRomaji: "Black Clover", titleNative: "ブラッククローバー", format: "TV", seasonYear: 2017 };
const bc: TmdbCandidate = { id: 73223, name: "Black Clover", original_name: "ブラッククローバー", original_language: "ja", genre_ids: [16, 10759], overview: "Asta y Yuno…", first_air_date: "2017-10-03" };

describe("TMDB", () => {
  it("normaliza títulos y quita marcas de temporada", () => {
    expect(normalizeTitle("Black Clover Season 2")).toBe("blackclover");
    expect(normalizeTitle("Shingeki no Kyojin: 2nd Season")).toBe("shingekinokyojin");
    expect(searchTitle("Black Clover Season 2")).toBe("Black Clover");
    expect(normalizeTitle("進撃の巨人 第2期")).toBe(normalizeTitle("進撃の巨人"));
  });

  it("solo acepta coincidencias exactas de animación con sinopsis", () => {
    expect(pickBestMatch([bc], media)?.id).toBe(73223);
    expect(pickBestMatch([{ ...bc, genre_ids: [18] }], media)).toBeNull(); // no es animación
    expect(pickBestMatch([{ ...bc, overview: "" }], media)).toBeNull(); // sin sinopsis en español
    expect(pickBestMatch([{ ...bc, name: "Black Cloverfield", original_name: "X" }], media)).toBeNull();
  });

  it("prefiere el original japonés y el año más cercano", () => {
    const western = { ...bc, id: 1, original_language: "en", first_air_date: "2030-01-01" };
    expect(pickBestMatch([western, bc], media)?.id).toBe(73223);
  });

  it("busca en español de España con clave v3 o token v4", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ results: [bc] })));
    expect(await tmdbClient("v3key", fetchMock).spanishOverview(media)).toBe("Asta y Yuno…");
    const url = new URL(String(fetchMock.mock.calls[0]![0]));
    expect(url.pathname).toBe("/3/search/tv");
    expect(url.searchParams.get("language")).toBe("es-ES");
    expect(url.searchParams.get("api_key")).toBe("v3key");

    const tokenFetch = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ results: [] })));
    expect(await tmdbClient("eyJtoken", tokenFetch).spanishOverview({ ...media, format: "MOVIE" })).toBeNull();
    const [u2, init] = tokenFetch.mock.calls[0]!;
    expect(new URL(String(u2)).pathname).toBe("/3/search/movie");
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer eyJtoken");
  });
});
