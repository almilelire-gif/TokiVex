"use client";

import { useEffect } from "react";

/** Registra el service worker solo en producción (en desarrollo molesta con la caché). */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const onLoad = () => navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((err) => {
      console.warn("[TokiVex] No se pudo registrar el service worker:", err);
    });
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
  }, []);
  return null;
}
