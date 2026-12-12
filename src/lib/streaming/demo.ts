import "server-only";
import type { StreamProvider } from "./types";

/**
 * Proveedor de DEMOSTRACIÓN: cualquier episodio reproduce "Big Buck Bunny"
 * (© Blender Foundation, CC BY 3.0), servido como HLS de prueba público por Mux.
 * Sirve para probar el reproductor, el progreso y la PWA sin contenido propio.
 * Desactívalo en producción (TOKIVEX_DEMO_STREAMS=false).
 */
export const demoProvider: StreamProvider = {
  id: "demo",
  name: "Vídeo de demostración",
  async availability() {
    return { kind: "all" };
  },
  async resolve() {
    return {
      url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
      type: "hls",
      subtitles: [],
      audioLanguage: "en",
      provider: this.id,
      attribution:
        "Vídeo de demostración: «Big Buck Bunny» © Blender Foundation (peach.blender.org), licencia CC BY 3.0.",
      skip: { intro: [0, 15] },
    };
  },
};
