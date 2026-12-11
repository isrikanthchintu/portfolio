import { ArrowUpRight, Download, Phone } from "lucide-react";
import { personal } from "@/data/portfolio";
import { QuickActions } from "@/components/leads/QuickActions";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { ButtonLink } from "@/components/ui/Button";
import { CopyEmailButton } from "@/components/ui/CopyEmailButton";
import { Magnetic } from "@/components/ui/Magnetic";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { trackAttributes } from "@/lib/tracking/events";
import { ContactForm } from "./ContactForm";

export function Contact() {
  return (
    <Section id="contact" className="relative overflow-hidden">
      <div aria-hidden="true" className="accent-glow" />
      <SectionHeading
        id="contact"
        eyebrow="Contact"
        title="Get in touch"
        intro="Send a message below or email me directly about a role or a question about my work."
        size="lg"
      />

      <div className="relative grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <Reveal>
          <a
            href={`mailto:${personal.email}`}
            data-cursor="Email me"
            {...trackAttributes("contact_copy", { channel: "email", method: "mailto" })}
            className="group/mail inline-flex max-w-full items-center gap-3 font-display text-callout font-semibold text-ink transition-colors hover:text-accent lg:text-xl"
          >
            <span className="min-w-0 underline decoration-accent decoration-2 underline-offset-[0.25em] wrap-anywhere">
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
            <ButtonLink
              href={personal.resumePath}
              download={personal.resumeFileName}
              variant="secondary"
              {...trackAttributes("resume_download", { location: "contact" })}
            >
              <Download aria-hidden="true" className="size-4" />
              Download resume
            </ButtonLink>
            {personal.socials.map((s) => (
              <ButtonLink
                key={s.href}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                variant="secondary"
                {...trackAttributes("outbound_social_click", { platform: s.kind, location: "contact" })}
              >
                <BrandIcon kind={s.kind} className="size-4" />
                {s.label}
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-4 transition-transform duration-200 group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5"
                />
                <span className="sr-only"> (opens in a new tab)</span>
              </ButtonLink>
            ))}
          </div>

          <QuickActions />

          <p className="mt-10 text-muted">
            Based in {personal.location}.
            {personal.phone ? (
              <>
                {" "}Or call{" "}
                <a
                  href={personal.phone.href}
                  {...trackAttributes("contact_copy", { channel: "phone", method: "tel" })}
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
