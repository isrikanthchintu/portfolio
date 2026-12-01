import { ExternalLink } from "lucide-react";
import Image from "next/image";
import { projects } from "@/data/portfolio";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SkillBadge } from "@/components/ui/SkillBadge";

export function Projects() {
  return (
    <Section id="projects">
      <SectionHeading
        id="projects"
        title="Projects"
        intro="Products I worked on, what each one is for, and the parts I built."
      />
      <div className="space-y-6">
        {projects.map((project) => (
          <Reveal key={project.slug} effect="scale">
          <article
            aria-labelledby={`${project.slug}-title`}
            className="rounded-lg border border-rule bg-surface p-6 transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-1 hover:border-accent/60 hover:shadow-xl hover:shadow-ink/10 sm:p-8 lg:p-10"
          >
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14">
              <div>
                <h3
                  id={`${project.slug}-title`}
                  className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
                >
                  {project.name}
                </h3>
                <p className="mt-1 text-accent">{project.domain}</p>
                <p className="mt-4 text-lg text-ink">{project.summary}</p>

                <h4 className="mt-6 font-medium text-ink">The problem</h4>
                <p className="mt-1 text-muted">{project.problem}</p>

                {project.image ? (
                  <div className="mt-6 overflow-hidden rounded-md border border-rule">
                    <Image
                      src={project.image.src}
                      alt={project.image.alt}
                      width={project.image.width}
                      height={project.image.height}
                      sizes="(min-width: 1024px) 40vw, 100vw"
                      className="h-auto w-full transition-transform duration-700 ease-out hover:scale-105"
                    />
                  </div>
                ) : null}

                {project.links.length > 0 ? (
                  <ul className="mt-6 flex flex-wrap gap-4">
                    {project.links.map((link) => (
                      <li key={link.href}>
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 items-center gap-2 font-medium text-accent underline-offset-4 hover:underline"
                        >
                          {link.kind === "repo" ? (
                            <BrandIcon kind="github" className="size-4" />
                          ) : (
                            <ExternalLink aria-hidden="true" className="size-4" />
                          )}
                          {link.label}
                          <span className="sr-only"> for {project.name} (opens in a new tab)</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div className="lg:border-l lg:border-rule lg:pl-14">
                <h4 className="font-medium text-ink">What I built</h4>
                <ul className="mt-3 list-disc space-y-2.5 pl-5 text-ink marker:text-accent">
                  {project.contributions.map((c) => (
                    <li key={c.slice(0, 32)}>{c}</li>
                  ))}
                </ul>
                <h4 className="mt-6 font-medium text-ink">Stack</h4>
                <ul aria-label={`${project.name} technologies`} className="mt-3 flex flex-wrap gap-2">
                  {project.technologies.map((t) => (
                    <SkillBadge key={t} label={t} />
                  ))}
                </ul>
              </div>
            </div>
          </article>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
