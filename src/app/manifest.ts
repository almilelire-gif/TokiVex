import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "TokiVex",
    short_name: "TokiVex",
    description: siteConfig.description,
    lang: "es-ES",
    dir: "ltr",
    start_url: "/?origen=pwa",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone"],
    // "any" para permitir vídeo en horizontal (Kitsune forzaba portrait-primary).
    orientation: "any",
    background_color: "#0b0d12",
    theme_color: "#0b0d12",
    categories: ["entertainment", "video"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-256.png", sizes: "256x256", type: "image/png", purpose: "any" },
      { src: "/icons/icon-384.png", sizes: "384x384", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    screenshots: [
      { src: "/screenshots/movil-inicio.png", sizes: "780x1688", type: "image/png", form_factor: "narrow", label: "Portada de TokiVex en el móvil" },
      { src: "/screenshots/escritorio-inicio.png", sizes: "2560x1440", type: "image/png", form_factor: "wide", label: "Portada de TokiVex en el ordenador" },
    ],
    shortcuts: [
      { name: "Mis listas", url: "/mis-listas", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Calendario", url: "/calendario", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Explorar", url: "/explorar", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
