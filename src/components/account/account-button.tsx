"use client";

import Link from "next/link";
import { CircleUser } from "lucide-react";
import { useUserData } from "@/components/providers/user-data-provider";

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
}

export function AccountButton() {
  const { user } = useUserData();
  return (
    <Link href="/cuenta" className="btn btn-ghost btn-icon" aria-label={user.isLocal ? "Cuenta: iniciar sesión" : `Cuenta de ${user.displayName}`}>
      {user.isLocal ? (
        <CircleUser className="size-7" aria-hidden />
      ) : user.photoURL ? (
        <img src={user.photoURL} alt="" className="size-8 rounded-full" referrerPolicy="no-referrer" />
      ) : (
        <span className="flex size-8 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">{initials(user.displayName)}</span>
      )}
    </Link>
  );
}
