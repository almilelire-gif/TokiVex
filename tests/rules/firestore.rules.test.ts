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

describe("watchLinks", () => {
  const link = (over: Record<string, unknown> = {}) => ({
    animeId: 21,
    serviceId: "crunchyroll",
    url: "https://www.crunchyroll.com/es/series/GRMG8ZQZR/one-piece",
    addedAt: 1,
    ...over,
  });

  it("el propietario guarda, lee y borra enlaces oficiales", async () => {
    const db = env.authenticatedContext("ana").firestore();
    await assertSucceeds(setDoc(doc(db, "users/ana/watchLinks/21_crunchyroll"), link()));
    await assertSucceeds(setDoc(doc(db, "users/ana/watchLinks/21_ani-one-asia"), link({ serviceId: "ani-one-asia", url: "https://www.youtube.com/@AniOneAsia/videos" })));
    await assertSucceeds(getDoc(doc(db, "users/ana/watchLinks/21_crunchyroll")));
    await assertSucceeds(deleteDoc(doc(db, "users/ana/watchLinks/21_crunchyroll")));
  });

  it("rechaza dominios ajenos, servicios desconocidos, claves incorrectas y campos extra", async () => {
    const db = env.authenticatedContext("ana").firestore();
    await assertFails(setDoc(doc(db, "users/ana/watchLinks/21_crunchyroll"), link({ url: "https://crunchyroll.com.evil.example/x" })));
    await assertFails(setDoc(doc(db, "users/ana/watchLinks/21_crunchyroll"), link({ url: "http://www.crunchyroll.com/x" })));
    await assertFails(setDoc(doc(db, "users/ana/watchLinks/21_ani-one-asia"), link({ serviceId: "ani-one-asia", url: "https://www.youtube.com/@otro" })));
    await assertFails(setDoc(doc(db, "users/ana/watchLinks/21_animebox"), link({ serviceId: "animebox", url: "https://animebox.example/x" })));
    await assertFails(setDoc(doc(db, "users/ana/watchLinks/22_crunchyroll"), link()));
    await assertFails(setDoc(doc(db, "users/ana/watchLinks/21_crunchyroll"), link({ extra: true })));
  });

  it("nadie lee ni escribe los enlaces de otro usuario", async () => {
    const db = env.authenticatedContext("luis").firestore();
    await assertFails(setDoc(doc(db, "users/ana/watchLinks/21_crunchyroll"), link()));
    await assertFails(getDoc(doc(db, "users/ana/watchLinks/21_crunchyroll")));
  });
});

describe("rutas no declaradas", () => {
  it("están denegadas", async () => {
    const db = env.authenticatedContext("ana").firestore();
    await assertFails(setDoc(doc(db, "streams/1"), { url: "https://x" }));
    await assertFails(getDoc(doc(db, "streams/1")));
  });
});

describe("reviews/{animeId}/items/{uid}", () => {
  const review = (over: Record<string, unknown> = {}) => ({
    animeId: 21,
    uid: "ana",
    authorName: "Ana",
    rating: 5,
    title: "Genial",
    body: "Me ha encantado.",
    spoiler: false,
    createdAt: 1,
    updatedAt: 1,
    ...over,
  });

  it("cualquiera puede leer; solo el autor escribe la suya", async () => {
    const ana = env.authenticatedContext("ana").firestore();
    await assertSucceeds(setDoc(doc(ana, "reviews/21/items/ana"), review()));
    await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), "reviews/21/items/ana")));
    const luis = env.authenticatedContext("luis").firestore();
    await assertFails(setDoc(doc(luis, "reviews/21/items/ana"), review({ authorName: "Hack" })));
    await assertFails(deleteDoc(doc(luis, "reviews/21/items/ana")));
    await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), "reviews/21/items/x"), review({ uid: "x" })));
  });

  it("valida nota, ids, tamaños y fecha de creación", async () => {
    const ana = env.authenticatedContext("ana").firestore();
    await assertFails(setDoc(doc(ana, "reviews/21/items/ana"), review({ rating: 6 })));
    await assertFails(setDoc(doc(ana, "reviews/22/items/ana"), review())); // animeId no coincide
    await assertFails(setDoc(doc(ana, "reviews/21/items/ana"), review({ uid: "luis" })));
    await assertFails(setDoc(doc(ana, "reviews/21/items/ana"), review({ body: "x".repeat(3001) })));
    await assertFails(setDoc(doc(ana, "reviews/21/items/ana"), review({ likes: 999 })));
    await assertSucceeds(setDoc(doc(ana, "reviews/21/items/ana"), review()));
    await assertFails(setDoc(doc(ana, "reviews/21/items/ana"), review({ createdAt: 0, updatedAt: 2 })));
    await assertSucceeds(setDoc(doc(ana, "reviews/21/items/ana"), review({ rating: 3, updatedAt: 2 })));
    await assertSucceeds(deleteDoc(doc(ana, "reviews/21/items/ana")));
  });
});
