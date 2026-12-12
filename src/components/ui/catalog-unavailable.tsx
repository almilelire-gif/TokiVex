import Link from "next/link";
import { WifiOff } from "lucide-react";

/** Estado de error elegante cuando el catálogo (AniList) no responde. */
export function CatalogUnavailable({ retryHref = "/" }: { retryHref?: string }) {
  return (
    <div role="alert" className="mx-auto my-16 max-w-md rounded-2xl border border-line bg-surface p-8 text-center">
      <WifiOff className="mx-auto size-10 text-subtle" aria-hidden />
      <h2 className="mt-4 text-xl font-bold">El catálogo no responde</h2>
      <p className="mt-2 text-sm text-muted">
        No hemos podido cargar la información de las series. Puede ser un problema temporal de conexión o del proveedor de datos.
      </p>
      <Link href={retryHref} className="btn btn-primary mt-6">Reintentar</Link>
    </div>
  );
}
