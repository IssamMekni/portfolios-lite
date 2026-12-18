"use client";

import {
  FolderKanban,
  Layers3,
  LayoutDashboard,
  Settings,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LiveStatusChip } from "./live-status-chip";

const navigationItems = [
  { href: "/dashboard", label: "Overview", Icon: LayoutDashboard },
  { href: "/dashboard/portfolios", label: "Portfolios", Icon: Layers3 },
  { href: "/dashboard/projects", label: "Projects", Icon: FolderKanban },
  { href: "/dashboard/profile", label: "Profile", Icon: UserRound },
  { href: "/dashboard/settings", label: "Settings", Icon: Settings },
];

function isActivePath(pathname: string, href: string) {
  return (
    pathname === href ||
    (href !== "/dashboard" && pathname.startsWith(`${href}/`))
  );
}

export function AppNavigation() {
  const pathname = usePathname();

  return (
    <>
      <aside
        aria-label="Dashboard sidebar"
        className="hidden w-60 shrink-0 flex-col border-r border-line bg-surface px-4 py-6 lg:flex"
      >
        <Link
          className="mb-8 inline-flex min-h-10 items-center px-2 text-lg font-semibold tracking-tight text-ink"
          href="/dashboard"
        >
          Portfolios
        </Link>
        <div className="mb-6 px-1">
          <div className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-subtle">
            Publishing status
          </div>
          <LiveStatusChip />
        </div>
        <nav aria-label="Primary" className="flex flex-col gap-1">
          {navigationItems.map(({ href, label, Icon }) => {
            const active = isActivePath(pathname, href);

            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                  active
                    ? "bg-accent-soft text-accent"
                    : "text-ink-muted hover:bg-canvas hover:text-ink"
                }`}
                href={href}
                key={href}
              >
                <Icon aria-hidden="true" className="size-4" />
                {label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <nav
        aria-label="Mobile dashboard navigation"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface px-1 pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {navigationItems.map(({ href, label, Icon }) => {
          const active = isActivePath(pathname, href);

          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium ${
                active ? "text-accent" : "text-ink-muted"
              }`}
              href={href}
              key={href}
            >
              <Icon aria-hidden="true" className="size-5" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
