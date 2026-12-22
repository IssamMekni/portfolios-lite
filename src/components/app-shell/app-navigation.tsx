"use client";

import {
  FolderKanban,
  Layers3,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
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
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      <aside
        aria-label="Dashboard sidebar"
        className={`hidden shrink-0 flex-col border-r border-line bg-surface py-6 transition-[width,padding] duration-200 lg:flex ${
          collapsed ? "w-16 px-2" : "w-60 px-4"
        }`}
      >
        <div
          className={`mb-8 flex min-h-10 items-center ${
            collapsed ? "justify-center" : "justify-between"
          }`}
        >
          <Link
            aria-label="Portfolios home"
            className={`inline-flex min-h-10 items-center text-lg font-semibold tracking-tight text-ink ${
              collapsed ? "justify-center" : "px-2"
            }`}
            href="/dashboard"
            title={collapsed ? "Portfolios home" : undefined}
          >
            {collapsed ? (
              <Layers3 aria-hidden="true" className="size-5" />
            ) : (
              "Portfolios"
            )}
          </Link>
          <button
            aria-controls="dashboard-primary-navigation"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={collapsed}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            onClick={() => setCollapsed((current) => !current)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            type="button"
          >
            {collapsed ? (
              <PanelLeftOpen aria-hidden="true" className="size-4" />
            ) : (
              <PanelLeftClose aria-hidden="true" className="size-4" />
            )}
          </button>
        </div>
        {!collapsed ? (
          <div className="mb-6 px-1">
            <div className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-subtle">
              Publishing status
            </div>
            <LiveStatusChip />
          </div>
        ) : null}
        <nav
          aria-label="Primary"
          className="flex flex-col gap-1"
          id="dashboard-primary-navigation"
        >
          {navigationItems.map(({ href, label, Icon }) => {
            const active = isActivePath(pathname, href);

            return (
              <Link
                aria-current={active ? "page" : undefined}
                aria-label={label}
                className={`inline-flex min-h-10 items-center rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-accent-soft text-accent"
                    : "text-ink-muted hover:bg-canvas hover:text-ink"
                } ${collapsed ? "justify-center px-0" : "gap-3 px-3"}`}
                href={href}
                key={href}
                title={collapsed ? label : undefined}
              >
                <Icon aria-hidden="true" className="size-4" />
                <span className={collapsed ? "sr-only" : undefined}>
                  {label}
                </span>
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
