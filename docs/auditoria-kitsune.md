# Auditoría técnica de `Dovakiin0/Kitsune`

Revisión del repositorio original hecha sobre el commit `c7fa855` (18-11-2026), clonado y leído archivo a archivo antes de diseñar TokiVex. Todo lo que aparece aquí está comprobado en el código; lo que no se ha podido verificar se indica como tal.

## 1. Stack detectado

| Área | Kitsune (verificado en `package.json` y código) |
| --- | --- |
| Framework | Next.js `^16.4.2`, App Router, `output: "standalone"` |
| Lenguaje | TypeScript `^5.9.3` en la app; **JavaScript sin tipar** en todo `src/lib/providers/**` (~20 archivos) |
| UI | React 19.3, Tailwind CSS 4, shadcn/ui (13 paquetes Radix), framer-motion, embla-carousel, sonner, next-themes |
| Estado y datos | TanStack Query 5, Zustand 5 (auth persistida en localStorage), axios |
| Gestor de paquetes | npm (`package-lock.json`) |
| Reproductor | ArtPlayer 5.3 + hls.js 1.7 + plugins `ambilight` y `hls-control`; salto de opening/ending con AniSkip (`src/lib/art-player-skip.ts`) |
| Metadatos | API GraphQL pública de AniList (`src/lib/anilist.ts`), con caché Redis + memoria y deduplicación de peticiones |
| Vídeo | 12 *scrapers* de webs de terceros (`src/lib/providers/providers/*.js`: anikoto, animedunya, animegg, animenosub, animeonsen, anipm, aniwaves, anizone, kickassanime, mkissa, reanime, senshi) y 7 extractores de reproductores embebidos (`src/lib/providers/extractors/*.js`) |
| Red | `wreq-js` (imita la huella TLS de un navegador para pasar protecciones anti-bots); proxy HLS en `/api/proxy` que reescribe y **descifra** manifiestos (`decryptFlixManifest`, `unwrapFlixImageSegment` en `src/lib/hls-proxy.ts`) |
| Companion | App de escritorio en Go (`companion/`) que, según su README, sirve para «bypass ISP blocks, Cloudflare challenges, and browser CORS» |
| Autenticación y BD | PocketBase (SDK de cliente). Colecciones (`docs/pb.json`): `users`, `bookmarks`, `watched`, `comments`, `sys_source_available` |
| Caché | Redis opcional (`REDIS_URL`) con alternativa en memoria |
| PWA | `public/manifest.json` estático (nombre Kitsune, `orientation: portrait-primary`, sin iconos *maskable*) y un `sw.js` + `workbox-*.js` precompilados y versionados en git |
| Tests | `node --test tests/providers.test.mjs` (solo proveedores) |
| Despliegue | Dockerfile multietapa, `docker-compose.yml` con Redis y workflow que publica en Docker Hub y actualiza un repo privado de infraestructura por SSH |
| Licencia | MIT, © 2026 Dovakiin0 |

## 2. Dependencias críticas y limitaciones

1. **El vídeo depende por completo de webs sin licencia.** Cada proveedor busca la serie en un sitio de terceros, extrae el enlace del reproductor y lo pasa por el proxy. Si esos sitios cambian (pasa a menudo), la reproducción se rompe.
2. **Riesgo legal en España.** Ofrecer al público obras protegidas sin autorización es comunicación pública no autorizada según la Ley de Propiedad Intelectual, y puede acarrear responsabilidad civil y penal (art. 270 del Código Penal). Además, los operadores españoles bloquean por orden judicial dominios de este tipo, que es precisamente lo que el *companion* intenta sortear.
3. **Evasión técnica.** `wreq-js`, el descifrado de manifiestos y el *companion* existen para esquivar protecciones de terceros (anti-bots, CORS, bloqueos de ISP). No son piezas neutrales que se puedan "reutilizar con otro origen".
4. **Acoplamiento a PocketBase.** Los *hooks* (`use-get-bookmark.tsx`, `use-comments.ts`…) llaman a `pb.collection(...)` directamente desde los componentes. Cambiar de backend obliga a tocar la interfaz.
5. **Proxy de vídeo en el servidor.** Todo el tráfico de vídeo pasa por `/api/proxy`: es caro en ancho de banda y responsabiliza al operador del contenido.
6. **PWA mejorable.** Orientación forzada en vertical (incómoda para vídeo), sin icono *maskable* y con un service worker generado que nadie mantiene a mano.
7. **Idioma.** La interfaz está en inglés y los horarios no se presentan en hora peninsular.

## 3. Qué se reutiliza, qué se refactoriza y qué se reemplaza

| Pieza de Kitsune | Decisión en TokiVex | Motivo |
| --- | --- | --- |
| Next.js App Router + Tailwind 4 + TypeScript | **Se mantiene** (Next 16.5, Tailwind 4.3, TS 5.9 estricto) | Base sólida y vigente |
| AniList como fuente de metadatos | **Se reutiliza el enfoque**, reescrito (`src/lib/catalog/anilist.ts`) | API pública y fiable. La portada se pide en **una sola** consulta GraphQL con alias para respetar el límite de peticiones |
| Caché con deduplicación (`anilistQuery`) | **Se refactoriza** (`src/lib/catalog/cache.ts`): LRU en memoria + *stale-if-error* tras la interfaz `CacheStore` | Sin Redis obligatorio; se puede enchufar Redis o Memorystore |
| ArtPlayer + hls.js | **Se mantiene y se mejora** (`src/components/player/video-player.tsx`) | Español de España, reintentos de red, recuperación de errores de medio, HLS nativo en Safari, progreso persistente, reanudación, salto de opening y siguiente episodio |
| PocketBase | **Se reemplaza** por Firebase Auth + Firestore **detrás de interfaces** (`UserDataRepository`, `AuthService`), con adaptador local | Ver sección 4 |
| `bookmarks` / `watched` | **Se rediseñan** como `watchlist`, `progress` y `history` en Firestore | Lecturas baratas para "Continuar viendo" |
| Zustand, TanStack Query, axios, framer-motion, shadcn/Radix | **Se eliminan** | Server Components + un contexto React cubren el caso; menos JS en móvil |
| Manifest + Workbox precompilado | **Se reemplazan** por `src/app/manifest.ts` y un `public/sw.js` legible | Iconos *maskable*, orientación libre, atajos y capturas |
| Scrapers, extractores, `wreq-js`, `/api/proxy`, *companion* | **No se portan** | Motivos legales y técnicos de la sección 2. Se sustituyen por una capa de proveedores de vídeo **con licencia** (`src/lib/streaming`) |
| Comentarios (`comments` en PocketBase) | **Sustituidos por valoraciones y reseñas** (`reviews/{animeId}/items/{uid}` en Firestore, `src/components/catalog/reviews-section.tsx`) | Una reseña por usuario y serie, reglas validadas; moderación desde la consola |
| Importación de AniList, mapa de calor del perfil | **Fuera del alcance** | Se pueden añadir sobre la misma capa de datos |
| Dockerfile standalone | **Se mantiene**, actualizado (Node 22, `npm ci`, *healthcheck*) | |
| Workflow de Docker Hub + repo de infraestructura | **Se reemplaza** por CI de calidad (lint, tipos, tests, build, reglas de Firestore) | El original depende de secretos y de un repo privado del autor |

## 4. Firestore frente a otras bases de datos

**Firestore para los datos de usuario:** perfil, preferencias, lista, progreso e historial.

- Son documentos pequeños por usuario y sin relaciones complejas, el caso ideal para una base documental.
- Firebase Auth + reglas de seguridad permiten prescindir de un backend propio: cada usuario solo accede a `users/{uid}/**` (ver `firestore.rules`, probado contra el emulador).
- La caché persistente de Firestore (IndexedDB) hace que la lista y el historial funcionen sin conexión, algo coherente con la PWA.
- **Coste:** Firestore cobra por lectura y escritura. Por eso el progreso se guarda cada 30 s (y al pausar o salir), y "Continuar viendo" lee la colección desnormalizada `history` (un documento por serie) en lugar de agrupar episodios.

**Lo que NO va a Firestore:**

- **Metadatos del catálogo:** se leen de AniList y se cachean. Duplicarlos en Firestore solo añadiría coste y desfase.
- **Caché del servidor:** memoria (o Redis si hay varias réplicas, implementando `CacheStore`).
- **Catálogo de emisiones con licencia:** JSON versionado o remoto (`TOKIVEX_LICENSED_CATALOG_URL`). Si crece, puede pasar a Firestore leído desde el servidor con el Admin SDK, como un nuevo `StreamProvider`.

**Alternativas.** Si se prefiere seguir con PocketBase, Supabase o una API propia, basta con implementar `UserDataRepository` y `AuthService` (`src/lib/data/types.ts`). La interfaz de usuario no cambia.

## 5. Revisión posterior: «los vídeos no se reproducen»

- **Causa:** no es un fallo del reproductor. En Kitsune el vídeo salía de los *scrapers* y del proxy, que TokiVex no incluye. Sin catálogo con licencia y con `TOKIVEX_DEMO_STREAMS` sin definir, ningún episodio tiene fuente y se muestra el tráiler.
- **Cambio:** con `npm run dev` el vídeo de demostración se activa solo si la variable no está definida. En producción hay que añadir fuentes con licencia (`src/data/licensed-streams.json` o `TOKIVEX_LICENSED_CATALOG_URL`).
- **Rebobinado:** se añaden los botones ±10 s, el doble toque por zonas en móvil (ArtPlayer pausaba con el doble toque) y los atajos J/K/L/M/F/0–9 (`src/components/player/seek.ts`, con tests).
