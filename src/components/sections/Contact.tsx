import { ArrowUpRight, Download, Phone } from "lucide-react";
import { personal } from "@/data/portfolio";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { ButtonLink } from "@/components/ui/Button";
import { CopyEmailButton } from "@/components/ui/CopyEmailButton";
import { Magnetic } from "@/components/ui/Magnetic";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { ContactForm } from "./ContactForm";

export function Contact() {
  return (
    <Section id="contact" className="relative overflow-hidden pb-28 md:pb-40">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 size-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/[0.06] blur-3xl"
      />
      <Reveal className="relative">
        <p className="mb-4 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.22em] text-accent">
          <span aria-hidden="true" className="h-px w-8 bg-accent" />
          Contact
        </p>
        <h2
          id="contact-heading"
          className="font-display text-[clamp(2.5rem,8vw,6.5rem)] font-bold leading-[0.95] tracking-[-0.04em] text-ink"
        >
          Get in touch
        </h2>
        <p className="mt-5 max-w-xl text-lg text-muted">
          Send a message below or email me directly about a role or a question about my work.
        </p>
      </Reveal>

      <div className="relative mt-12 grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <Reveal>
          <a
            href={`mailto:${personal.email}`}
            data-cursor="Email me"
            className="group/mail inline-flex max-w-full items-center gap-4 font-display text-[clamp(1.2rem,4.4vw,2.5rem)] font-semibold tracking-tight text-ink transition-colors hover:text-accent lg:text-[1.6rem]"
          >
            <span className="break-all underline decoration-accent decoration-2 underline-offset-[0.25em]">
              {personal.email}
            </span>
            <ArrowUpRight
              aria-hidden="true"
              className="size-[1.1em] shrink-0 transition-transform duration-300 group-hover/mail:-translate-y-1 group-hover/mail:translate-x-1"
            />
          </a>
  
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Magnetic>
              <CopyEmailButton email={personal.email} />
            </Magnetic>
            <ButtonLink href={personal.resumePath} download={personal.resumeFileName} variant="secondary">
              <Download aria-hidden="true" className="size-4" />
              Download resume
            </ButtonLink>
            {personal.socials.map((s) => (
              <a
                key={s.href}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group/social inline-flex min-h-12 items-center gap-2 rounded-full border border-rule px-5 font-medium text-ink transition-colors hover:border-accent hover:text-accent"
              >
                <BrandIcon kind={s.kind} className="size-4" />
                {s.label}
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-4 transition-transform duration-200 group-hover/social:-translate-y-0.5 group-hover/social:translate-x-0.5"
                />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ))}
          </div>
  
          <p className="mt-10 text-muted">
            Based in {personal.location}.
            {personal.phone ? (
              <>
                {" "}Or call{" "}
                <a
                  href={personal.phone.href}
                  className="tnum inline-flex items-center gap-1 whitespace-nowrap text-ink underline decoration-rule decoration-2 underline-offset-4 hover:decoration-accent"
                >
                  <Phone aria-hidden="true" className="size-4" />
                  {personal.phone.display}
                </a>
                .
              </>
            ) : null}
          </p>
        </Reveal>
        <Reveal delay={120}>
          <ContactForm />
        </Reveal>
      </div>
    </Section>
  );
}
