<p align="center">
  <img src="public/icons/icon-192.png" width="96" height="96" alt="Icono de TokiVex">
</p>

<h1 align="center">TokiVex</h1>

<p align="center">
  Plataforma web de anime para España: descubre series, guarda tu lista y retoma cada episodio donde lo dejaste, en el móvil o en el ordenador.<br>
  PWA instalable · Next.js 16 · Firebase opcional · interfaz en español de España
</p>

---

> **Contenido de vídeo.** TokiVex **solo reproduce vídeo con licencia**: tu catálogo propio o licenciado, o un vídeo de demostración con licencia abierta. **No** incluye *scrapers*, extractores ni proxies de webs de terceros. El proyecto original (Kitsune) sí los tenía; no se han portado por motivos legales y técnicos ([auditoría](docs/auditoria-kitsune.md)). Cuando una serie no está disponible, TokiVex muestra **dónde verla legalmente** (datos de AniList) y su tráiler oficial.

## Capturas

| Portada (escritorio) | Ficha de serie |
| --- | --- |
| ![Portada](public/screenshots/escritorio-inicio.png) | ![Ficha](docs/capturas/escritorio-ficha.png) |

| Reproductor (escritorio) | Móvil: portada · reproductor · calendario |
| --- | --- |
| ![Reproductor](docs/capturas/escritorio-reproductor.png) | <img src="public/screenshots/movil-inicio.png" width="130" alt="Portada móvil"> <img src="docs/capturas/movil-reproductor.png" width="130" alt="Reproductor móvil"> <img src="docs/capturas/movil-calendario.png" width="130" alt="Calendario móvil"> |

*Las capturas usan el catálogo de ejemplo con series ficticias (`TOKIVEX_CATALOG_SOURCE=fixtures`).*

## Características

- **Descubrimiento:** *hero* destacado, filas de Tendencias, Temporada actual, Más populares, Mejor valorados y Próximamente; buscador con sugerencias; filtros por género, formato, estado, temporada y año.
- **Ficha de serie:** sinopsis, datos técnicos, episodios con estado de visionado, tráiler (se carga solo al pulsar), plataformas oficiales, relacionados y recomendaciones. Incluye JSON-LD para SEO.
- **Reproductor (ArtPlayer + hls.js):** traducido al español de España; guarda el progreso y reanuda; botón «Saltar opening» o salto automático; cuenta atrás para el siguiente episodio; subtítulos según tus preferencias; HLS nativo en Safari/iOS; reintentos ante cortes de red y mensajes de error claros. En móvil: bloqueo de controles, ×2 manteniendo pulsado y giro automático en pantalla completa.
- **Rebobinado:** botones −10 s / +10 s en la barra; en móvil, **doble toque** a la izquierda/derecha (−10/+10 s, se acumula con toques seguidos) y en el centro para pausar; deslizar sobre el vídeo o arrastrar la línea de tiempo. Teclado: ←/→ 5 s, **J/L** 10 s, **K** o espacio pausa, **M** silencio, **F** pantalla completa, **0–9** saltan al 0–90 %.
- **Valoraciones y reseñas:** de 1 a 5 estrellas con media y reparto, reseña con título y aviso de *spoilers*, orden por fecha o nota, edición y borrado. Con cuenta son públicas (Firestore); sin cuenta se guardan en el dispositivo y se publican al iniciar sesión.
- **Mis listas:** lista con estados (Pendiente, Viendo, Completado, Abandonado) y «Continuar viendo».
- **Calendario semanal** en hora peninsular (`Europe/Madrid`, cambios de hora incluidos).
- **Cuentas opcionales** con Firebase (correo/contraseña y Google). Sin Firebase hay un **perfil local**, y al iniciar sesión los datos locales se suben a la cuenta.
- **PWA:** instalable en Android, iOS y escritorio; iconos *maskable*; atajos; página sin conexión (`public/offline.html`); caché prudente (nunca guarda vídeo).
- **Accesibilidad:** contraste AA, foco visible, ARIA, navegación por teclado, `prefers-reduced-motion`.

## Arquitectura

```mermaid
flowchart LR
  subgraph Navegador["Navegador / PWA"]
    UI["Páginas y componentes React"]
    Ctx["UserDataProvider"]
    Player["VideoPlayer<br/>ArtPlayer + hls.js"]
    SW["Service worker"]
  end
  subgraph Servidor["Servidor Next.js"]
    Pages["Server Components"]
    Cat["lib/catalog<br/>caché LRU + stale-if-error"]
    Str["lib/streaming<br/>proveedores con licencia"]
  end
  UI --> Ctx
  Ctx -->|UserDataRepository| Local[("localStorage<br/>perfil local")]
  Ctx -->|UserDataRepository| FS[("Cloud Firestore")]
  Ctx -->|AuthService| FA["Firebase Auth"]
  Pages --> Cat --> AniList["AniList GraphQL"]
  Pages --> Str --> CDN["Tu CDN / catálogo con licencia"]
  Player -->|HLS| CDN
```

```
src/
├── app/                      Rutas (App Router), metadatos, manifest, robots, sitemap
│   ├── page.tsx              Portada
│   ├── anime/[id]/           Ficha de serie
│   ├── ver/[id]/[episodio]/  Reproductor
│   ├── explorar/ calendario/ mis-listas/ cuenta/ legal/
│   └── api/buscar/           Sugerencias del buscador
├── components/
│   ├── catalog/              Hero, filas, tarjetas, episodios, buscador…
│   ├── player/               Reproductor e i18n de ArtPlayer
│   ├── account/              Cuenta, preferencias, Mis listas, instalar app
│   ├── layout/               Cabecera, barra inferior, pie, logotipo
│   └── providers/            Contexto de datos de usuario y registro del SW
├── lib/
│   ├── catalog/              AniList, datos de ejemplo, normalización, caché
│   ├── streaming/            Interfaz StreamProvider + proveedores
│   ├── data/                 Interfaces de datos + adaptadores local y Firestore + auth
│   ├── i18n/                 Traducciones y formato de fechas (Europe/Madrid)
│   └── config.ts             Variables de entorno tipadas
└── data/                     Catálogo de emisiones con licencia (JSON)
```

Decisiones clave (detalle en [docs/auditoria-kitsune.md](docs/auditoria-kitsune.md)):

- **Capa de datos desacoplada:** la interfaz solo conoce `UserDataRepository` y `AuthService` (`src/lib/data/types.ts`). Hay dos adaptadores, `LocalUserDataRepository` y `FirestoreUserDataRepository`. Para usar otra base de datos (PocketBase, Supabase, API propia) basta con implementar las mismas interfaces.
- **Firebase se carga bajo demanda:** si no está configurado, su SDK ni se descarga.
- **Catálogo:** AniList con una sola consulta GraphQL para toda la portada, caché en memoria por instancia y *stale-if-error*. Para varias réplicas se puede enchufar Redis implementando `CacheStore` (`src/lib/catalog/cache.ts`).
- **Vídeo:** el registro `src/lib/streaming/index.ts` recorre los proveedores por prioridad. El navegador pide el vídeo directamente a tu CDN; el servidor no hace de proxy.

## Puesta en marcha local

Requisitos: **Node.js 22** (vale ≥ 20.9) y npm.

```bash
git clone https://github.com/<tu-usuario>/TokiVex.git
cd TokiVex
npm ci
cp .env.example .env.local
npm run dev
```

Abre <http://localhost:3000>. Sin tocar nada más, TokiVex usa AniList para el catálogo, el **vídeo de demostración** para reproducir y el **perfil local** para tus datos.

Para trabajar sin conexión a AniList (en un tren, en CI…), pon `TOKIVEX_CATALOG_SOURCE=fixtures` en `.env.local`.

## Variables de entorno

| Variable | Obligatoria | Por defecto | Descripción |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | En producción | `http://localhost:3000` | URL pública (Open Graph, sitemap, robots) |
| `TOKIVEX_CATALOG_SOURCE` | No | `anilist` | `anilist` o `fixtures` (series ficticias sin red) |
| `TOKIVEX_DEMO_STREAMS` | No | `false` | `true`: todos los episodios reproducen el vídeo de demostración (CC BY) |
| `TOKIVEX_LICENSED_CATALOG_URL` | No | vacío | URL HTTPS de un JSON con tu catálogo de emisiones |
| `TMDB_API_KEY` | No | vacío | Sinopsis en español de TMDB (gratis, sin cuota mensual). Recomendado |
| `DEEPL_API_KEY` | No | vacío | Traduce las sinopsis de AniList al español de España (DeepL; las claves gratuitas acaban en `:fx`) |
| `GOOGLE_TRANSLATE_API_KEY` | No | vacío | Alternativa a DeepL (Google Cloud Translation) |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Para cuentas | vacío | Configuración web de Firebase |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Para cuentas | vacío | ″ |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Para cuentas | vacío | ″ |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Para cuentas | vacío | ″ |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | No | vacío | ″ (no se usa todavía) |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | No | vacío | ″ |
| `NEXT_PUBLIC_FIREBASE_USE_EMULATORS` | No | `false` | `true`: usa los emuladores locales de Auth y Firestore |

> Las variables `NEXT_PUBLIC_*` se incrustan en el JavaScript del navegador. La configuración web de Firebase **no es secreta** (la protegen las reglas de seguridad), pero se mantiene fuera del código para no publicar el identificador de tu proyecto. Nunca subas `.env.local`.

## Firebase Authentication y Cloud Firestore

1. Crea un proyecto en <https://console.firebase.google.com> y, dentro, una **app web**. Copia su configuración en `.env.local`.
2. **Authentication → Sign-in method:** activa *Correo electrónico/contraseña* y *Google*. En *Settings → Authorized domains*, añade tu dominio de producción.
3. **Firestore Database:** créala en modo producción, en una región europea (p. ej. `europe-southwest1`, Madrid).
4. Despliega las reglas con la CLI:

   ```bash
   npm install -g firebase-tools
   firebase login
   cp .firebaserc.example .firebaserc   # pon el ID de tu proyecto
   firebase deploy --only firestore:rules,firestore:indexes
   ```

### Estructura de datos

```
users/{uid}                          { displayName, preferences, createdAt, updatedAt }
users/{uid}/watchlist/{animeId}      { animeId, title, cover, status, addedAt, updatedAt }
users/{uid}/progress/{animeId}_{ep}  { animeId, episode, position, duration, completed, title, cover, updatedAt }
users/{uid}/history/{animeId}        último episodio visto de cada serie (para «Continuar viendo»)
reviews/{animeId}/items/{uid}        { animeId, uid, authorName, rating 1–5, title, body, spoiler, createdAt, updatedAt }
```

- Las reseñas se leen sin sesión, pero cada usuario solo escribe **la suya** (id del documento = su uid). La media y el reparto usan consultas de agregación (`count`/`average`), que cuestan 1 lectura por cada 1000 reseñas. Para moderar, borra documentos desde la consola de Firebase.

- `firestore.rules` solo deja que cada usuario lea y escriba **sus** documentos, con validación estricta de campos, tipos, rangos e identificadores. Cualquier otra ruta queda denegada.
- No hacen falta índices compuestos: las consultas usan índices simples automáticos.
- **Coste:** el progreso se guarda cada 30 s y siempre al pausar o salir (2 escrituras: `progress` y `history`). Un episodio de 24 min son unas 100 escrituras. Ajusta `SAVE_EVERY_MS` en `src/components/player/video-player.tsx` según tu presupuesto y consulta los precios vigentes de Firestore.
- **Sin conexión:** Firestore usa caché persistente en IndexedDB.

### Emuladores (desarrollo sin tocar producción)

```bash
npm run emulators                                   # Auth :9099, Firestore :8080, UI :4000
NEXT_PUBLIC_FIREBASE_USE_EMULATORS=true npm run dev  # en otra terminal (con la config web en .env.local)
```

## Sinopsis en español

AniList solo ofrece las sinopsis en inglés. TokiVex busca la versión en español por este orden:

1. **TMDB** (`TMDB_API_KEY`): sinopsis en español de España escritas por personas. Es gratis, sin tarjeta y sin cuota mensual. Solo se acepta un resultado si el título coincide exactamente y es animación; ante la duda, no se muestra nada de TMDB. Saca la clave en <https://www.themoviedb.org/settings/api>.
2. **Traducción automática** (`DEEPL_API_KEY` o `GOOGLE_TRANSLATE_API_KEY`), opcional, para las series que TMDB no tenga en español.
3. Si no hay nada de lo anterior, se muestra el **original en inglés** y la ficha lo indica.

Cada resultado se guarda 30 días en la caché de datos de Next.js, que en Vercel persiste entre visitas. Solo se consultan la ficha de cada serie y las diapositivas del banner de portada.

## Añadir contenido con licencia

Opción A, **JSON en el repositorio**: añade entradas a `src/data/licensed-streams.json` (formato de ejemplo en `src/data/licensed-streams.example.json`):

```json
{
  "anilistId": 123456,
  "episode": 1,
  "url": "https://cdn.tu-dominio.es/anime/123456/ep1/master.m3u8",
  "type": "hls",
  "audioLanguage": "ja",
  "attribution": "© Titular. Emitido bajo licencia para España.",
  "subtitles": [{ "lang": "es-ES", "label": "Español (España)", "url": "https://cdn.tu-dominio.es/…/es-ES.vtt", "default": true }],
  "skip": { "intro": [90, 180] }
}
```

Opción B, **catálogo remoto**: publica ese mismo JSON en una URL HTTPS y defínela en `TOKIVEX_LICENSED_CATALOG_URL` (se recarga cada 5 min).

Opción C, **proveedor propio** (Mux, Cloudflare Stream, Firestore con Admin SDK…): implementa `StreamProvider` (`src/lib/streaming/types.ts`) y regístralo en `src/lib/streaming/index.ts`.

Tu CDN debe permitir CORS desde tu dominio para los `.m3u8`, segmentos y `.vtt`. **Desactiva** `TOKIVEX_DEMO_STREAMS` en producción.

## PWA: instalación y pruebas en móvil y PC

- **Android / Chrome / Edge:** menú → «Instalar app», o el botón «Instalar app» en *Cuenta*.
- **iPhone / iPad (Safari):** Compartir → «Añadir a pantalla de inicio».
- **Escritorio:** icono de instalar en la barra de direcciones.

El service worker **solo se registra en producción** y requiere HTTPS (o `localhost`). Para probar en tu móvil:

```bash
npm run build && npm start                    # producción en :3000
# En la misma red Wi-Fi, abre http://<IP-de-tu-PC>:3000 en el móvil para ver el diseño.
```

Para **instalar** la PWA desde el móvil hace falta HTTPS con un certificado válido; con uno autofirmado (`next dev --experimental-https`) el service worker no llega a registrarse. Lo más sencillo es un túnel HTTPS temporal hacia tu `localhost:3000` (por ejemplo, Cloudflare Tunnel o ngrok) o desplegar una versión de vista previa.

Para depurar: Chrome DevTools → *Application* (Manifest, Service workers); en Android, `chrome://inspect` con el móvil por USB. Lighthouse → categoría PWA.

Los iconos se generan a partir de `assets/brand/tokivex-icon-source.png` con `npm run icons`. El script extrae el glifo y lo recompone en todos los tamaños: favicon, 192, 256, 384, 512, *maskable*, apple-touch e imagen Open Graph.

## Pruebas y calidad

```bash
npm run lint         # ESLint (reglas de Next.js, React Hooks, jsx-a11y)
npm run typecheck    # TypeScript estricto
npm test             # Vitest: capa de datos, zona horaria de Madrid, temporadas, normalización
npm run test:rules   # Reglas de Firestore y adaptador contra el emulador (requiere Java y firebase-tools)
npm run build        # Build de producción
```

El workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) ejecuta todo lo anterior en cada *push* a `main` y en cada *pull request*.

## Despliegue

TokiVex usa SSR y rutas de API, así que **no funciona en GitHub Pages**. Opciones compatibles (`output: "standalone"`):

- **Firebase App Hosting** (recomendado si usas Firebase): conecta el repositorio de GitHub desde la consola (*App Hosting → Get started*). La configuración está en `apphosting.yaml`; descomenta y rellena allí las variables `NEXT_PUBLIC_FIREBASE_*`.
- **Vercel:** importa el repositorio y define las variables de entorno.
- **Docker:**

  ```bash
  docker build -t tokivex \
    --build-arg NEXT_PUBLIC_SITE_URL=https://tokivex.example.es \
    --build-arg NEXT_PUBLIC_FIREBASE_API_KEY=... \
    --build-arg NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=... \
    --build-arg NEXT_PUBLIC_FIREBASE_PROJECT_ID=... \
    --build-arg NEXT_PUBLIC_FIREBASE_APP_ID=... .
  docker run -p 3000:3000 -e TOKIVEX_DEMO_STREAMS=false tokivex
  ```

Antes de lanzar en producción, revisa este checklist:

- [ ] `NEXT_PUBLIC_SITE_URL` apunta a tu dominio y `TOKIVEX_DEMO_STREAMS=false`.
- [ ] Reglas de Firestore desplegadas y dominio autorizado en Firebase Auth.
- [ ] Solo hay contenido del que tienes derechos en el catálogo de emisiones, y tu CDN permite CORS.
- [ ] Textos legales (aviso legal, privacidad, cookies) adaptados a tu caso y al RGPD/LSSI.
- [ ] Uso de la API de AniList conforme a sus condiciones (el uso comercial requiere su autorización).

## Publicar en GitHub

Este directorio **ya es un repositorio Git**: no hace falta `git init`. Desde la carpeta del proyecto:

```bash
git add -A
git commit -m "feat: rebobinado y reseñas"
git branch -M main
git remote add origin https://github.com/<tu-usuario>/TokiVex.git   # solo la primera vez
git push -u origin main
```

Si empiezas en una carpeta nueva sin historial:

```bash
git init -b main
git add .
git commit -m "feat: TokiVex, primera versión"
git remote add origin https://github.com/<tu-usuario>/TokiVex.git
git push -u origin main
```

Con GitHub CLI (crea el repositorio y sube el código en un paso):

```bash
gh auth login
gh repo create TokiVex --private --source . --remote origin --push
```

Flujo de trabajo recomendado:

```bash
git switch -c feat/mi-cambio
git commit -am "feat: describe el cambio"
git push -u origin feat/mi-cambio
gh pr create --fill
```

## Créditos y licencia

- Basado en [Kitsune](https://github.com/Dovakiin0/Kitsune), © 2026 Dovakiin0 (MIT). TokiVex reescribe la mayor parte del código; se conservan la licencia y la atribución.
- Datos de series: [AniList](https://anilist.co). Vídeo de demostración: «Big Buck Bunny», © Blender Foundation, CC BY 3.0.
- Licencia: [MIT](LICENSE).
