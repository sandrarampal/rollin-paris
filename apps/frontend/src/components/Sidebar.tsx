"use client";

import {
  CalendarDays,
  Dices,
  LayoutDashboard,
  Megaphone,
  UserRound,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";
import useAuth from "@/hook/useAuth";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/campaign-opened", label: "Annonces", icon: Megaphone },
  { href: "/campaign-joined", label: "Mes campagnes", icon: Users },
  { href: "/sessions", label: "Sessions", icon: CalendarDays },
  { href: "/game-systems", label: "Systèmes de jeu", icon: Dices },
  { href: "/profile", label: "Mon profil", icon: UserRound },
];

export default function Sidebar() {
  const { user } = useAuth();
  const pathname = usePathname();

  // Un lien reste actif sur ses sous-pages (ex. /campaign-joined/123)
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    // Sur téléphone, la barre du bas (MobileTabBar) remplace la barre latérale
    <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-surface md:flex">
      <nav aria-label="Navigation principale" className="flex-1 p-3">
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-sm px-3 py-2 text-lead transition-colors ${
                    active
                      ? "bg-surface-raised text-gold"
                      : "text-foreground hover:bg-surface-raised hover:text-gold"
                  }`}
                >
                  <Icon className="size-4 shrink-0" aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {user && (
        <div className="flex items-center gap-3 border-t border-border px-4 py-3">
          <span
            className="flex size-8 shrink-0 items-center justify-center rounded-full border border-gold font-display text-label font-bold text-gold"
            aria-hidden
          >
            {user.pseudo.charAt(0).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1 truncate text-lead text-foreground">
            {user.pseudo}
          </span>
          <LogoutButton />
        </div>
      )}
    </aside>
  );
}
