import { ArrowUpRight, Download, MapPin } from "lucide-react";
import type { CSSProperties } from "react";
import { personal } from "@/data/portfolio";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { ButtonLink } from "@/components/ui/Button";
import { AvailabilityPill, PointerGlow, ScrollCue } from "@/components/ui/HeroAccents";
import { HeroOrb } from "@/components/ui/HeroOrb";
import { Magnetic } from "@/components/ui/Magnetic";
import { SplitText } from "@/components/ui/SplitText";
import { trackAttributes } from "@/lib/tracking/events";

const highlights = ["React.js", "Next.js", "JavaScript", "TypeScript", "Redux Toolkit", "REST APIs", "Tailwind CSS"];

const rise = (i: number) => ({ "--i": i }) as CSSProperties;

export function Hero() {
  return (
    <section id="home" aria-labelledby="home-heading" className="relative min-h-dvh overflow-hidden">
      <div aria-hidden="true" className="grain absolute inset-0" />
      <PointerGlow />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-[16%] hidden h-[70%] w-[42%] lg:block"
      >
        <HeroOrb />
      </div>

      <div className="container-page relative flex min-h-dvh flex-col justify-center pb-20 pt-24">
        <div className="rise" style={rise(0)}>
          <AvailabilityPill />
        </div>

        <h1 id="home-heading" className="mt-6 font-display text-ink">
          <span className="block text-hero font-bold">
            <SplitText text={personal.shortName} />
          </span>
          <span className="block text-hero font-bold text-accent">
            <SplitText text="Porandla" delay={0.15} />
          </span>
          <span className="rise mt-4 block text-lg font-medium tracking-tight text-muted sm:text-xl" style={rise(3)}>
            React.js developer and frontend engineer
          </span>
        </h1>

        <p className="rise mt-5 max-w-xl text-lg leading-snug text-ink sm:text-xl" style={rise(4)}>
          {personal.headline}
        </p>
        <p className="rise mt-3 max-w-xl text-sm text-muted sm:text-base" style={rise(4)}>
          {personal.summary}
        </p>

        <ul aria-label="Core technologies" className="rise mt-5 flex max-w-xl flex-wrap gap-2" style={rise(5)}>
          {highlights.map((tech) => (
            <li
              key={tech}
              className="inline-flex items-center gap-2 rounded-full border border-rule bg-surface/60 px-3.5 py-1.5 text-sm text-ink"
            >
              <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
              {tech}
            </li>
          ))}
        </ul>

        <div className="rise mt-7 flex flex-wrap items-center gap-3" style={rise(6)}>
          <Magnetic>
            <ButtonLink href="#projects" data-cursor="Scroll">
              Explore work
              <ArrowUpRight
                aria-hidden="true"
                className="size-4 transition-transform duration-200 group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5"
              />
            </ButtonLink>
          </Magnetic>
          <Magnetic>
            <ButtonLink href="#contact" variant="secondary">
              Contact me
            </ButtonLink>
          </Magnetic>
          <ButtonLink
            href={personal.resumePath}
            download={personal.resumeFileName}
            variant="ghost"
            {...trackAttributes("resume_download", { location: "hero" })}
          >
            <Download aria-hidden="true" className="size-4" />
            Resume
          </ButtonLink>
        </div>

        <div
          className="rise mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted [@media(min-width:1024px)_and_(max-height:820px)]:hidden"
          style={rise(7)}
        >
          <span className="inline-flex items-center gap-1.5">
            <MapPin aria-hidden="true" className="size-4" />
            {personal.location}
          </span>
          {personal.socials.map((s) => (
            <a
              key={s.href}
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              {...trackAttributes("outbound_social_click", { platform: s.kind, location: "hero" })}
              className="inline-flex min-h-9 items-center gap-1.5 transition-colors hover:text-accent"
            >
              <BrandIcon kind={s.kind} className="size-4" />
              {s.label}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ))}
        </div>
      </div>
      <ScrollCue />
    </section>
  );
}
