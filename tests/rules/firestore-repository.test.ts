import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import type { Firestore } from "firebase/firestore";
import { FirestoreUserDataRepository } from "../../src/lib/data/firestore-repository";

// El adaptador real escribiendo contra el emulador CON las reglas activas:
// garantiza que lo que guarda la app es aceptado por firestore.rules.
let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-tokivex",
    firestore: { rules: readFileSync(path.resolve("firestore.rules"), "utf8") },
  });
});
beforeEach(() => env.clearFirestore());
afterAll(() => env.cleanup());

const repoFor = (uid: string) =>
  new FirestoreUserDataRepository(env.authenticatedContext(uid).firestore() as unknown as Firestore, uid);

describe("FirestoreUserDataRepository + reglas", () => {
  it("preferencias, lista, progreso e historial", async () => {
    const repo = repoFor("ana");
    expect((await repo.savePreferences({ subtitleLanguage: "es-ES", autoSkipIntro: true })).autoSkipIntro).toBe(true);

    await repo.upsertWatchlistItem({ animeId: 21, title: "Serie", cover: "c", status: "watching" });
    expect(await repo.listWatchlist()).toHaveLength(1);

    await repo.saveProgress({ animeId: 21, title: "Serie", cover: "c", episode: 1, position: 1400.6, duration: 1440.2 });
    await repo.saveProgress({ animeId: 21, title: "Serie", cover: "c", episode: 2, position: 300, duration: 1440 });
    expect((await repo.getProgress(21, 1))?.completed).toBe(true);
    expect((await repo.listAnimeProgress(21)).map((p) => p.episode)).toEqual([1, 2]);
    expect((await repo.listContinueWatching())[0]?.episode).toBe(2);

    await repo.clearHistory();
    expect(await repo.listContinueWatching()).toEqual([]);
    await repo.removeWatchlistItem(21);
    expect(await repo.listWatchlist()).toEqual([]);
  });

  it("migra los datos del perfil local", async () => {
    const repo = repoFor("luis");
    await repo.importLocal({
      watchlist: [{ animeId: 5, title: "A", cover: "", status: "planned", addedAt: 1, updatedAt: 2 }],
      progress: [
        { animeId: 5, title: "A", cover: "", episode: 1, position: 12.5, duration: 1400, completed: false, updatedAt: 10 },
        { animeId: 5, title: "A", cover: "", episode: 2, position: 50, duration: 1400, completed: false, updatedAt: 20 },
      ],
    });
    expect(await repo.listWatchlist()).toHaveLength(1);
    expect((await repo.listContinueWatching())[0]?.episode).toBe(2);
  });
});
