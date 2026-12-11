import { about, certifications, education, experience, personal, skillGroups } from "@/data/portfolio";
import { ProfilePhoto } from "@/components/ui/ProfilePhoto";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SkillBadge } from "@/components/ui/SkillBadge";
import { TechStack } from "@/components/ui/TechStack";

export function About() {
  const facts = [
    { term: "Experience", detail: `${personal.yearsOfExperience} in frontend development` },
    { term: "Currently", detail: `${experience[0].role} at ${experience[0].company}` },
    { term: "Based in", detail: personal.location },
    { term: "Domains", detail: "Finance and AI document processing, retail POS SaaS, AdTech" },
  ];

  return (
    <Section id="about">
      <SectionHeading id="about" eyebrow="About" title="About me" />

      <div className="grid gap-5 lg:grid-cols-6">
        <Reveal className="card pad-card rounded-card lg:col-span-4">
          <div className="max-w-prose space-y-5 text-lg leading-relaxed text-ink">
            {about.paragraphs.map((p, i) => (
              <p key={p.slice(0, 24)} className={i === 0 ? "" : "text-muted"}>
                {p}
              </p>
            ))}
          </div>
        </Reveal>
        <Reveal effect="right" delay={100} className="card pad-card-sm flex flex-col gap-6 rounded-card md:flex-row md:items-center lg:col-span-2 lg:flex-col lg:items-stretch">
          <div className="mx-auto w-full max-w-64 shrink-0 pb-3 pr-3 md:mx-0 md:w-56 lg:mx-auto lg:w-full">
            <ProfilePhoto variant="portrait" />
          </div>
          <dl className="min-w-0 flex-1 divide-y divide-rule border-y border-rule text-sm">
            {facts.map((f) => (
              <div key={f.term} className="py-3">
                <dt className="text-xs uppercase tracking-wide text-muted">{f.term}</dt>
                <dd className="mt-0.5 text-ink">{f.detail}</dd>
              </div>
            ))}
          </dl>
        </Reveal>

        {about.strengths.map((s, i) => (
          <Reveal key={s.title} delay={i * 90} className="lg:col-span-2">
            <div className="card pad-card-sm h-full rounded-card transition-colors duration-300 hover:border-accent/40">
              <span className="font-display text-sm text-accent tnum">0{i + 1}</span>
              <h3 className="mt-3 font-display text-xl font-semibold text-ink">{s.title}</h3>
              <p className="mt-2 text-muted">{s.body}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="mt-20 grid gap-14 md:mt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-20">
        <div>
          <Reveal as="h3" className="font-display text-3xl font-bold tracking-tight text-ink">
            Timeline
          </Reveal>
          <ol className="relative mt-8 space-y-10 border-l border-rule pl-8">
            {experience.map((job) => (
              <Reveal as="li" key={`${job.company}-${job.startDate}`} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[2.45rem] top-1.5 size-3 rounded-full bg-accent ring-4 ring-accent/15"
                />
                <p className="tnum text-sm text-accent">
                  <time dateTime={job.startDate}>{job.start}</time> –{" "}
                  {job.endDate ? <time dateTime={job.endDate}>{job.end}</time> : job.end}
                </p>
                <h4 className="mt-1 font-display text-xl font-semibold text-ink">{job.role}</h4>
                <p className="text-ink">{job.company}</p>
                <p className="mt-3 text-sm text-muted">{job.summary}</p>
                <ul className="mt-4 space-y-2 text-sm text-muted">
                  {job.highlights.map((h) => (
                    <li key={h.slice(0, 32)} className="flex gap-3">
                      <span aria-hidden="true" className="mt-2 size-1 shrink-0 rounded-full bg-accent" />
                      {h}
                    </li>
                  ))}
                </ul>
                <ul aria-label="Technologies used" className="mt-5 flex flex-wrap gap-2">
                  {job.technologies.map((t) => (
                    <SkillBadge key={t} label={t} />
                  ))}
                </ul>
              </Reveal>
            ))}
            {education.map((e) => (
              <Reveal as="li" key={e.degree} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[2.45rem] top-1.5 size-3 rounded-full border-2 border-accent bg-paper"
                />
                <p className="tnum text-sm text-accent">{e.year}</p>
                <h4 className="mt-1 font-display text-xl font-semibold text-ink">{e.degree}</h4>
                <p className="text-muted">{e.institution}</p>
              </Reveal>
            ))}
          </ol>
        </div>

        <div>
          <Reveal as="h3" className="font-display text-3xl font-bold tracking-tight text-ink">
            Tools and technologies
          </Reveal>
          <Reveal className="mt-8">
            <TechStack groups={skillGroups} />
          </Reveal>
          <Reveal className="mt-12">
            <h4 className="eyebrow">Certifications</h4>
            <ul aria-label="Certifications" className="mt-4 flex flex-wrap gap-2">
              {certifications.map((c) => (
                <SkillBadge key={c.name} label={`${c.name} · ${c.issuer}`} />
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}
