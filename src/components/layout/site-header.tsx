"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { clsx } from "clsx";
import { Search } from "lucide-react";
import { Logo } from "./logo";
import { NAV_ITEMS, isActive } from "./nav-items";
import { SearchBox } from "@/components/catalog/search-box";
import { AccountButton } from "@/components/account/account-button";

export function SiteHeader() {
  const pathname = usePathname();
  const overlay = pathname === "/" || /^\/anime\/\d+/.test(pathname);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const solid = !overlay || scrolled;

  return (
    <header
      className={clsx(
        "fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)] transition-colors duration-300",
        solid ? "border-b border-line/60 bg-ink/95 backdrop-blur-md" : "bg-gradient-to-b from-ink/90 to-transparent",
      )}
    >
      <div className="container-page flex h-[var(--header-h)] items-center gap-6">
        <Logo />
        <nav aria-label="Principal" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {NAV_ITEMS.filter((i) => i.href !== "/cuenta").map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={clsx(
                      "relative flex h-[var(--header-h)] items-center px-3 text-sm font-semibold transition-colors",
                      active ? "text-fg" : "text-muted hover:text-fg",
                    )}
                  >
                    {item.label}
                    {active && <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-t bg-accent-fg" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden w-72 lg:block xl:w-80">
            <SearchBox />
          </div>
          <Link href="/explorar?buscar=1" className="btn btn-ghost btn-icon lg:hidden" aria-label="Buscar">
            <Search className="size-6" aria-hidden />
          </Link>
          <div className="hidden md:block">
            <AccountButton />
          </div>
        </div>
      </div>
    </header>
  );
}
