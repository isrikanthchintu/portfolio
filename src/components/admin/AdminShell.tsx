"use client";

import { BarChart3, ExternalLink, Inbox, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useState, useSyncExternalStore } from "react";
import { Button, buttonStyles } from "@/components/ui/Button";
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
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-(--z-toast) focus:rounded-full focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ink focus:shadow-overlay"
      >
        Skip to content
      </a>
      <header className="glass sticky top-0 z-(--z-sticky) border-b">
        <div className="container-wide flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent font-display text-sm font-bold text-accent-ink">
              {monogram}
            </span>
            <div className="min-w-0 leading-tight">
              <p className="font-display text-base font-semibold tracking-tight text-ink">Portfolio Admin</p>
              <p className="max-w-48 truncate text-xs text-muted sm:max-w-64">{email ?? "Signed in"}</p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonStyles({ variant: "subtle", size: "icon" }), "sm:w-auto sm:px-3 sm:text-sm")}
            >
              <ExternalLink aria-hidden="true" className="size-4" />
              <span className="sr-only sm:not-sr-only">View site</span>
              <span className="sr-only"> (opens in a new tab)</span>
            </Link>
            <ThemeToggle />
            <Button
              variant="subtle"
              size="icon"
              onClick={handleSignOut}
              disabled={signingOut}
              className="sm:w-auto sm:px-3 sm:text-sm"
            >
              <LogOut aria-hidden="true" className="size-4" />
              <span className="sr-only sm:not-sr-only">{signingOut ? "Signing out…" : "Sign out"}</span>
            </Button>
          </div>
        </div>

        <div className="container-wide flex flex-wrap items-center justify-between gap-3 pb-3">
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

      <main id="admin-main" className="container-wide flex-1 py-8 sm:py-10">
        {children}
      </main>
    </div>
  );
}
