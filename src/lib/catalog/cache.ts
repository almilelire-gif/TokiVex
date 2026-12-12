/**
 * Caché en memoria con TTL, deduplicación de peticiones en vuelo y
 * "stale-if-error" (si AniList falla, se sirve la última respuesta válida).
 * Patrón inspirado en `anilistQuery` de Kitsune (MIT), simplificado.
 *
 * Es por instancia de servidor. Para varias réplicas se puede sustituir por
 * Redis/Memorystore implementando la misma interfaz `CacheStore`.
 */

export interface CacheStore {
  get(key: string): { value: unknown; expiresAt: number } | undefined;
  set(key: string, value: unknown, ttlMs: number): void;
}

class MemoryLru implements CacheStore {
  private map = new Map<string, { value: unknown; expiresAt: number }>();
  constructor(private max = 300) {}
  get(key: string) {
    const hit = this.map.get(key);
    if (hit) {
      this.map.delete(key);
      this.map.set(key, hit);
    }
    return hit;
  }
  set(key: string, value: unknown, ttlMs: number) {
    this.map.delete(key);
    if (this.map.size >= this.max) {
      const oldest = this.map.keys().next().value;
      if (oldest !== undefined) this.map.delete(oldest);
    }
    this.map.set(key, { value, expiresAt: Date.now() + ttlMs });
  }
}

const store: CacheStore = new MemoryLru();
const inflight = new Map<string, Promise<unknown>>();

export async function cached<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value as T;

  const pending = inflight.get(key);
  if (pending) return pending as Promise<T>;

  const promise = (async () => {
    try {
      const value = await loader();
      store.set(key, value, ttlMs);
      return value;
    } catch (err) {
      if (hit) return hit.value as T; // stale-if-error
      throw err;
    } finally {
      inflight.delete(key);
    }
  })();
  inflight.set(key, promise);
  return promise;
}
