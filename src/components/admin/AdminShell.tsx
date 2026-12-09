"use client";

import { BarChart3, ExternalLink, Inbox, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useState, useSyncExternalStore } from "react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { personal } from "@/data/portfolio";
import { cn } from "@/lib/utils";
import { fetchSession, goToAdminLogin, signOut } from "@/services/adminService";
import { isAnalyticsOptedOut, setAnalyticsOptOut } from "@/services/analyticsService";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: BarChart3 },
  { href: "/admin/enquiries", label: "Enquiries", icon: Inbox },
] as const;

const monogram = personal.name
  .split(/\s+/)
  .map((part) => part[0])
  .slice(0, 2)
  .join("");

const optOutListeners = new Set<() => void>();

function subscribeOptOut(listener: () => void) {
  optOutListeners.add(listener);
  return () => optOutListeners.delete(listener);
}

function toggleOptOut(next: boolean) {
  setAnalyticsOptOut(next);
  optOutListeners.forEach((listener) => listener());
}

function TrackingToggle() {
  const optedOut = useSyncExternalStore(subscribeOptOut, isAnalyticsOptedOut, () => false);
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
      <input
        type="checkbox"
        checked={optedOut}
        onChange={(event) => toggleOptOut(event.target.checked)}
        className="size-4 accent-[var(--accent)]"
      />
      <span>
        <span className="hidden lg:inline">Exclude this browser from analytics</span>
        <span className="lg:hidden">Exclude my visits</span>
      </span>
    </label>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [email, setEmail] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchSession(controller.signal).then((result) => {
      if (result.ok) setEmail(result.session.email);
    });
    return () => controller.abort();
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    await signOut();
    goToAdminLogin();
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <header className="glass sticky top-0 z-30 border-b">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-accent font-display text-sm font-bold text-accent-ink">
              {monogram}
            </span>
            <div className="leading-tight">
              <p className="font-display text-base font-semibold tracking-tight text-ink">Portfolio Admin</p>
              <p className="max-w-48 truncate text-xs text-muted sm:max-w-64">{email ?? "Signed in"}</p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/"
              target="_blank"
              className="inline-flex size-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-ink/10 sm:w-auto sm:gap-2 sm:px-3"
            >
              <ExternalLink aria-hidden="true" className="size-4" />
              <span className="sr-only sm:not-sr-only sm:text-sm">View site</span>
            </Link>
            <ThemeToggle />
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex size-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-ink/10 disabled:opacity-60 sm:w-auto sm:gap-2 sm:px-3"
            >
              <LogOut aria-hidden="true" className="size-4" />
              <span className="sr-only sm:not-sr-only sm:text-sm">{signingOut ? "Signing out…" : "Sign out"}</span>
            </button>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pb-3 sm:px-6">
          <nav aria-label="Admin">
            <ul className="flex gap-1">
              {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                const active = pathname === href;
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors",
                        active ? "bg-accent text-accent-ink" : "text-muted hover:bg-ink/5 hover:text-ink",
                      )}
                    >
                      <Icon aria-hidden="true" className="size-4" />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <TrackingToggle />
        </div>
      </header>

      <main id="admin-main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>
    </div>
  );
}
