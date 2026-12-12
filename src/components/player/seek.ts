/**
 * Lógica pura del rebobinado (sin DOM), para poder probarla.
 *
 * - Botones de la barra: −10 s / +10 s.
 * - Móvil: doble toque en el tercio izquierdo/derecho = −10 s / +10 s;
 *   toques seguidos acumulan (−20, −30…), como en las apps de vídeo habituales.
 *   Doble toque en el centro = reproducir/pausar.
 * - Teclado (escritorio): ←/→ 5 s (ArtPlayer), J/L 10 s, K pausa, 0–9 saltan al 0–90 %.
 */

export const SEEK_STEP_S = 10;

export type TapZone = "back" | "toggle" | "forward";

/** Zona de un toque según su posición horizontal dentro del reproductor. */
export function tapZone(x: number, left: number, width: number): TapZone {
  if (width <= 0) return "toggle";
  const r = (x - left) / width;
  if (r < 1 / 3) return "back";
  if (r > 2 / 3) return "forward";
  return "toggle";
}

/** Nueva posición tras desplazar `delta` segundos, siempre dentro del vídeo. */
export function clampSeek(current: number, delta: number, duration: number): number {
  const max = Number.isFinite(duration) && duration > 0 ? Math.max(0, duration - 0.5) : Number.POSITIVE_INFINITY;
  return Math.min(Math.max(0, current + delta), max);
}

/** Posición para las teclas 0–9 (0 = inicio, 5 = mitad…). */
export function percentSeek(digit: number, duration: number): number | null {
  if (!Number.isInteger(digit) || digit < 0 || digit > 9 || !Number.isFinite(duration) || duration <= 0) return null;
  return (duration * digit) / 10;
}

/**
 * Acumula desplazamientos de toques seguidos en la misma dirección.
 * Si cambia el sentido o ha pasado la ventana, se empieza de cero.
 */
export function accumulate(prev: { dir: -1 | 1; total: number; at: number } | null, dir: -1 | 1, now: number, windowMs = 800) {
  if (prev && prev.dir === dir && now - prev.at <= windowMs) return { dir, total: prev.total + SEEK_STEP_S, at: now };
  return { dir, total: SEEK_STEP_S, at: now };
}
