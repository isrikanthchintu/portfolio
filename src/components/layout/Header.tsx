"use client";

import { Download } from "lucide-react";
import { navItems, personal } from "@/data/portfolio";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { MobileNavigation } from "./MobileNavigation";
import { useActiveSection } from "./useActiveSection";

const sectionIds = navItems.map((n) => n.id);

export function Header() {
  const active = useActiveSection(sectionIds);

  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-paper/85 backdrop-blur-md supports-[backdrop-filter]:bg-paper/75">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <a href="#home" className="font-display text-lg font-semibold tracking-tight text-ink">
          {personal.name}
        </a>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {navItems.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={active === item.id ? "true" : undefined}
                  className={cn(
                    "relative inline-flex min-h-11 items-center px-3 text-[0.95rem] transition-colors",
                    "after:absolute after:inset-x-3 after:bottom-2 after:h-0.5 after:origin-left after:scale-x-0 after:bg-accent after:transition-transform",
                    active === item.id ? "text-ink after:scale-x-100" : "text-muted hover:text-ink",
                  )}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1">
          <ThemeToggle />
          <a
            href={personal.resumePath}
            download={personal.resumeFileName}
            className="ml-1 hidden min-h-10 items-center gap-2 rounded-md border border-ink/80 px-3 text-sm font-medium text-ink transition-colors hover:bg-ink hover:text-paper sm:inline-flex"
          >
            <Download aria-hidden="true" className="size-4" />
            Resume
          </a>
          <MobileNavigation active={active} />
        </div>
      </div>
      <div aria-hidden="true" className="scroll-progress absolute inset-x-0 bottom-[-1px] h-0.5 bg-accent" />
    </header>
  );
}
