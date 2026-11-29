"use client";

import {
  CalendarDays,
  LayoutDashboard,
  Megaphone,
  UserRound,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Barre de navigation du bas, sur téléphone uniquement (la barre latérale
// prend le relais à partir de md). « Systèmes de jeu » est accessible depuis
// le profil, d'où l'onglet Profil actif sur ces pages.
const TABS = [
  {
    href: "/dashboard",
    label: "Accueil",
    icon: LayoutDashboard,
    paths: ["/dashboard"],
  },
  {
    href: "/campaign-opened",
    label: "Annonces",
    icon: Megaphone,
    paths: ["/campaign-opened"],
  },
  {
    href: "/campaign-joined",
    label: "Campagnes",
    icon: Users,
    paths: ["/campaign-joined"],
  },
  {
    href: "/sessions",
    label: "Séances",
    icon: CalendarDays,
    paths: ["/sessions"],
  },
  {
    href: "/profile",
    label: "Profil",
    icon: UserRound,
    paths: ["/profile", "/game-systems"],
  },
];

export default function MobileTabBar() {
  const pathname = usePathname();

  // Un onglet reste actif sur ses sous-pages (ex. /campaign-joined/123)
  const isActive = (paths: string[]) =>
    paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border-strong bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-5">
        {TABS.map(({ href, label, icon: Icon, paths }) => {
          const active = isActive(paths);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 text-caption transition-colors ${
                  active ? "text-gold" : "text-muted hover:text-foreground"
                }`}
              >
                <Icon className="size-5 shrink-0" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
