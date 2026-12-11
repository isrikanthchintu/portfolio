"use client";

import { Download } from "lucide-react";
import { LayoutGroup, motion, useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { useState } from "react";
import { navItems, personal } from "@/data/portfolio";
import { trackAttributes } from "@/lib/tracking/events";
import { cn } from "@/lib/utils";
import { ButtonLink } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { MobileNavigation } from "./MobileNavigation";
import { useActiveSection } from "./useActiveSection";

const sectionIds = navItems.map((n) => n.id);

const monogram = personal.name
  .split(/\s+/)
  .map((part) => part[0])
  .slice(0, 2)
  .join("");

export function Header() {
  const active = useActiveSection(sectionIds);
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28, restDelta: 0.001 });
  const [scrolled, setScrolled] = useState(false);

  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));

  return (
    <>
      <motion.div
        aria-hidden="true"
        style={{ scaleX: progress }}
        className="accent-bar fixed inset-x-0 top-0 z-(--z-progress) h-0.5 origin-left"
      />
      <header className="container-page pointer-events-none fixed inset-x-0 top-0 z-(--z-header) pt-4">
        <a
          href="#main"
          className="pointer-events-auto sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-(--z-toast) focus:rounded-full focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ink focus:shadow-overlay"
        >
          Skip to content
        </a>
        <div
          className={cn(
            "pointer-events-auto -mx-2 flex h-14 items-center justify-between gap-3 rounded-full border px-2 transition-[background-color,border-color,backdrop-filter] duration-300",
            scrolled ? "glass border-rule" : "border-transparent bg-transparent",
          )}
        >
          <a
            href="#home"
            aria-label={`${personal.name}, back to top`}
            data-cursor="Home"
            className="grid size-10 place-items-center rounded-full bg-accent font-display text-sm font-bold tracking-tight text-accent-ink transition-transform hover:scale-105"
          >
            {monogram}
          </a>

          <nav aria-label="Primary" className="hidden md:block">
            <LayoutGroup>
              <ul className="flex items-center gap-1">
                {navItems.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      aria-current={active === item.id ? "true" : undefined}
                      className={cn(
                        "relative isolate inline-flex min-h-10 items-center px-4 text-sm transition-colors",
                        active === item.id ? "text-accent-ink" : "text-muted hover:text-ink",
                      )}
                    >
                      {active === item.id ? (
                        <motion.span
                          layoutId="nav-pill"
                          aria-hidden="true"
                          className="absolute inset-0 -z-10 rounded-full bg-accent"
                          transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        />
                      ) : null}
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </LayoutGroup>
          </nav>

          <div className="flex items-center gap-1">
            <ThemeToggle />
            <ButtonLink
              href={personal.resumePath}
              download={personal.resumeFileName}
              variant="secondary"
              size="sm"
              {...trackAttributes("resume_download", { location: "header" })}
              className="max-sm:hidden"
            >
              <Download aria-hidden="true" className="size-4" />
              Resume
            </ButtonLink>
            <MobileNavigation active={active} />
          </div>
        </div>
      </header>
    </>
  );
}
