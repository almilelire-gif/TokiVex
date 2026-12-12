import { MediaRowSkeleton } from "@/components/catalog/media-row";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Cargando">
      <div className="skeleton h-[60svh] rounded-none md:h-[70vh]" />
      <MediaRowSkeleton />
      <MediaRowSkeleton />
    </div>
  );
}
