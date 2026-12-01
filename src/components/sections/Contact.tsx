import { Download, Mail, Phone } from "lucide-react";
import { personal } from "@/data/portfolio";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { ButtonLink } from "@/components/ui/Button";
import { CopyEmailButton } from "@/components/ui/CopyEmailButton";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";

export function Contact() {
  return (
    <Section id="contact" className="pb-24 md:pb-32">
      <Reveal className="max-w-3xl">
        <h2 id="contact-heading" className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Get in touch
        </h2>
        <p className="mt-3 text-lg text-muted">
          Email is the quickest way to reach me, whether it&apos;s about a role, a project or a question about my work.
        </p>

        <a
          href={`mailto:${personal.email}`}
          className="mt-8 block break-all font-display text-[clamp(1.35rem,4.6vw,2.6rem)] font-semibold leading-tight tracking-tight text-ink underline decoration-accent decoration-2 underline-offset-[0.2em] hover:text-accent"
        >
          {personal.email}
        </a>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <ButtonLink href={`mailto:${personal.email}`}>
            <Mail aria-hidden="true" className="size-4" />
            Email me
          </ButtonLink>
          <CopyEmailButton email={personal.email} />
          <ButtonLink href={personal.resumePath} download={personal.resumeFileName} variant="secondary">
            <Download aria-hidden="true" className="size-4" />
            Download resume
          </ButtonLink>
        </div>

        {personal.socials.length > 0 ? (
          <ul className="mt-8 flex flex-wrap gap-3">
            {personal.socials.map((s) => (
              <li key={s.href}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-md border border-rule bg-surface px-4 font-medium text-ink transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-ink hover:shadow-md active:scale-[0.97]"
                >
                  <BrandIcon kind={s.kind} className="size-4" />
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        ) : null}

        <p className="mt-8 text-muted">
          Based in {personal.location}.
          {personal.phone ? (
            <>
              {" "}You can also call me on{" "}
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
    </Section>
  );
}
