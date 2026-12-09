import type { Metadata } from "next";
import { SiteShell } from "@/components/layout/SiteShell";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Page not found | Srikanth Porandla",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <SiteShell>
      <section className="mx-auto flex w-full max-w-6xl flex-col items-start px-5 py-28 sm:px-8 md:py-40">
        <p className="tnum font-display text-7xl font-bold tracking-tight text-accent">404</p>
        <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          This page doesn&apos;t exist
        </h1>
        <p className="mt-3 max-w-lg text-lg text-muted">
          The link may be mistyped or out of date. Everything on this site is on the home page.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/">Go to the home page</ButtonLink>
          <ButtonLink href="/#projects" variant="secondary">
            See projects
          </ButtonLink>
        </div>
      </section>
    </SiteShell>
  );
}
