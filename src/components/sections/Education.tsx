import { certifications, education } from "@/data/portfolio";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function Education() {
  return (
    <Section id="education">
      <SectionHeading id="education" title="Education and certifications" />
      <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          <h3 className="font-display text-xl font-semibold text-ink">Education</h3>
          <ul className="mt-5 divide-y divide-rule border-y border-rule">
            {education.map((e) => (
              <li key={e.degree} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-5">
                <div>
                  <p className="font-medium text-ink">{e.degree}</p>
                  <p className="text-muted">{e.institution}</p>
                </div>
                <p className="tnum text-muted">{e.year}</p>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-display text-xl font-semibold text-ink">Certifications</h3>
          <ul className="mt-5 divide-y divide-rule border-y border-rule">
            {certifications.map((c) => (
              <li key={c.name} className="py-4">
                <p className="text-ink">{c.name}</p>
                <p className="text-sm text-muted">{c.issuer}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}
