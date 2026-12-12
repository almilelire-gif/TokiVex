import { describe, expect, it } from "vitest";
import { accumulate, clampSeek, percentSeek, SEEK_STEP_S, tapZone } from "@/components/player/seek";

describe("rebobinado", () => {
  it("divide el reproductor en tres zonas de toque", () => {
    expect(tapZone(10, 0, 300)).toBe("back");
    expect(tapZone(150, 0, 300)).toBe("toggle");
    expect(tapZone(290, 0, 300)).toBe("forward");
    expect(tapZone(5, 0, 0)).toBe("toggle");
  });

  it("no se sale del vídeo al avanzar o retroceder", () => {
    expect(clampSeek(4, -SEEK_STEP_S, 100)).toBe(0);
    expect(clampSeek(95, SEEK_STEP_S, 100)).toBe(99.5);
    expect(clampSeek(50, SEEK_STEP_S, 100)).toBe(60);
    expect(clampSeek(50, SEEK_STEP_S, Number.NaN)).toBe(60); // duración aún desconocida
  });

  it("las teclas 0–9 saltan por porcentaje", () => {
    expect(percentSeek(5, 1440)).toBe(720);
    expect(percentSeek(0, 1440)).toBe(0);
    expect(percentSeek(5, Number.NaN)).toBeNull();
  });

  it("acumula toques seguidos en el mismo sentido", () => {
    const a = accumulate(null, 1, 1000);
    const b = accumulate(a, 1, 1500);
    expect(b.total).toBe(20);
    expect(accumulate(b, -1, 1600).total).toBe(10); // cambia el sentido
    expect(accumulate(b, 1, 5000).total).toBe(10); // fuera de la ventana
  });
});
