import { describe, expect, it } from "vitest";
import { MemoryStorage } from "@/lib/data/local-repository";
import { LocalReviewRepository } from "@/lib/data/local-reviews";
import { normalizeReviewInput, sortReviews, summarize, type Stars } from "@/lib/data/types";

const base = { animeId: 21, rating: 4 as const, title: "", body: "", spoiler: false };

describe("reseñas", () => {
  it("valida estrellas y texto", () => {
    expect(() => normalizeReviewInput({ ...base, rating: 6 as never })).toThrow();
    expect(() => normalizeReviewInput({ ...base, title: "Solo título" })).toThrow();
    // Un spoiler sin texto no tiene sentido.
    expect(normalizeReviewInput({ ...base, spoiler: true }).spoiler).toBe(false);
    expect(normalizeReviewInput({ ...base, body: "x".repeat(5000) }).body).toHaveLength(3000);
  });

  it("calcula media y reparto", () => {
    const s = summarize([{ rating: 5 }, { rating: 4 }, { rating: 4 }, { rating: 1 }]);
    expect(s.count).toBe(4);
    expect(s.average).toBe(3.5);
    expect(s.distribution).toEqual([1, 0, 0, 2, 1]);
    expect(summarize([]).average).toBe(0);
  });

  it("ordena por fecha o por nota", () => {
    const list: { rating: Stars; updatedAt: number }[] = [
      { rating: 3, updatedAt: 3 },
      { rating: 5, updatedAt: 1 },
      { rating: 1, updatedAt: 2 },
    ];
    expect(sortReviews(list, "recent").map((r) => r.updatedAt)).toEqual([3, 2, 1]);
    expect(sortReviews(list, "best").map((r) => r.rating)).toEqual([5, 3, 1]);
    expect(sortReviews(list, "worst").map((r) => r.rating)).toEqual([1, 3, 5]);
  });

  it("modo local: una reseña por serie, editable y borrable", async () => {
    const repo = new LocalReviewRepository(new MemoryStorage());
    const a = await repo.save({ ...base, body: "Muy buena" });
    const b = await repo.save({ ...base, rating: 5, body: "Obra maestra" });
    expect(b.createdAt).toBe(a.createdAt);
    expect((await repo.list(21, "recent")).map((r) => r.rating)).toEqual([5]);
    expect((await repo.summary(21)).average).toBe(5);
    expect(await repo.getMine(22)).toBeNull();
    await repo.remove(21);
    expect((await repo.summary(21)).count).toBe(0);
  });
});
