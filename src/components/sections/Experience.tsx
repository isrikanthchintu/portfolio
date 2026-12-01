import { experience } from "@/data/portfolio";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SkillBadge } from "@/components/ui/SkillBadge";

export function Experience() {
  return (
    <Section id="experience">
      <SectionHeading id="experience" title="Experience" />
      <ol className="space-y-14">
        {experience.map((job) => (
          <Reveal
            as="li"
            key={`${job.company}-${job.startDate}`}
            className="grid gap-4 md:grid-cols-[14rem_1fr] md:gap-8"
          >
            <div className="text-sm text-muted md:pt-1.5">
              <p className="tnum font-medium text-ink">
                <time dateTime={job.startDate}>{job.start}</time> –{" "}
                {job.endDate ? <time dateTime={job.endDate}>{job.end}</time> : job.end}
              </p>
              <p>{job.location}</p>
            </div>
            <article className="relative border-l-2 border-accent pl-6 md:pl-8">
              <h3 className="font-display text-2xl font-semibold tracking-tight text-ink">{job.role}</h3>
              <p className="mt-1 text-lg text-ink">{job.company}</p>
              <p className="mt-4 max-w-[65ch] text-muted">{job.summary}</p>
              <ul className="mt-5 max-w-[70ch] list-disc space-y-2.5 pl-5 text-ink marker:text-accent">
                {job.highlights.map((h) => (
                  <li key={h.slice(0, 32)}>{h}</li>
                ))}
              </ul>
              <ul aria-label="Technologies used" className="mt-6 flex flex-wrap gap-2">
                {job.technologies.map((t) => (
                  <SkillBadge key={t} label={t} />
                ))}
              </ul>
            </article>
          </Reveal>
        ))}
      </ol>
    </Section>
  );
}
