import { clsx } from "clsx";

/** Contenedor estándar para páginas con cabecera fija. */
export function PageShell({ title, description, children, actions, className }: { title: string; description?: string; children: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <div className={clsx("container-page pt-[calc(var(--header-h)+env(safe-area-inset-top)+1.5rem)]", className)}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold md:text-3xl">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted md:text-base">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </div>
  );
}
