import { about, experience, personal } from "@/data/portfolio";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function About() {
  const current = experience[0];
  const facts = [
    { term: "Experience", detail: `${personal.yearsOfExperience} in frontend development` },
    current ? { term: "Currently", detail: `${current.role} at ${current.company}` } : null,
    { term: "Based in", detail: personal.location },
    { term: "Domains", detail: "Finance and AI document processing, retail POS SaaS, AdTech" },
  ].filter((f): f is { term: string; detail: string } => f !== null);

  return (
    <Section id="about">
      <SectionHeading id="about" title="About me" />
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-20">
        <div className="max-w-[65ch] space-y-5 text-lg leading-relaxed text-ink">
          {about.paragraphs.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>
        <dl className="h-fit divide-y divide-rule border-y border-rule">
          {facts.map((f) => (
            <div key={f.term} className="py-4">
              <dt className="text-sm text-muted">{f.term}</dt>
              <dd className="mt-0.5 text-ink">{f.detail}</dd>
            </div>
          ))}
        </dl>
      </div>

      <h3 className="mt-16 font-display text-xl font-semibold text-ink">How I work</h3>
      <ul className="mt-6 grid gap-8 md:grid-cols-3 md:gap-10">
        {about.strengths.map((s) => (
          <li key={s.title} className="border-t-2 border-accent pt-4">
            <p className="font-medium text-ink">{s.title}</p>
            <p className="mt-2 text-muted">{s.body}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
