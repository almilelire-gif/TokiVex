"use client";

import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="container-page flex min-h-[70dvh] items-center justify-center pt-20 text-center">
      <div role="alert" className="max-w-md">
        <TriangleAlert className="mx-auto size-12 text-gold" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold">Algo ha fallado</h1>
        <p className="mt-2 text-muted">Ha ocurrido un error inesperado. Puedes intentarlo de nuevo.</p>
        {error.digest && <p className="mt-2 font-mono text-xs text-subtle">Referencia: {error.digest}</p>}
        <button type="button" onClick={reset} className="btn btn-primary mt-6">Reintentar</button>
      </div>
    </div>
  );
}
