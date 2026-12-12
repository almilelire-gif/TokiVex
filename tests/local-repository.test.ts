import { describe, expect, it } from "vitest";
import { LocalUserDataRepository, MemoryStorage } from "@/lib/data/local-repository";
import { DEFAULT_PREFERENCES, isCompleted } from "@/lib/data/types";

const ref = { animeId: 1, title: "Serie", cover: "/c.png" };

describe("LocalUserDataRepository", () => {
  it("devuelve preferencias por defecto y las fusiona al guardar", async () => {
    const repo = new LocalUserDataRepository(new MemoryStorage());
    expect(await repo.getPreferences()).toEqual(DEFAULT_PREFERENCES);
    await repo.savePreferences({ subtitleLanguage: "en" });
    expect(await repo.getPreferences()).toEqual({ ...DEFAULT_PREFERENCES, subtitleLanguage: "en" });
  });

  it("gestiona la lista conservando la fecha de alta", async () => {
    const repo = new LocalUserDataRepository(new MemoryStorage());
    const a = await repo.upsertWatchlistItem({ ...ref, status: "planned" });
    const b = await repo.upsertWatchlistItem({ ...ref, status: "watching" });
    expect(b.addedAt).toBe(a.addedAt);
    expect((await repo.listWatchlist()).map((i) => i.status)).toEqual(["watching"]);
    await repo.removeWatchlistItem(1);
    expect(await repo.getWatchlistItem(1)).toBeNull();
  });

  it("guarda progreso y calcula 'Continuar viendo' con el último episodio por serie", async () => {
    const repo = new LocalUserDataRepository(new MemoryStorage());
    await repo.saveProgress({ ...ref, episode: 1, position: 1400, duration: 1440 });
    await new Promise((r) => setTimeout(r, 5));
    await repo.saveProgress({ ...ref, episode: 2, position: 300, duration: 1440 });
    await repo.saveProgress({ animeId: 2, title: "Otra", cover: "", episode: 5, position: 10, duration: 1440 });

    const cw = await repo.listContinueWatching();
    expect(cw).toHaveLength(2);
    expect(cw.find((p) => p.animeId === 1)?.episode).toBe(2);
    expect((await repo.getProgress(1, 1))?.completed).toBe(true);
    expect((await repo.listAnimeProgress(1)).map((p) => p.episode)).toEqual([1, 2]);

    await repo.clearHistory();
    expect(await repo.listContinueWatching()).toEqual([]);
  });

  it("aísla los datos por usuario y sobrevive a datos corruptos", async () => {
    const storage = new MemoryStorage();
    storage.setItem("tokivex:v1:a", "{no-json");
    const a = new LocalUserDataRepository(storage, "a");
    const b = new LocalUserDataRepository(storage, "b");
    await a.upsertWatchlistItem({ ...ref, status: "planned" });
    expect(await b.listWatchlist()).toEqual([]);
    expect(await a.listWatchlist()).toHaveLength(1);
  });
});

describe("isCompleted", () => {
  it("marca como visto al 90 % o con menos de 90 s restantes", () => {
    expect(isCompleted(1296, 1440)).toBe(true);
    expect(isCompleted(1351, 1440)).toBe(true);
    expect(isCompleted(600, 1440)).toBe(false);
    expect(isCompleted(10, 0)).toBe(false);
    // En vídeos cortos no se aplica la regla de los 90 s.
    expect(isCompleted(62, 120)).toBe(false);
  });
});
