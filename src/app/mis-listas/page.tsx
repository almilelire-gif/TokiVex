import type { Metadata } from "next";
import { Suspense } from "react";
import { PageShell } from "@/components/ui/page-shell";
import { MyLists } from "@/components/account/my-lists";

export const metadata: Metadata = { title: "Mis listas", robots: { index: false } };

export default function MyListsPage() {
  return (
    <PageShell title="Mis listas" description="Tus series guardadas y los episodios que tienes a medias.">
      <Suspense fallback={<div className="skeleton h-64" />}>
        <MyLists />
      </Suspense>
    </PageShell>
  );
}
