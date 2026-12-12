import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MemoryStorage } from "@/lib/data/local-repository";
import { LocalWatchLinkRepository, mergeWatchOptions, normalizeWatchLink } from "@/lib/watch-links/repository";
import { OFFICIAL_SERVICES, detectService, ruleUrlPattern, serviceForAnilistLink } from "@/lib/watch-links/services";

describe("detectService", () => {
  it("reconoce dominios oficiales y subdominios, solo por https", () => {
    expect(detectService("https://www.crunchyroll.com/es/series/GRMG8ZQZR/one-piece")?.id).toBe("crunchyroll");
    expect(detectService("https://m.netflix.com/title/1")?.id).toBe("netflix");
    expect(detectService("http://www.crunchyroll.com/x")).toBeNull();
    expect(detectService("https://crunchyroll.com.evil.example/x")).toBeNull();
    expect(detectService("https://user:pw@netflix.com/")).toBeNull();
    expect(detectService("no es una url")).toBeNull();
  });

  it("exige la ruta del canal cuando el servicio la define", () => {
    expect(detectService("https://www.youtube.com/@AniOneAsia/videos")?.id).toBe("ani-one-asia");
    expect(detectService("https://www.youtube.com/@otrocanal")).toBeNull();
  });

  it("usa el nombre de sitio de AniList si el dominio no basta", () => {
    expect(serviceForAnilistLink("Netflix", "https://example.com/x")?.id).toBe("netflix");
    expect(serviceForAnilistLink("Funimation", "https://www.funimation.com/x")).toBeNull();
  });
});

describe("normalizeWatchLink", () => {
  it("quita el fragmento y rechaza enlaces no oficiales", () => {
    expect(normalizeWatchLink(21, " https://www.netflix.com/title/1#play ")).toEqual({ serviceId: "netflix", url: "https://www.netflix.com/title/1" });
    expect(() => normalizeWatchLink(21, "https://example.com")).toThrow(/servicios oficiales/);
    expect(() => normalizeWatchLink(0, "https://www.netflix.com/")).toThrow();
  });
});

describe("LocalWatchLinkRepository", () => {
  it("guarda uno por servicio y serie, y permite quitarlo", async () => {
    const repo = new LocalWatchLinkRepository(new MemoryStorage());
    await repo.save(21, "https://www.netflix.com/title/1");
    await repo.save(21, "https://www.netflix.com/title/2");
    await repo.save(22, "https://www.hidive.com/x");
    expect((await repo.list(21)).map((l) => l.url)).toEqual(["https://www.netflix.com/title/2"]);
    await repo.remove(21, "netflix");
    expect(await repo.list(21)).toEqual([]);
    expect(repo.all()).toHaveLength(1);
  });
});

describe("mergeWatchOptions", () => {
  it("gana el enlace guardado, descarta servicios desconocidos y pone primero los de España", () => {
    const merged = mergeWatchOptions(
      [
        { site: "Anime Onegai", url: "https://animeonegai.com/x" },
        { site: "Crunchyroll", url: "https://www.crunchyroll.com/anilist" },
        { site: "Funimation", url: "https://www.funimation.com/x" },
      ],
      [{ animeId: 1, serviceId: "crunchyroll", url: "https://www.crunchyroll.com/mio", addedAt: 1 }],
    );
    expect(merged.map((o) => [o.service.id, o.source, o.url])).toEqual([
      ["crunchyroll", "saved", "https://www.crunchyroll.com/mio"],
      ["anime-onegai", "anilist", "https://animeonegai.com/x"],
    ]);
  });
});

describe("firestore.rules", () => {
  it("OFFICIAL_URL_PATTERN coincide con services.ts", () => {
    const rules = readFileSync("firestore.rules", "utf8");
    const block = rules.match(/function OFFICIAL_URL_PATTERN\(\) \{\s*return \{([\s\S]*?)\};/);
    expect(block).not.toBeNull();
    const inRules = Object.fromEntries([...(block?.[1] ?? "").matchAll(/'([^']+)':\s*'([^']+)'/g)].map((m) => [m[1], m[2]]));
    const expected = Object.fromEntries(
      OFFICIAL_SERVICES.flatMap((s) => {
        const p = ruleUrlPattern(s);
        return p ? [[s.id, p]] : [];
      }),
    );
    expect(inRules).toEqual(expected);
  });
});
