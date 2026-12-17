"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/analytics", label: "Analytics", tour: "nav-analytics" },
  { href: "/profile", label: "Profile", tour: "nav-profile" },
];

function NavLinks() {
  const pathname = usePathname() ?? "";

  return (
    <nav
      aria-label="Primary"
      className="flex h-full items-center gap-5 sm:gap-7"
    >
      {NAV_ITEMS.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            data-tour={item.tour}
            aria-current={active ? "page" : undefined}
            className={`relative flex h-full items-center text-xs font-medium transition-colors sm:text-sm ${
              active
                ? "font-semibold text-violet-700"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>{item.label}</span>
            {active && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-0.5 bg-violet-600"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function NavLinksFallback() {
  return (
    <nav
      aria-label="Primary"
      className="flex h-full items-center gap-5 sm:gap-7"
    >
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          data-tour={item.tour}
          className="flex h-full items-center text-xs font-medium text-slate-600 transition-colors hover:text-slate-900 sm:text-sm"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-white text-slate-900 antialiased">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2.5 text-sm font-semibold tracking-tight text-slate-900"
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-xs bg-violet-600"
            />
            <span>Intervue</span>
          </Link>

          <Suspense fallback={<NavLinksFallback />}>
            <NavLinks />
          </Suspense>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
