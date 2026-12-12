import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, setDoc } from "firebase/firestore";

let env: RulesTestEnvironment;

const progress = (over: Record<string, unknown> = {}) => ({
  animeId: 21,
  title: "Serie",
  cover: "https://s4.anilist.co/x.jpg",
  episode: 3,
  position: 600,
  duration: 1440,
  completed: false,
  updatedAt: Date.now(),
  ...over,
});

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-tokivex",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});
beforeEach(() => env.clearFirestore());
afterAll(() => env.cleanup());

describe("users/{uid}", () => {
  it("el propietario puede crear su perfil con preferencias válidas", async () => {
    const db = env.authenticatedContext("ana").firestore();
    await assertSucceeds(setDoc(doc(db, "users/ana"), { displayName: "Ana", preferences: { subtitleLanguage: "es-ES", autoplayNext: true }, createdAt: 1, updatedAt: 1 }));
    await assertSucceeds(getDoc(doc(db, "users/ana")));
  });

  it("rechaza campos desconocidos y preferencias inválidas", async () => {
    const db = env.authenticatedContext("ana").firestore();
    await assertFails(setDoc(doc(db, "users/ana"), { displayName: "Ana", isAdmin: true }));
    await assertFails(setDoc(doc(db, "users/ana"), { preferences: { subtitleLanguage: "klingon" } }));
  });

  it("nadie puede leer ni escribir el perfil de otro usuario", async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "users/ana"), { displayName: "Ana" }));
    const otro = env.authenticatedContext("luis").firestore();
    const anon = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(otro, "users/ana")));
    await assertFails(getDoc(doc(anon, "users/ana")));
    await assertFails(setDoc(doc(otro, "users/ana"), { displayName: "Hack" }));
  });
});

describe("watchlist", () => {
  it("valida estado e id del documento", async () => {
    const db = env.authenticatedContext("ana").firestore();
    const item = { animeId: 21, title: "Serie", cover: "", status: "planned", addedAt: 1, updatedAt: 1 };
    await assertSucceeds(setDoc(doc(db, "users/ana/watchlist/21"), item));
    await assertFails(setDoc(doc(db, "users/ana/watchlist/22"), item)); // id no coincide
    await assertFails(setDoc(doc(db, "users/ana/watchlist/21"), { ...item, status: "favorito" }));
    await assertSucceeds(deleteDoc(doc(db, "users/ana/watchlist/21")));
  });
});

describe("progress e history", () => {
  it("acepta progreso válido con la clave animeId_episodio", async () => {
    const db = env.authenticatedContext("ana").firestore();
    await assertSucceeds(setDoc(doc(db, "users/ana/progress/21_3"), progress()));
    await assertSucceeds(setDoc(doc(db, "users/ana/history/21"), progress()));
  });

  it("rechaza claves incorrectas, valores fuera de rango y campos extra", async () => {
    const db = env.authenticatedContext("ana").firestore();
    await assertFails(setDoc(doc(db, "users/ana/progress/21_4"), progress()));
    await assertFails(setDoc(doc(db, "users/ana/progress/21_3"), progress({ position: -5 })));
    await assertFails(setDoc(doc(db, "users/ana/progress/21_3"), progress({ duration: 0 })));
    await assertFails(setDoc(doc(db, "users/ana/progress/21_3"), progress({ extra: "x" })));
    await assertFails(setDoc(doc(db, "users/ana/history/99"), progress()));
  });
});

describe("rutas no declaradas", () => {
  it("están denegadas", async () => {
    const db = env.authenticatedContext("ana").firestore();
    await assertFails(setDoc(doc(db, "streams/1"), { url: "https://x" }));
    await assertFails(getDoc(doc(db, "streams/1")));
  });
});
