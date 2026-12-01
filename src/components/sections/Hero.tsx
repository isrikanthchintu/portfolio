import { Download, Mail, MapPin } from "lucide-react";
import type { CSSProperties } from "react";
import { personal } from "@/data/portfolio";
import { ButtonLink } from "@/components/ui/Button";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { ProfilePhoto } from "@/components/ui/ProfilePhoto";
import { LineItemsDemo } from "@/components/ui/LineItemsDemo";

const coreStack = ["React.js", "Next.js", "TypeScript", "Redux Toolkit", "REST APIs", "Tailwind CSS"];

export function Hero() {
  return (
    <section id="home" aria-labelledby="home-heading" className="relative scroll-mt-16 overflow-hidden">
      <div aria-hidden="true" className="hero-glow pointer-events-none absolute inset-0" />
      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pb-20 pt-12 sm:px-8 md:pt-20 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:pb-28 lg:pt-24">
        <div>
          <div className="rise mb-6" style={{ "--i": 0 } as CSSProperties}>
            <ProfilePhoto variant="avatar" priority />
          </div>
          <h1 id="home-heading" className="rise font-display text-ink" style={{ "--i": 0 } as CSSProperties}>
            <span className="block text-[clamp(2.6rem,9vw,5.25rem)] font-bold leading-[0.95] tracking-[-0.035em]">
              {personal.name}
            </span>
            <span className="mt-4 block text-xl font-medium tracking-tight text-accent sm:text-2xl">
              React.js developer and frontend engineer
            </span>
          </h1>

          <p
            className="rise mt-6 max-w-xl text-xl leading-snug text-ink sm:text-2xl"
            style={{ "--i": 1 } as CSSProperties}
          >
            {personal.headline}
          </p>
          <p className="rise mt-4 max-w-xl text-muted" style={{ "--i": 2 } as CSSProperties}>
            {personal.summary}
          </p>

          <p className="rise mt-6 max-w-xl text-sm text-muted" style={{ "--i": 3 } as CSSProperties}>
            Working with{" "}
            <span className="font-medium text-ink">
              {coreStack.slice(0, -1).join(", ")} and {coreStack.at(-1)}
            </span>
            .
          </p>

          <div className="rise mt-8 flex flex-wrap items-center gap-3" style={{ "--i": 4 } as CSSProperties}>
            <ButtonLink href="#projects">View projects</ButtonLink>
            <ButtonLink href={personal.resumePath} download={personal.resumeFileName} variant="secondary">
              <Download aria-hidden="true" className="size-4" />
              Download resume
            </ButtonLink>
            <ButtonLink href="#contact" variant="ghost">
              <Mail aria-hidden="true" className="size-4" />
              Contact me
            </ButtonLink>
          </div>

          <div
            className="rise mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted"
            style={{ "--i": 5 } as CSSProperties}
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
                className="inline-flex min-h-9 items-center gap-1.5 hover:text-ink"
              >
                <BrandIcon kind={s.kind} className="size-4" />
                {s.label}
              </a>
            ))}
          </div>
        </div>

        <div className="rise mx-auto w-full max-w-md lg:max-w-none" style={{ "--i": 3 } as CSSProperties}>
          <LineItemsDemo />
        </div>
      </div>
    </section>
  );
}
