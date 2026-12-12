/**
 * Capa de fuentes de vídeo desacoplada.
 *
 * TokiVex NO incluye extractores de webs de terceros. Cada proveedor debe
 * servir contenido sobre el que el operador tenga derechos (catálogo propio,
 * licencias, contenido con licencia abierta…).
 */

export interface SubtitleTrack {
  /** BCP-47: "es-ES", "es-419", "en"… */
  lang: string;
  label: string;
  url: string;
  default?: boolean;
}

export interface StreamSource {
  url: string;
  type: "hls" | "mp4";
  subtitles: SubtitleTrack[];
  /** Idioma de audio, p. ej. "ja" (V.O.) o "es-ES" (doblaje). */
  audioLanguage: string;
  /** Proveedor que resolvió la fuente (para badges y depuración). */
  provider: string;
  /** Texto de licencia/atribución que se muestra al usuario. */
  attribution: string;
  poster?: string;
  /** Marcas de salto de opening/ending, en segundos, si se conocen. */
  skip?: { intro?: [number, number]; outro?: [number, number] };
}

/** Episodios disponibles: lista concreta o "todos" (hasta el total de la serie). */
export type EpisodeAvailability = { kind: "all" } | { kind: "list"; episodes: number[] } | { kind: "none" };

export interface StreamProvider {
  readonly id: string;
  readonly name: string;
  availability(animeId: number): Promise<EpisodeAvailability>;
  resolve(animeId: number, episode: number): Promise<StreamSource | null>;
}
