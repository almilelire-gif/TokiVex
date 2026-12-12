"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Rewind, FastForward, RotateCcw, SkipForward, TriangleAlert, X } from "lucide-react";
import type Artplayer from "artplayer";
import type { I18n } from "artplayer";
import type Hls from "hls.js";
import { useUserData } from "@/components/providers/user-data-provider";
import { DEFAULT_PREFERENCES, type UserPreferences } from "@/lib/data/types";
import type { StreamSource } from "@/lib/streaming/types";
import { formatDuration } from "@/lib/i18n/format";
import { artplayerEsES } from "./artplayer-es";
import { accumulate, clampSeek, percentSeek, SEEK_STEP_S, tapZone } from "./seek";

const ICON_BACK = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 3v6h6"/><text x="12" y="15.5" font-size="7.5" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none">10</text></svg>`;
const ICON_FWD = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/><text x="12" y="15.5" font-size="7.5" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none">10</text></svg>`;

type SeekFlash = { dir: -1 | 1; total: number; at: number };

interface Props {
  source: StreamSource;
  animeId: number;
  episode: number;
  title: string;
  cover: string;
  poster?: string;
  nextEpisodeHref?: string | null;
}

// Firestore cobra por escritura: se guarda cada 30 s (local: 10 s) y siempre al pausar o salir.
const SAVE_EVERY_MS = { local: 10_000, firestore: 30_000 } as const;
const NEXT_COUNTDOWN = 8;

type PlayerError = { message: string; detail?: string };

export function VideoPlayer({ source, animeId, episode, title, cover, poster, nextEpisodeHref }: Props) {
  const router = useRouter();
  const { repo, ready, notifyChange } = useUserData();
  const containerRef = useRef<HTMLDivElement>(null);
  const artRef = useRef<Artplayer | null>(null);
  const lastSave = useRef(0);
  const [error, setError] = useState<PlayerError | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [showSkip, setShowSkip] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const prefsRef = useRef<UserPreferences>(DEFAULT_PREFERENCES);
  const [seekFlash, setSeekFlash] = useState<SeekFlash | null>(null);
  const seekFlashRef = useRef<SeekFlash | null>(null);

  /** Guarda el progreso (con limitación de frecuencia salvo `force`). */
  const save = useCallback(
    (force = false) => {
      const art = artRef.current;
      if (!art || !ready) return;
      const duration = art.duration;
      const position = art.currentTime;
      if (!Number.isFinite(duration) || duration <= 0 || position < 5) return;
      const now = Date.now();
      if (!force && now - lastSave.current < SAVE_EVERY_MS[repo.kind]) return;
      lastSave.current = now;
      repo
        .saveProgress({ animeId, episode, title, cover, position, duration })
        .then(() => force && notifyChange())
        .catch((err) => console.warn("[TokiVex] No se pudo guardar el progreso:", err));
    },
    [repo, ready, animeId, episode, title, cover, notifyChange],
  );

  useEffect(() => {
    if (!ready || !containerRef.current) return;
    let destroyed = false;
    let hls: Hls | null = null;
    setError(null);
    setCountdown(null);

    (async () => {
      const [{ default: ArtplayerCtor }, prefs, saved] = await Promise.all([
        import("artplayer"),
        repo.getPreferences().catch(() => DEFAULT_PREFERENCES),
        repo.getProgress(animeId, episode).catch(() => null),
      ]);
      if (destroyed || !containerRef.current) return;
      prefsRef.current = prefs;
      // En móvil el doble toque lo gestiona TokiVex (rebobinar/avanzar por zonas), no ArtPlayer.
      ArtplayerCtor.MOBILE_DBCLICK_PLAY = false;
      const isMobile = ArtplayerCtor.utils.isMobile;
      const resumeAt =
        saved && !saved.completed && saved.position > 10 && saved.position < saved.duration - 30 ? saved.position : 0;

      const preferredSub =
        prefs.subtitleLanguage === "off"
          ? undefined
          : source.subtitles.find((s) => s.lang === prefs.subtitleLanguage) ??
            source.subtitles.find((s) => s.lang.startsWith("es")) ??
            source.subtitles.find((s) => s.default);

      const art = new ArtplayerCtor({
        container: containerRef.current,
        url: source.url,
        type: source.type === "hls" ? "m3u8" : "mp4",
        poster: poster ?? source.poster ?? "",
        // ArtPlayer pasa `lang` a minúsculas antes de buscar la traducción.
        lang: "es-es",
        i18n: { "es-es": artplayerEsES } as I18n,
        theme: "#8fb0ff",
        volume: 0.8,
        autoplay: true,
        playsInline: true,
        setting: true,
        playbackRate: true,
        aspectRatio: true,
        pip: true,
        airplay: true,
        fullscreen: true,
        fullscreenWeb: true,
        hotkey: true,
        mutex: true,
        backdrop: true,
        lock: true, // móvil: bloquear controles
        fastForward: true, // móvil: mantener pulsado = x2
        autoOrientation: true, // móvil: girar a horizontal en pantalla completa
        gesture: true,
        miniProgressBar: true,
        autoPlayback: false, // el progreso lo gestiona TokiVex (local/Firestore)
        moreVideoAttr: { crossOrigin: "anonymous", preload: "auto" },
        // ArtPlayer valida tipos: la clave solo se incluye si hay pista.
        ...(preferredSub
          ? { subtitle: { url: preferredSub.url, type: "vtt" as const, encoding: "utf-8", escape: true, style: { fontSize: "clamp(16px, 2.6vw, 30px)" } } }
          : {}),
        controls: [
          {
            name: "tokivex-back",
            position: "left",
            index: 11,
            html: ICON_BACK,
            tooltip: `Retroceder ${SEEK_STEP_S} s`,
            click: () => seekBy(-1),
          },
          {
            name: "tokivex-forward",
            position: "left",
            index: 12,
            html: ICON_FWD,
            tooltip: `Avanzar ${SEEK_STEP_S} s`,
            click: () => seekBy(1),
          },
        ],
        settings: source.subtitles.length
          ? [
              {
                html: "Subtítulos",
                tooltip: preferredSub?.label ?? "Desactivados",
                selector: [
                  { html: "Desactivados", default: !preferredSub, value: "" },
                  ...source.subtitles.map((s) => ({ html: s.label, value: s.url, default: s === preferredSub })),
                ],
                onSelect(item: { html: string; value?: string }) {
                  if (item.value) {
                    art.subtitle.switch(item.value, { name: item.html });
                    art.subtitle.show = true;
                  } else {
                    art.subtitle.show = false;
                  }
                  return item.html;
                },
              },
            ]
          : [],
        customType: {
          m3u8: async (video: HTMLVideoElement, url: string, art: Artplayer) => {
            const { default: HlsCtor } = await import("hls.js");
            if (HlsCtor.isSupported()) {
              hls?.destroy();
              let networkRetries = 0;
              // startPosition: hls.js empieza a descargar directamente desde el punto guardado.
              hls = new HlsCtor({ maxBufferLength: 30, enableWorker: true, lowLatencyMode: false, startPosition: resumeAt || -1 });
              hls.loadSource(url);
              hls.attachMedia(video);
              hls.on(HlsCtor.Events.ERROR, (_e, data) => {
                if (!data.fatal) return;
                if (data.type === HlsCtor.ErrorTypes.NETWORK_ERROR && networkRetries < 3) {
                  networkRetries++;
                  art.notice.show = `Problema de red. Reintentando (${networkRetries}/3)…`;
                  // Si falló el manifiesto hay que volver a pedirlo; si fue un segmento basta con reanudar la carga.
                  const manifestFailed = String(data.details).startsWith("manifest") || String(data.details).startsWith("levelLoad");
                  window.setTimeout(() => (manifestFailed ? hls?.loadSource(url) : hls?.startLoad()), 1000 * networkRetries);
                } else if (data.type === HlsCtor.ErrorTypes.MEDIA_ERROR) {
                  hls?.recoverMediaError();
                } else {
                  setError({
                    message: data.type === HlsCtor.ErrorTypes.NETWORK_ERROR ? "No se puede conectar con el servidor de vídeo." : "Este vídeo no se puede reproducir en tu navegador.",
                    detail: data.details,
                  });
                }
              });
            } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
              video.src = url; // Safari / iOS: HLS nativo
            } else {
              setError({ message: "Tu navegador no admite este formato de vídeo." });
            }
          },
        },
      });
      artRef.current = art;

      /** Desplaza ±10 s (acumulando toques seguidos) y muestra el indicador. */
      function seekBy(dir: -1 | 1) {
        const player = artRef.current;
        if (!player) return;
        player.seek = clampSeek(player.currentTime, dir * SEEK_STEP_S, player.duration);
        const next = accumulate(seekFlashRef.current, dir, Date.now());
        seekFlashRef.current = next;
        setSeekFlash(next);
      }

      // Móvil: doble toque por zonas (izquierda −10 s · centro pausa · derecha +10 s).
      art.on("dblclick", (event: Event) => {
        if (!isMobile || art.isLock) return;
        const rect = art.template.$player.getBoundingClientRect();
        const e = event as MouseEvent & { changedTouches?: TouchList };
        const x = e.changedTouches?.[0]?.clientX ?? e.clientX;
        const zone = tapZone(x, rect.left, rect.width);
        if (zone === "back") seekBy(-1);
        else if (zone === "forward") seekBy(1);
        else art.toggle();
      });

      // ArtPlayer reinicia el contador cada 2 toques: tras un doble toque, cada
      // toque simple en la misma zona suma otros 10 s (−10, −20, −30…).
      art.on("click", (event: Event) => {
        const prev = seekFlashRef.current;
        if (!isMobile || art.isLock || !prev || Date.now() - prev.at > 800) return;
        const rect = art.template.$player.getBoundingClientRect();
        const zone = tapZone((event as MouseEvent).clientX, rect.left, rect.width);
        if ((zone === "back" && prev.dir < 0) || (zone === "forward" && prev.dir > 0)) seekBy(prev.dir);
      });

      // Teclado (ArtPlayer ya trae ←/→ 5 s, ↑/↓ volumen y espacio).
      if (!isMobile) {
        art.hotkey.add("KeyJ", () => seekBy(-1));
        art.hotkey.add("KeyL", () => seekBy(1));
        art.hotkey.add("KeyK", () => art.toggle());
        art.hotkey.add("KeyM", () => (art.muted = !art.muted));
        art.hotkey.add("KeyF", () => (art.fullscreen = !art.fullscreen));
        for (let d = 0; d <= 9; d++) {
          art.hotkey.add(`Digit${d}`, () => {
            const to = percentSeek(d, art.duration);
            if (to !== null) art.seek = to;
          });
        }
      }

      // Reanudación: con HLS la hace hls.js (startPosition); en MP4/Safari se busca al cargar metadatos.
      let resumed = false;
      art.on("video:loadedmetadata", () => {
        // Deslizar el dedo de lado a lado del vídeo = ±2 min como máximo (por defecto, media duración).
        if (art.duration > 0) ArtplayerCtor.TOUCH_MOVE_RATIO = Math.min(0.5, 120 / art.duration);
        if (resumed || !resumeAt) return;
        resumed = true;
        if (Math.abs(art.currentTime - resumeAt) > 3) art.seek = resumeAt;
        art.notice.show = `Reanudando desde ${formatDuration(resumeAt)}`;
      });

      art.on("video:timeupdate", () => {
        const t = art.currentTime;
        const intro = source.skip?.intro;
        const inIntro = Boolean(intro && t >= intro[0] && t < intro[1] - 1);
        if (inIntro && prefsRef.current.autoSkipIntro && intro) {
          art.seek = intro[1];
          art.notice.show = "Opening saltado";
        } else {
          setShowSkip(inIntro);
        }
        save();
      });
      art.on("video:pause", () => {
        setShowSkip(false);
        save(true);
      });
      art.on("video:ended", () => {
        save(true);
        if (nextEpisodeHref && prefsRef.current.autoplayNext) setCountdown(NEXT_COUNTDOWN);
      });
      art.on("video:error", () => {
        if (source.type !== "hls") setError({ message: "No se ha podido cargar el vídeo." });
      });
    })().catch((err) => {
      console.error(err);
      setError({ message: "No se ha podido iniciar el reproductor." });
    });

    const onHide = () => {
      if (document.visibilityState === "hidden") save(true);
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);

    return () => {
      destroyed = true;
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
      save(true);
      hls?.destroy();
      artRef.current?.destroy(false);
      artRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- se reinicia por fuente/episodio/reintento
  }, [ready, source.url, episode, attempt]);

  // El indicador de rebobinado desaparece solo.
  useEffect(() => {
    if (!seekFlash) return;
    const id = window.setTimeout(() => {
      seekFlashRef.current = null;
      setSeekFlash(null);
    }, 700);
    return () => window.clearTimeout(id);
  }, [seekFlash]);

  // Cuenta atrás para el siguiente episodio.
  useEffect(() => {
    if (countdown === null || !nextEpisodeHref) return;
    if (countdown <= 0) {
      router.push(nextEpisodeHref);
      return;
    }
    const id = window.setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [countdown, nextEpisodeHref, router]);

  return (
    <div className="relative aspect-video w-full overflow-hidden bg-black md:rounded-xl">
      <div ref={containerRef} className="absolute inset-0" />

      {seekFlash && (
        <div
          key={seekFlash.at}
          aria-live="polite"
          className={`pointer-events-none absolute inset-y-0 z-20 flex w-1/3 items-center justify-center ${
            seekFlash.dir < 0 ? "left-0 rounded-r-[50%]" : "right-0 rounded-l-[50%]"
          } bg-white/10 animate-[fade-out_700ms_ease-out_forwards]`}
        >
          <span className="flex flex-col items-center gap-1 text-sm font-bold text-white drop-shadow">
            {seekFlash.dir < 0 ? <Rewind className="size-7" aria-hidden /> : <FastForward className="size-7" aria-hidden />}
            {seekFlash.dir < 0 ? "−" : "+"}
            {seekFlash.total} s
          </span>
        </div>
      )}

      {showSkip && source.skip?.intro && (
        <button
          type="button"
          onClick={() => {
            if (artRef.current && source.skip?.intro) artRef.current.seek = source.skip.intro[1];
            setShowSkip(false);
          }}
          className="btn absolute bottom-14 right-2 z-20 min-h-9 border border-white/30 bg-ink/80 px-3 text-xs text-fg backdrop-blur hover:bg-ink md:bottom-16 md:right-4 md:min-h-11 md:px-5 md:text-sm"
        >
          <SkipForward className="size-4" aria-hidden /> Saltar opening
        </button>
      )}

      {countdown !== null && nextEpisodeHref && (
        <div role="status" className="absolute inset-0 z-30 flex items-center justify-center bg-ink/85 p-4 text-center backdrop-blur-sm">
          <div>
            <p className="text-sm text-muted">Siguiente episodio en</p>
            <p className="font-display text-5xl font-extrabold">{countdown}</p>
            <div className="mt-5 flex justify-center gap-3">
              <button type="button" className="btn btn-primary" onClick={() => router.push(nextEpisodeHref)}>
                <SkipForward className="size-4" aria-hidden /> Ver ahora
              </button>
              <button type="button" className="btn btn-ghost border border-line" onClick={() => setCountdown(null)}>
                <X className="size-4" aria-hidden /> Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="absolute inset-0 z-40 flex items-center justify-center bg-ink/95 p-6 text-center">
          <div className="max-w-sm">
            <TriangleAlert className="mx-auto size-10 text-gold" aria-hidden />
            <p className="mt-3 font-semibold">{error.message}</p>
            <p className="mt-1 text-sm text-muted">Comprueba tu conexión e inténtalo de nuevo. Si el problema continúa, prueba más tarde.</p>
            {error.detail && <p className="mt-2 font-mono text-[11px] text-subtle">Código: {error.detail}</p>}
            <button type="button" className="btn btn-primary mt-5" onClick={() => setAttempt((a) => a + 1)}>
              <RotateCcw className="size-4" aria-hidden /> Reintentar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
