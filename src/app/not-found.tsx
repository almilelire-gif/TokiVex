import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[70dvh] items-center justify-center pt-20 text-center">
      <div className="max-w-md">
        <img src="/brand/glyph-white.png" alt="" className="mx-auto size-20 opacity-80" />
        <h1 className="mt-4 text-3xl font-extrabold">Página no encontrada</h1>
        <p className="mt-2 text-muted">Lo que buscas no existe o ha cambiado de sitio.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/" className="btn btn-primary">Ir al inicio</Link>
          <Link href="/explorar" className="btn btn-ghost border border-line">Explorar</Link>
        </div>
      </div>
    </div>
  );
}
