# Sistema visual de TokiVex

## Punto de partida

- **Icono de TokiVex:** glifo blanco (criatura de pelo puntiagudo, ojos rasgados y sonrisa dentada) sobre un cuadrado redondeado azul marino con degradado vertical (`#14284f` → `#0c1730`), presentado sobre negro tinta (`#0b0d12`). Comunica personalidad (algo traviesa), alto contraste y formas angulosas.
- **Capturas de referencia (estilo Crunchyroll):** tema oscuro, *hero* a pantalla completa con título grande, géneros, sinopsis corta y un CTA ancho («Empezar a ver E1») junto a un botón de marcador; filas horizontales de pósteres 2:3 con título y metadatos debajo; barra de pestañas inferior de 5 iconos en móvil.

**Se toma** la jerarquía y los patrones de navegación, que son convenciones del sector. **No se copia** su marca: ni el naranja corporativo, ni el logotipo, ni sus textos. La paleta sale del icono de TokiVex.

## Paleta (tokens en `src/app/globals.css`)

| Token | Valor | Uso | Contraste |
| --- | --- | --- | --- |
| `ink` | `#0b0d12` | Fondo base (el del icono) | n/a |
| `surface` / `surface-2` / `surface-3` | `#12151d` / `#1a1f2b` / `#232a3a` | Tarjetas, campos, estados *hover* | n/a |
| `line` | `#262d3d` | Bordes y separadores | n/a |
| `brand` / `brand-2` | `#14284f` / `#1d3a73` | Azul marino del icono | n/a |
| `accent` | `#2f62e8` | CTA principal (texto blanco) | 5,2:1 ✔ AA |
| `accent-fg` | `#8fb0ff` | Enlaces, foco, pestaña activa | 9,1:1 ✔ |
| `live` | `#ff5c7a` | Badge «En emisión» (texto tinta) | 6,5:1 ✔ |
| `gold` | `#f5c04a` | Puntuación, «Próximamente», demo | 11,6:1 ✔ |
| `fg` / `muted` / `subtle` | `#f2f4f8` / `#aab3c5` / `#7e889d` | Texto principal / secundario / terciario | 17,6 / 9,2 / 5,5:1 ✔ |

## Tipografía

- **Outfit** (600–800) para títulos: geométrica y con carácter, encaja con las formas angulosas del glifo.
- **Inter** para la interfaz y los textos largos.
- Se sirven con `next/font`, autoalojadas: sin peticiones a Google desde el navegador.
- Los inputs usan 16 px para que iOS no haga zoom al enfocarlos.

## Componentes

| Componente | Archivo | Notas |
| --- | --- | --- |
| Hero destacado | `components/catalog/hero-carousel.tsx` | Póster vertical en móvil y banner + *key art* en escritorio. Autoavance de 8 s que se pausa con *hover*, foco, pestaña oculta o `prefers-reduced-motion`. Gestos de deslizar y flechas de teclado. ARIA de carrusel |
| Fila horizontal | `media-row.tsx` + `rail-scroller.tsx` | Scroll nativo con *snap* (táctil y trackpad). Flechas solo con puntero fino y ≥ 768 px. Columnas: 40 % → 27 % → 21 % → 16 % → 13 % |
| Tarjeta de serie | `media-card.tsx` | Póster 2:3, badges de estado, puntuación, título en 2 líneas y metadatos «Serie · 2026 · 24 ep.» |
| Continuar viendo | `continue-watching.tsx` | Tarjeta 16:9 con barra de progreso y «quedan 12:30» |
| Lista de episodios | `episode-list.tsx` | Visto / a medias / no disponible, por rangos de 50 en series largas |
| Navegación | `layout/site-header.tsx`, `layout/mobile-tab-bar.tsx` | Cabecera transparente sobre el *hero* que se vuelve sólida al hacer scroll. Barra inferior de 5 pestañas en móvil, oculta en el reproductor |
| Reproductor | `player/video-player.tsx` | Ver la sección de reproducción del README |

## Diseño adaptable y ergonomía

- **Móvil primero.** Zonas táctiles de 44 px como mínimo (`.btn`, pestañas de 64 px de alto) y navegación principal en la barra inferior, al alcance del pulgar.
- **Áreas seguras.** `viewport-fit=cover` y `env(safe-area-inset-*)` en la cabecera, la barra inferior y los márgenes laterales.
- **Sin desbordes horizontales.** `overflow-x: hidden` en `body`, carruseles con `overscroll-behavior-x: contain`, y la prueba automática de capturas mide `scrollWidth`.
- **Escritorio.** Contenedor de hasta 1680 px con márgenes de 16, 32 y 56 px. La ficha usa dos columnas (episodios + barra lateral) y el reproductor muestra la lista de episodios a la derecha.
- **PWA.** Orientación libre para ver vídeo en horizontal, `display: standalone` y atajos a Mis listas, Calendario y Explorar.

## Accesibilidad

- `lang="es-ES"`, enlace «Saltar al contenido» y foco visible propio (`:focus-visible`).
- `aria-current` en la navegación, `aria-pressed` en el botón de marcador y *combobox* accesible en el buscador (flechas, Intro, Escape).
- Esqueletos de carga (`loading.tsx`, `.skeleton`) y estados vacíos y de error redactados en español.
- Respeta `prefers-reduced-motion`.
